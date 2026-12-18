import api from '@/lib/axios'

// ── Upload em blocos (Put Block + Put Block List) ───────────────────────────
const DEFAULT_BLOCK_SIZE = 4 * 1024 * 1024 // 4 MiB
const DEFAULT_CONCURRENCY = 4
const DEFAULT_MAX_RETRIES = 3
const DEFAULT_RETRY_BASE_DELAY_MS = 1000
const DEFAULT_STALL_TIMEOUT_MS = 60000

const cancelledError = () => Object.assign(new Error('Upload cancelled'), { cancelled: true })

/** Acrescenta parâmetros à URL do blob sem reescrever o SAS que já está nela. */
const withQuery = (url, query) => `${url}${url.includes('?') ? '&' : '?'}${query}`

/** Erros transitórios valem nova tentativa; cancelamento e 4xx (ex.: SAS expirado) não. */
const isRetryable = (err) => {
  if (err.cancelled) return false
  if (err.network || err.stalled) return true
  return err.status >= 500 || err.status === 408 || err.status === 429
}

const sleep = (ms, signal) =>
  new Promise((resolve, reject) => {
    if (signal?.aborted) return reject(cancelledError())
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort)
      resolve()
    }, ms)
    const onAbort = () => {
      clearTimeout(timer)
      reject(cancelledError())
    }
    signal?.addEventListener('abort', onAbort, { once: true })
  })

/** Executa `fn` com backoff exponencial + jitter nos erros transitórios. */
async function withRetry(fn, { maxRetries, baseDelayMs, signal }) {
  for (let attempt = 0; ; attempt++) {
    try {
      return await fn()
    } catch (err) {
      if (attempt >= maxRetries || !isRetryable(err)) throw err
      const delay = baseDelayMs * 2 ** attempt * (0.5 + Math.random() / 2)
      await sleep(delay, signal)
    }
  }
}

/**
 * PUT único via XHR (um bloco ou a lista de blocos), com `onProgress(bytesEnviados)`,
 * cancelamento e detecção de travamento. Rejeita com `cancelled`, `stalled`,
 * `network` ou `status`.
 */
function putViaXhr(url, body, { headers = {}, onProgress, signal, stallTimeoutMs = DEFAULT_STALL_TIMEOUT_MS } = {}) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest()
    let stallTimer = null
    let stalled = false

    const onSignalAbort = () => xhr.abort()
    const settle = (fn, value) => {
      if (stallTimer) clearTimeout(stallTimer)
      stallTimer = null
      signal?.removeEventListener('abort', onSignalAbort)
      fn(value)
    }
    const armStall = () => {
      if (stallTimer) clearTimeout(stallTimer)
      stallTimer = setTimeout(() => {
        stalled = true
        xhr.abort()
      }, stallTimeoutMs)
    }

    if (signal?.aborted) return reject(cancelledError())

    xhr.open('PUT', url)
    for (const [name, value] of Object.entries(headers)) xhr.setRequestHeader(name, value)

    xhr.upload.onprogress = (event) => {
      armStall()
      if (event.lengthComputable) onProgress?.(event.loaded)
    }
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) settle(resolve)
      else settle(reject, Object.assign(new Error(`Azure upload failed: ${xhr.status}`), { status: xhr.status }))
    }
    xhr.onerror = () => settle(reject, Object.assign(new Error('Azure upload network error'), { network: true }))
    xhr.onabort = () =>
      settle(reject, stalled ? Object.assign(new Error('Azure upload stalled'), { stalled: true }) : cancelledError())

    signal?.addEventListener('abort', onSignalAbort, { once: true })
    armStall()
    xhr.send(body)
  })
}

const azureBlobService = {
  // ── Image SAS (newsletters, entities, tenants) ────────────────────────────
  async requestSasToken({ mime, extension, size, origin, origin_id, input_alias }) {
    const response = await api.post('/azure-sas-validator/image', {
      mime,
      extension,
      size,
      origin,
      origin_id,
      input_alias,
    })
    return response.data
  },

  // ── Attachment SAS (lesson_attachments) ───────────────────────────────────
  /**
   * Solicita tokens SAS para upload de anexos de uma lesson.
   * Retorna array de { responseUrl, blobPath, expiresAt } — um item por quantity.
   *
   * @param {{ mime: string, extension: string, size: number, origin_id: number, quantity?: number }} params
   * @returns {Promise<{ data: Array<{ responseUrl: string, blobPath: string, expiresAt: string }> }>}
   */
  async requestAttachmentSasTokens({ mime, extension, size, origin_id, quantity = 1 }) {
    const response = await api.post('/azure-sas-validator/attachment', {
      mime,
      extension,
      size,
      origin: 'lessons',
      origin_id,
      origin_children: 'lesson_attachments',
      input_alias: 'attachments',
      quantity,
    })
    return response.data  // { data: [{ responseUrl, blobPath, expiresAt }] }
  },

  // ── Video SAS (lessons — seta video_path via webhook BlobCreated) ─────────
  /**
   * Solicita token SAS para upload de vídeo de uma lesson.
   * Mime, extension, origin e input_alias são fixos (definidos pelo backend).
   * Retorna objeto único { responseUrl, blobPath, expiresAt } já desembrulhado
   * do wrapper Laravel ({ data: { ... } }).
   *
   * @param {{ size: number, origin_id: number }} params
   * @returns {Promise<{ responseUrl: string, blobPath: string, expiresAt: string }>}
   */
  async requestVideoSasToken({ size, origin_id }) {
    const response = await api.post('/azure-sas-validator/video', {
      mime: 'video/mp4',
      extension: 'mp4',
      size,
      origin: 'lessons',
      origin_id,
      input_alias: 'video',
    })
    return response.data.data  // desembrulha o wrapper Laravel { data: { responseUrl, ... } }
  },

  // ── Read SAS (vídeo e anexos guardados pelo webhook) ──────────────────────
  /**
   * Pede uma URL de leitura (SAS de 1 hora) do blob guardado num registro.
   * O backend lê o caminho gravado no banco (o `subject` do evento do Azure) a
   * partir de origin + origin_id + input_alias e devolve a URL já assinada.
   *
   * @param {{ origin: string, origin_id: number, input_alias: string }} params
   *   ex.: { origin: 'lessons', origin_id: 5, input_alias: 'video' }
   *        { origin: 'lesson_attachments', origin_id: 12, input_alias: 'attachments' }
   * @returns {Promise<{ responseUrl: string, blobPath: string, expiresAt: string }>}
   */
  async requestReadSasToken({ origin, origin_id, input_alias }) {
    const response = await api.post('/azure-sas-validator/read', { origin, origin_id, input_alias })
    return response.data.data // desembrulha o wrapper Laravel { data: { ... } }
  },

  // ── Delete SAS (qualquer origin com auth) ─────────────────────────────────
  /**
   * Solicita um SAS token de delete pro blob já existente de um registro.
   * O backend busca o path armazenado (não aceita blobPath vindo do cliente)
   * a partir de origin + origin_id + input_alias — mesmo padrão do `read`.
   *
   * @param {{ origin: string, origin_id: number, input_alias: string }} params
   * @returns {Promise<{ data: { responseUrl: string, blobPath: string, expiresAt: string } }>}
   */
  async requestDeleteSasToken({ origin, origin_id, input_alias }) {
    const response = await api.post('/azure-sas-validator/delete', {
      origin,
      origin_id,
      input_alias,
    })
    return response.data
  },

  // ── Upload direto ao Azure (bypass de auth header e base URL) ─────────────
  async uploadToBlob(uploadUrl, file) {
    const res = await fetch(uploadUrl, {
      method: 'PUT',
      headers: {
        'x-ms-blob-type': 'BlockBlob',
        'Content-Type': file.type,
      },
      body: file,
    })
    if (!res.ok) throw new Error(`Azure upload failed: ${res.status}`)
  },

  // ── Upload direto ao Azure, com progresso, cancelamento e detecção de travamento ──
  /**
   * Igual ao `uploadToBlob`, mas via XMLHttpRequest para informar o progresso
   * do envio, permitir cancelar e abortar se o envio ficar parado.
   *
   * @param {string} uploadUrl  URL do blob com SAS de escrita.
   * @param {File}   file
   * @param {Object} [options]
   * @param {(percent: number) => void} [options.onProgress]  0–100.
   * @param {AbortSignal} [options.signal]   Cancela o envio.
   * @param {number} [options.stallTimeoutMs]  Aborta se não houver progresso por esse tempo (padrão 60 s).
   * @returns {Promise<void>} rejeita com `error.cancelled`, `error.stalled` ou `error.status`.
   */
  uploadToBlobWithProgress(uploadUrl, file, { onProgress, signal, stallTimeoutMs = 60000 } = {}) {
    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest()
      let stallTimer = null
      let stalled = false

      const clearStall = () => {
        if (stallTimer) clearTimeout(stallTimer)
        stallTimer = null
      }
      const armStall = () => {
        clearStall()
        stallTimer = setTimeout(() => {
          stalled = true
          xhr.abort()
        }, stallTimeoutMs)
      }
      const fail = (message, extra = {}) => {
        clearStall()
        reject(Object.assign(new Error(message), extra))
      }

      if (signal?.aborted) return fail('Upload cancelled', { cancelled: true })

      xhr.open('PUT', uploadUrl)
      xhr.setRequestHeader('x-ms-blob-type', 'BlockBlob')
      xhr.setRequestHeader('Content-Type', file.type)

      xhr.upload.onprogress = (event) => {
        armStall()
        if (event.lengthComputable) onProgress?.(Math.round((event.loaded / event.total) * 100))
      }
      xhr.onload = () => {
        clearStall()
        if (xhr.status >= 200 && xhr.status < 300) {
          onProgress?.(100)
          resolve()
        } else {
          fail(`Azure upload failed: ${xhr.status}`, { status: xhr.status })
        }
      }
      xhr.onerror = () => fail('Azure upload network error', { network: true })
      xhr.onabort = () =>
        stalled
          ? fail('Azure upload stalled', { stalled: true })
          : fail('Upload cancelled', { cancelled: true })

      signal?.addEventListener('abort', () => xhr.abort(), { once: true })

      armStall()
      xhr.send(file)
    })
  },

  // ── Upload direto ao Azure em blocos paralelos e com retentativa ──────────
  /**
   * Envia o arquivo em blocos (Put Block) em paralelo e depois confirma a lista
   * (Put Block List). Um bloco que falha por erro transitório (rede, travamento,
   * 5xx/408/429) é reenviado sozinho, com backoff — o arquivo não recomeça do zero.
   * O blob só passa a existir no commit final, então o webhook BlobCreated
   * dispara uma única vez. Arquivos de até um bloco usam o PUT único.
   *
   * @param {string} uploadUrl  URL do blob com SAS de escrita.
   * @param {File}   file
   * @param {Object} [options]
   * @param {(percent: number) => void} [options.onProgress]  0–100 (100 só após o commit).
   * @param {AbortSignal} [options.signal]  Cancela o envio.
   * @param {number} [options.blockSize]    Bytes por bloco (padrão 4 MiB).
   * @param {number} [options.concurrency]  Blocos simultâneos (padrão 4).
   * @param {number} [options.maxRetries]   Retentativas por bloco/commit (padrão 3).
   * @param {number} [options.retryBaseDelayMs]  Base do backoff (padrão 1 s).
   * @param {number} [options.stallTimeoutMs]    Sem progresso por esse tempo aborta a tentativa (padrão 60 s).
   * @returns {Promise<void>} rejeita com `error.cancelled`, `error.stalled`, `error.network` ou `error.status`.
   */
  async uploadToBlobInBlocks(
    uploadUrl,
    file,
    {
      onProgress,
      signal,
      blockSize = DEFAULT_BLOCK_SIZE,
      concurrency = DEFAULT_CONCURRENCY,
      maxRetries = DEFAULT_MAX_RETRIES,
      retryBaseDelayMs = DEFAULT_RETRY_BASE_DELAY_MS,
      stallTimeoutMs = DEFAULT_STALL_TIMEOUT_MS,
    } = {},
  ) {
    if (file.size <= blockSize) {
      return azureBlobService.uploadToBlobWithProgress(uploadUrl, file, { onProgress, signal, stallTimeoutMs })
    }
    if (signal?.aborted) throw cancelledError()

    const blockCount = Math.ceil(file.size / blockSize)
    // Todos os IDs precisam ter o mesmo tamanho (exigência do Azure) — índice com zeros à esquerda.
    const blockIds = Array.from({ length: blockCount }, (_, i) => btoa(String(i).padStart(6, '0')))
    const sentByBlock = new Array(blockCount).fill(0)
    let lastPercent = -1
    const reportProgress = () => {
      const sent = sentByBlock.reduce((sum, bytes) => sum + bytes, 0)
      const percent = Math.min(99, Math.floor((sent / file.size) * 100))
      if (percent !== lastPercent) {
        lastPercent = percent
        onProgress?.(percent)
      }
    }

    // Aborta os blocos em andamento quando o usuário cancela ou quando um bloco falha de vez.
    const internal = new AbortController()
    const onExternalAbort = () => internal.abort()
    signal?.addEventListener('abort', onExternalAbort, { once: true })
    const retryOptions = { maxRetries, baseDelayMs: retryBaseDelayMs, signal: internal.signal }

    const sendBlock = (index) => {
      const chunk = file.slice(index * blockSize, Math.min((index + 1) * blockSize, file.size))
      const url = withQuery(uploadUrl, `comp=block&blockid=${encodeURIComponent(blockIds[index])}`)
      return withRetry(
        () => {
          sentByBlock[index] = 0 // recomeça a contagem do bloco a cada tentativa
          return putViaXhr(url, chunk, {
            signal: internal.signal,
            stallTimeoutMs,
            onProgress: (loaded) => {
              sentByBlock[index] = loaded
              reportProgress()
            },
          })
        },
        retryOptions,
      )
    }

    let nextIndex = 0
    const worker = async () => {
      try {
        while (nextIndex < blockCount && !internal.signal.aborted) {
          await sendBlock(nextIndex++)
        }
      } catch (err) {
        internal.abort()
        throw err
      }
    }

    try {
      await Promise.all(Array.from({ length: Math.min(concurrency, blockCount) }, worker))
      if (internal.signal.aborted) throw cancelledError()

      const blockList =
        '<?xml version="1.0" encoding="utf-8"?><BlockList>' +
        blockIds.map((id) => `<Latest>${id}</Latest>`).join('') +
        '</BlockList>'
      await withRetry(
        () =>
          putViaXhr(withQuery(uploadUrl, 'comp=blocklist'), blockList, {
            signal: internal.signal,
            stallTimeoutMs,
            headers: { 'x-ms-blob-content-type': file.type, 'Content-Type': 'application/xml' },
          }),
        retryOptions,
      )
      onProgress?.(100)
    } finally {
      signal?.removeEventListener('abort', onExternalAbort)
    }
  },

  // ── Delete direto ao Azure ────────────────────────────────────────────────
  /**
   * Deleta um blob diretamente no Azure. O webhook do backend
   * (BlobDeleted) se encarrega de remover o registro no banco.
   *
   * @param {string} fileUrl - URL completa do blob (com SAS de delete ou acesso público)
   */
  async deleteBlob(fileUrl) {
    const res = await fetch(fileUrl, { method: 'DELETE' })
    if (!res.ok) throw new Error(`Azure blob delete failed: ${res.status}`)
  },
}

export default azureBlobService
