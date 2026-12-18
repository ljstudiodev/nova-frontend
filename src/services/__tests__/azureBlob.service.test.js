import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import api from '@/lib/axios'
import azureBlobService from '@/services/azureBlob.service'

vi.mock('@/lib/axios', () => ({
  default: { post: vi.fn() },
}))

beforeEach(() => {
  vi.clearAllMocks()
  vi.unstubAllGlobals()
})

// ── requestSasToken (image) ───────────────────────────────────────────────────

describe('azureBlobService.requestSasToken', () => {
  it('chama POST /azure-sas-validator/image com os parâmetros corretos', async () => {
    const sasData = { data: { responseUrl: 'https://sas.url', blobPath: 'images/logo.jpg', expiresAt: '2024-01-01' } }
    api.post.mockResolvedValue({ data: sasData })

    const result = await azureBlobService.requestSasToken({
      mime: 'image/jpeg',
      extension: 'jpg',
      size: 256,
      origin: 'newsletters',
      origin_id: 1,
      input_alias: 'media',
    })

    expect(api.post).toHaveBeenCalledWith('/azure-sas-validator/image', {
      mime: 'image/jpeg',
      extension: 'jpg',
      size: 256,
      origin: 'newsletters',
      origin_id: 1,
      input_alias: 'media',
    })
    expect(result).toEqual(sasData)
  })
})

// ── requestAttachmentSasTokens ────────────────────────────────────────────────

describe('azureBlobService.requestAttachmentSasTokens', () => {
  it('chama POST /azure-sas-validator/attachment com origin=lessons e origin_children=lesson_attachments', async () => {
    const sasData = { data: [{ responseUrl: 'https://sas.url/attach', blobPath: 'lessons/9/lesson_attachments/attachments_2024.pdf', expiresAt: '2024-01-01' }] }
    api.post.mockResolvedValue({ data: sasData })

    const result = await azureBlobService.requestAttachmentSasTokens({
      mime: 'application/pdf',
      extension: 'pdf',
      size: 512,
      origin_id: 9,
      quantity: 1,
    })

    expect(api.post).toHaveBeenCalledWith('/azure-sas-validator/attachment', {
      mime: 'application/pdf',
      extension: 'pdf',
      size: 512,
      origin: 'lessons',
      origin_id: 9,
      origin_children: 'lesson_attachments',
      input_alias: 'attachments',
      quantity: 1,
    })
    expect(result).toEqual(sasData)
  })

  it('usa quantity=1 por padrão', async () => {
    api.post.mockResolvedValue({ data: { data: [] } })
    await azureBlobService.requestAttachmentSasTokens({ mime: 'application/pdf', extension: 'pdf', size: 100, origin_id: 1 })
    expect(api.post).toHaveBeenCalledWith(expect.any(String), expect.objectContaining({ quantity: 1 }))
  })

  it('propaga erro de rede', async () => {
    api.post.mockRejectedValue(new Error('network'))
    await expect(
      azureBlobService.requestAttachmentSasTokens({ mime: 'application/pdf', extension: 'pdf', size: 100, origin_id: 1 })
    ).rejects.toThrow('network')
  })
})

// ── requestVideoSasToken ──────────────────────────────────────────────────────

describe('azureBlobService.requestVideoSasToken', () => {
  it('chama POST /azure-sas-validator/video com mime/extension/origin/input_alias fixos', async () => {
    const sasData = { responseUrl: 'https://sas.url/video', blobPath: 'lessons/5/video_path/video.mp4', expiresAt: '2024-01-01' }
    // Backend retorna Laravel JsonResource: { data: { responseUrl, blobPath, expiresAt } }
    api.post.mockResolvedValue({ data: { data: sasData } })

    const result = await azureBlobService.requestVideoSasToken({ size: 10240, origin_id: 5 })

    expect(api.post).toHaveBeenCalledWith('/azure-sas-validator/video', {
      mime: 'video/mp4',
      extension: 'mp4',
      size: 10240,
      origin: 'lessons',
      origin_id: 5,
      input_alias: 'video',
    })
    expect(result).toEqual(sasData)
  })

  it('retorna objeto único desembrulhado do wrapper Laravel (não array)', async () => {
    const sasData = { responseUrl: 'https://sas.url/video', blobPath: 'lessons/1/video.mp4', expiresAt: '2024-01-01' }
    api.post.mockResolvedValue({ data: { data: sasData } })
    const result = await azureBlobService.requestVideoSasToken({ size: 512, origin_id: 1 })
    expect(Array.isArray(result)).toBe(false)
    expect(result).toHaveProperty('responseUrl')
  })

  it('propaga erro de rede', async () => {
    api.post.mockRejectedValue(new Error('network'))
    await expect(azureBlobService.requestVideoSasToken({ size: 100, origin_id: 1 })).rejects.toThrow('network')
  })
})

// ── requestReadSasToken ──────────────────────────────────────────────────────

describe('azureBlobService.requestReadSasToken', () => {
  it('chama POST /azure-sas-validator/read e desembrulha o wrapper do Laravel', async () => {
    const sasData = { responseUrl: 'https://sas.url/read', blobPath: 'lessons/5/video.mp4', expiresAt: '2026-10-07T12:00:00Z' }
    api.post.mockResolvedValue({ data: { data: sasData } })

    const result = await azureBlobService.requestReadSasToken({
      origin: 'lessons',
      origin_id: 5,
      input_alias: 'video',
    })

    expect(api.post).toHaveBeenCalledWith('/azure-sas-validator/read', {
      origin: 'lessons',
      origin_id: 5,
      input_alias: 'video',
    })
    expect(result).toEqual(sasData)
  })

  it('funciona para anexos (origin lesson_attachments)', async () => {
    api.post.mockResolvedValue({ data: { data: { responseUrl: 'https://sas.url/a' } } })
    await azureBlobService.requestReadSasToken({
      origin: 'lesson_attachments',
      origin_id: 12,
      input_alias: 'attachments',
    })
    expect(api.post).toHaveBeenCalledWith('/azure-sas-validator/read', {
      origin: 'lesson_attachments',
      origin_id: 12,
      input_alias: 'attachments',
    })
  })

  it('propaga erro (ex.: 422 de registro inexistente)', async () => {
    api.post.mockRejectedValue({ response: { status: 422 } })
    await expect(
      azureBlobService.requestReadSasToken({ origin: 'lessons', origin_id: 1, input_alias: 'video' }),
    ).rejects.toEqual({ response: { status: 422 } })
  })
})

// ── requestDeleteSasToken ────────────────────────────────────────────────────

describe('azureBlobService.requestDeleteSasToken', () => {
  it('chama POST /azure-sas-validator/delete com origin/origin_id/input_alias', async () => {
    const sasData = { data: { responseUrl: 'https://sas.url/delete', blobPath: 'lessons/9/lesson_attachments/file.pdf', expiresAt: '2024-01-01' } }
    api.post.mockResolvedValue({ data: sasData })

    const result = await azureBlobService.requestDeleteSasToken({
      origin: 'lesson_attachments',
      origin_id: 3,
      input_alias: 'attachments',
    })

    expect(api.post).toHaveBeenCalledWith('/azure-sas-validator/delete', {
      origin: 'lesson_attachments',
      origin_id: 3,
      input_alias: 'attachments',
    })
    expect(result).toEqual(sasData)
  })

  it('propaga erro de rede', async () => {
    api.post.mockRejectedValue(new Error('network'))
    await expect(
      azureBlobService.requestDeleteSasToken({ origin: 'lesson_attachments', origin_id: 3, input_alias: 'attachments' })
    ).rejects.toThrow('network')
  })
})

// ── uploadToBlob ──────────────────────────────────────────────────────────────

describe('azureBlobService.uploadToBlob', () => {
  it('faz PUT na uploadUrl com headers corretos', async () => {
    const mockFetch = vi.fn().mockResolvedValue({ ok: true })
    vi.stubGlobal('fetch', mockFetch)
    const file = new File(['content'], 'foto.jpg', { type: 'image/jpeg' })

    await azureBlobService.uploadToBlob('https://sas.url/blob', file)

    expect(mockFetch).toHaveBeenCalledWith('https://sas.url/blob', {
      method: 'PUT',
      headers: { 'x-ms-blob-type': 'BlockBlob', 'Content-Type': 'image/jpeg' },
      body: file,
    })
  })

  it('lança erro quando a resposta não é ok', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 403 }))
    const file = new File(['x'], 'x.pdf', { type: 'application/pdf' })
    await expect(azureBlobService.uploadToBlob('https://sas.url', file)).rejects.toThrow('Azure upload failed: 403')
  })
})

// ── uploadToBlobWithProgress ─────────────────────────────────────────────────

class FakeXhr {
  static last = null
  constructor() {
    FakeXhr.last = this
    this.headers = {}
    this.upload = {}
    this.status = 0
    this.aborted = false
  }
  open(method, url) {
    this.method = method
    this.url = url
  }
  setRequestHeader(k, v) {
    this.headers[k] = v
  }
  send(body) {
    this.body = body
  }
  abort() {
    this.aborted = true
    this.onabort?.()
  }
  // helpers dos testes
  progress(loaded, total, lengthComputable = true) {
    this.upload.onprogress?.({ loaded, total, lengthComputable })
  }
  finish(status) {
    this.status = status
    this.onload?.()
  }
}

describe('azureBlobService.uploadToBlobWithProgress', () => {
  const file = () => new File(['x'], 'aula.mp4', { type: 'video/mp4' })

  beforeEach(() => {
    vi.stubGlobal('XMLHttpRequest', FakeXhr)
    FakeXhr.last = null
  })
  afterEach(() => {
    vi.unstubAllGlobals()
    vi.useRealTimers()
  })

  it('faz PUT com os headers do blob e envia o arquivo', async () => {
    const f = file()
    const p = azureBlobService.uploadToBlobWithProgress('https://sas.url/blob', f)
    const xhr = FakeXhr.last
    expect(xhr.method).toBe('PUT')
    expect(xhr.url).toBe('https://sas.url/blob')
    expect(xhr.headers).toEqual({ 'x-ms-blob-type': 'BlockBlob', 'Content-Type': 'video/mp4' })
    expect(xhr.body).toBe(f)
    xhr.finish(201)
    await expect(p).resolves.toBeUndefined()
  })

  it('informa o progresso em % e fecha em 100 ao concluir', async () => {
    const onProgress = vi.fn()
    const p = azureBlobService.uploadToBlobWithProgress('https://sas.url/blob', file(), { onProgress })
    FakeXhr.last.progress(25, 100)
    FakeXhr.last.progress(1, 3)
    FakeXhr.last.progress(5, 0, false) // sem tamanho calculável: ignora
    FakeXhr.last.finish(201)
    await p
    expect(onProgress.mock.calls.map((c) => c[0])).toEqual([25, 33, 100])
  })

  it('status de erro rejeita com o status', async () => {
    const p = azureBlobService.uploadToBlobWithProgress('https://sas.url/blob', file())
    FakeXhr.last.finish(403)
    await expect(p).rejects.toMatchObject({ message: 'Azure upload failed: 403', status: 403 })
  })

  it('erro de rede rejeita com network=true', async () => {
    const p = azureBlobService.uploadToBlobWithProgress('https://sas.url/blob', file())
    FakeXhr.last.onerror()
    await expect(p).rejects.toMatchObject({ network: true })
  })

  it('o signal cancela o envio (cancelled=true)', async () => {
    const controller = new AbortController()
    const p = azureBlobService.uploadToBlobWithProgress('https://sas.url/blob', file(), { signal: controller.signal })
    controller.abort()
    await expect(p).rejects.toMatchObject({ cancelled: true })
    expect(FakeXhr.last.aborted).toBe(true)
  })

  it('signal já abortado rejeita sem enviar nada', async () => {
    const controller = new AbortController()
    controller.abort()
    await expect(
      azureBlobService.uploadToBlobWithProgress('https://sas.url/blob', file(), { signal: controller.signal }),
    ).rejects.toMatchObject({ cancelled: true })
    expect(FakeXhr.last.body).toBeUndefined()
  })

  it('sem progresso por stallTimeoutMs aborta com stalled=true', async () => {
    vi.useFakeTimers()
    const p = azureBlobService.uploadToBlobWithProgress('https://sas.url/blob', file(), { stallTimeoutMs: 1000 })
    const assertion = expect(p).rejects.toMatchObject({ stalled: true })
    await vi.advanceTimersByTimeAsync(1001)
    await assertion
  })

  it('cada progresso reinicia o relógio de travamento', async () => {
    vi.useFakeTimers()
    const p = azureBlobService.uploadToBlobWithProgress('https://sas.url/blob', file(), { stallTimeoutMs: 1000 })
    await vi.advanceTimersByTimeAsync(800)
    FakeXhr.last.progress(10, 100)
    await vi.advanceTimersByTimeAsync(800)
    expect(FakeXhr.last.aborted).toBe(false)
    FakeXhr.last.finish(201)
    await expect(p).resolves.toBeUndefined()
  })
})

// ── uploadToBlobInBlocks ──────────────────────────────────────────────────────

/** XHR que responde sozinho: `respond(req)` devolve o status (ou 'network'/'hang'). */
function makeAutoXhr(respond) {
  const requests = []
  let active = 0
  let maxActive = 0
  class AutoXhr {
    constructor() {
      this.headers = {}
      this.upload = {}
      this.status = 0
    }
    open(method, url) {
      this.method = method
      this.url = url
    }
    setRequestHeader(k, v) {
      this.headers[k] = v
    }
    abort() {
      active--
      this.onabort?.()
    }
    send(body) {
      const req = { method: this.method, url: this.url, headers: this.headers, body }
      requests.push(req)
      active++
      maxActive = Math.max(maxActive, active)
      setTimeout(() => {
        const result = respond(req, requests)
        if (result === 'hang') return
        active--
        if (result === 'network') return this.onerror?.()
        this.upload.onprogress?.({ loaded: body.size ?? body.length, total: body.size ?? body.length, lengthComputable: true })
        this.status = result
        this.onload?.()
      }, 0)
    }
  }
  return { AutoXhr, requests, getMaxActive: () => maxActive }
}

describe('azureBlobService.uploadToBlobInBlocks', () => {
  const URL_SAS = 'https://acc.blob.core.windows.net/c/lessons/1/video_x.mp4?sv=1&sig=a%2Bb'
  const bigFile = () => new File(['abcdefghij'], 'aula.mp4', { type: 'video/mp4' }) // 10 bytes
  const opts = { blockSize: 3, retryBaseDelayMs: 0 } // 4 blocos: 3+3+3+1

  afterEach(() => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it('arquivo de até um bloco usa o PUT único com progresso', async () => {
    const spy = vi.spyOn(azureBlobService, 'uploadToBlobWithProgress').mockResolvedValue()
    const f = new File(['x'], 'a.mp4', { type: 'video/mp4' })
    const onProgress = vi.fn()
    await azureBlobService.uploadToBlobInBlocks(URL_SAS, f, { onProgress })
    expect(spy).toHaveBeenCalledWith(URL_SAS, f, expect.objectContaining({ onProgress }))
  })

  it('envia todos os blocos e confirma a lista na ordem, com o content-type do arquivo', async () => {
    const { AutoXhr, requests } = makeAutoXhr(() => 201)
    vi.stubGlobal('XMLHttpRequest', AutoXhr)

    await azureBlobService.uploadToBlobInBlocks(URL_SAS, bigFile(), opts)

    const blocks = requests.filter((r) => r.url.includes('comp=block&'))
    const list = requests.find((r) => r.url.includes('comp=blocklist'))
    expect(blocks).toHaveLength(4)
    expect(blocks.every((r) => r.url.startsWith(`${URL_SAS}&comp=block&blockid=`))).toBe(true) // SAS intacto
    const ids = ['000000', '000001', '000002', '000003'].map((s) => btoa(s))
    expect(new Set(blocks.map((r) => r.url.split('blockid=')[1]))).toEqual(new Set(ids.map(encodeURIComponent)))
    expect(list.headers).toEqual({ 'x-ms-blob-content-type': 'video/mp4', 'Content-Type': 'application/xml' })
    expect(list.body).toBe(
      '<?xml version="1.0" encoding="utf-8"?><BlockList>' + ids.map((i) => `<Latest>${i}</Latest>`).join('') + '</BlockList>',
    )
    expect(requests.at(-1)).toBe(list) // commit só depois de todos os blocos
  })

  it('respeita o limite de concorrência', async () => {
    const { AutoXhr, getMaxActive } = makeAutoXhr(() => 201)
    vi.stubGlobal('XMLHttpRequest', AutoXhr)
    await azureBlobService.uploadToBlobInBlocks(URL_SAS, bigFile(), { ...opts, concurrency: 2 })
    expect(getMaxActive()).toBe(2)
  })

  it('progresso nunca decresce, fica abaixo de 100 até o commit e termina em 100', async () => {
    const { AutoXhr } = makeAutoXhr(() => 201)
    vi.stubGlobal('XMLHttpRequest', AutoXhr)
    const onProgress = vi.fn()
    await azureBlobService.uploadToBlobInBlocks(URL_SAS, bigFile(), { ...opts, concurrency: 1, onProgress })
    const values = onProgress.mock.calls.map((c) => c[0])
    expect(values.at(-1)).toBe(100)
    expect(values.slice(0, -1).every((v) => v < 100)).toBe(true)
    expect([...values].sort((a, b) => a - b)).toEqual(values)
  })

  it('reenvia só o bloco que falhou com 5xx', async () => {
    let failedOnce = false
    const { AutoXhr, requests } = makeAutoXhr((req) => {
      if (req.url.includes(encodeURIComponent(btoa('000001'))) && !failedOnce) {
        failedOnce = true
        return 503
      }
      return 201
    })
    vi.stubGlobal('XMLHttpRequest', AutoXhr)

    await azureBlobService.uploadToBlobInBlocks(URL_SAS, bigFile(), opts)

    const block1 = requests.filter((r) => r.url.includes(encodeURIComponent(btoa('000001'))))
    expect(block1).toHaveLength(2)
    expect(requests.filter((r) => r.url.includes('comp=block&'))).toHaveLength(5)
  })

  it('erro de rede também é reenviado', async () => {
    let failedOnce = false
    const { AutoXhr } = makeAutoXhr(() => {
      if (!failedOnce) {
        failedOnce = true
        return 'network'
      }
      return 201
    })
    vi.stubGlobal('XMLHttpRequest', AutoXhr)
    await expect(azureBlobService.uploadToBlobInBlocks(URL_SAS, bigFile(), opts)).resolves.toBeUndefined()
  })

  it('403 (ex.: SAS expirado) não é reenviado e rejeita com o status', async () => {
    const { AutoXhr, requests } = makeAutoXhr(() => 403)
    vi.stubGlobal('XMLHttpRequest', AutoXhr)
    await expect(azureBlobService.uploadToBlobInBlocks(URL_SAS, bigFile(), { ...opts, concurrency: 1 })).rejects.toMatchObject({
      status: 403,
    })
    expect(requests).toHaveLength(1)
  })

  it('esgotadas as tentativas, rejeita com o último erro', async () => {
    const { AutoXhr, requests } = makeAutoXhr(() => 500)
    vi.stubGlobal('XMLHttpRequest', AutoXhr)
    await expect(
      azureBlobService.uploadToBlobInBlocks(URL_SAS, bigFile(), { ...opts, concurrency: 1, maxRetries: 2 }),
    ).rejects.toMatchObject({ status: 500 })
    expect(requests).toHaveLength(3) // 1 + 2 retentativas
    expect(requests.some((r) => r.url.includes('comp=blocklist'))).toBe(false)
  })

  it('falha no commit da lista também rejeita', async () => {
    const { AutoXhr } = makeAutoXhr((req) => (req.url.includes('comp=blocklist') ? 400 : 201))
    vi.stubGlobal('XMLHttpRequest', AutoXhr)
    await expect(azureBlobService.uploadToBlobInBlocks(URL_SAS, bigFile(), opts)).rejects.toMatchObject({ status: 400 })
  })

  it('o signal cancela os blocos em andamento (cancelled=true) e não confirma a lista', async () => {
    const controller = new AbortController()
    const { AutoXhr, requests } = makeAutoXhr(() => 'hang')
    vi.stubGlobal('XMLHttpRequest', AutoXhr)
    const p = azureBlobService.uploadToBlobInBlocks(URL_SAS, bigFile(), { ...opts, signal: controller.signal })
    await new Promise((r) => setTimeout(r, 5))
    controller.abort()
    await expect(p).rejects.toMatchObject({ cancelled: true })
    expect(requests.some((r) => r.url.includes('comp=blocklist'))).toBe(false)
  })

  it('signal já abortado rejeita sem enviar nada', async () => {
    const controller = new AbortController()
    controller.abort()
    const { AutoXhr, requests } = makeAutoXhr(() => 201)
    vi.stubGlobal('XMLHttpRequest', AutoXhr)
    await expect(
      azureBlobService.uploadToBlobInBlocks(URL_SAS, bigFile(), { ...opts, signal: controller.signal }),
    ).rejects.toMatchObject({ cancelled: true })
    expect(requests).toHaveLength(0)
  })

  it('bloco travado (stalled) é tratado como transitório e reenviado', async () => {
    let hung = false
    const { AutoXhr, requests } = makeAutoXhr(() => {
      if (!hung) {
        hung = true
        return 'hang'
      }
      return 201
    })
    vi.stubGlobal('XMLHttpRequest', AutoXhr)
    await azureBlobService.uploadToBlobInBlocks(URL_SAS, bigFile(), { ...opts, stallTimeoutMs: 20 })
    expect(requests.filter((r) => r.url.includes('comp=block&')).length).toBe(5)
  })
})

// ── deleteBlob ────────────────────────────────────────────────────────────────

describe('azureBlobService.deleteBlob', () => {
  it('faz DELETE na URL fornecida', async () => {
    const mockFetch = vi.fn().mockResolvedValue({ ok: true })
    vi.stubGlobal('fetch', mockFetch)

    await azureBlobService.deleteBlob('https://blob.url/path/file.pdf')

    expect(mockFetch).toHaveBeenCalledWith('https://blob.url/path/file.pdf', { method: 'DELETE' })
  })

  it('lança erro quando o delete falha', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 403 }))
    await expect(azureBlobService.deleteBlob('https://blob.url/file.pdf')).rejects.toThrow('Azure blob delete failed: 403')
  })
})
