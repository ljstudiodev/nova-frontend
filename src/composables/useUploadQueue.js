import { storeToRefs } from 'pinia'
import lessonService from '@/services/lesson.service'
import azureBlobService from '@/services/azureBlob.service'
import { useUploadStore } from '@/stores/upload.store'
import { useToast } from '@/composables/useToast'
import { useBlobRegistration } from '@/composables/useBlobRegistration'
import { createSpeedTracker } from '@/lib/uploadMetrics'
import { waitForRegistration, unwrapRecord } from '@/lib/blobRegistration'

const THUMBNAIL_TARGET = (lessonId) => ({ origin: 'lessons', originId: lessonId, inputAlias: 'thumbnail' })

const MAX_CONCURRENT_UPLOADS = 2
const DONE_DISMISS_MS = 8000
const ATTACHMENT_MIME = { pdf: 'application/pdf', zip: 'application/zip' }
const FINISHED_STATUSES = ['done', 'error', 'cancelled']

// File e AbortController não são serializáveis: ficam aqui, fora da store.
// id → { file, controller, blobPath, previousPath }
const runtime = new Map()
let sequence = 0

/**
 * useUploadQueue — fila global de uploads de arquivos de aulas.
 *
 * O envio roda fora da tela que o iniciou: o usuário pode fechar o modal e
 * navegar pelo app enquanto o arquivo sobe. Até MAX_CONCURRENT_UPLOADS envios
 * simultâneos; os demais esperam na fila.
 *
 * Tipos de item: 'video', 'attachment' e 'thumbnail' (imagem de capa da aula).
 *
 * Fluxo de cada item:
 *   queued → uploading → processing → done   (ou error / cancelled)
 *   - uploading: SAS + envio direto ao Azure (vídeo em blocos paralelos).
 *   - processing: arquivo já está no Azure; consulta até o webhook BlobCreated
 *     registrar `video_path` (diferente do anterior, no caso de troca), o anexo
 *     ou a thumbnail no banco.
 *
 * Fechar a aba interrompe os envios em andamento (ver useUploadGuards).
 */
export function useUploadQueue() {
  const store = useUploadStore()
  const toast = useToast()
  const blobRegistration = useBlobRegistration()
  const { items, pendingUploads, hasPendingUploads, overallProgress, lastReadyLesson } = storeToRefs(store)

  // ── Execução ──────────────────────────────────────────────────────────────

  async function sendVideo(item, file, { onProgress, signal }) {
    const sas = await azureBlobService.requestVideoSasToken({
      size: Math.ceil(file.size / 1024),
      origin_id: item.lessonId,
    })
    await azureBlobService.uploadToBlobInBlocks(sas.responseUrl, file, { onProgress, signal })
    return sas.blobPath
  }

  async function sendAttachment(item, file, { onProgress, signal }) {
    const ext = file.name.split('.').pop().toLowerCase()
    const sasResponse = await azureBlobService.requestAttachmentSasTokens({
      mime: ATTACHMENT_MIME[ext],
      extension: ext,
      size: Math.ceil(file.size / 1024),
      origin_id: item.lessonId,
      quantity: 1,
    })
    const [sas] = sasResponse.data
    await azureBlobService.uploadToBlobWithProgress(sas.responseUrl, file, { onProgress, signal })
    return sas.blobPath
  }

  async function sendThumbnail(item, file, { onProgress, signal }) {
    // Caminho gravado hoje: o registro só é confirmado quando ele mudar
    const entry = runtime.get(item.id)
    entry.previousPath = await blobRegistration.snapshot(THUMBNAIL_TARGET(item.lessonId))

    const ext = file.name.split('.').pop().toLowerCase()
    const sasResponse = await azureBlobService.requestSasToken({
      mime: file.type,
      extension: ext,
      size: Math.ceil(file.size / 1024),
      origin: 'lessons',
      origin_id: item.lessonId,
      input_alias: 'thumbnail',
    })
    const { responseUrl, blobPath } = sasResponse.data
    await azureBlobService.uploadToBlobWithProgress(responseUrl, file, { onProgress, signal })
    return blobPath
  }

  function handleFailure(id, err) {
    if (err?.cancelled) {
      store.update(id, { status: 'cancelled', error: null, speed: 0, etaSeconds: null })
      return
    }
    const message = err?.stalled
      ? 'O envio ficou parado e foi interrompido.'
      : 'Erro ao enviar o arquivo.'
    store.update(id, { status: 'error', error: message, speed: 0, etaSeconds: null })
    toast.error(`${message} Abra a bandeja de envios para tentar de novo.`)
  }

  function finish(id, { ready }) {
    const item = store.getItem(id)
    if (!item) return
    store.update(id, { status: 'done' })
    if (ready) {
      toast.success(`"${item.fileName}" enviado para a aula "${item.lessonName}".`)
    } else {
      toast.warning(
        `"${item.fileName}" foi enviado, mas o registro na aula "${item.lessonName}" está demorando. Atualize a página em alguns instantes.`,
      )
    }
    setTimeout(() => dismiss(id), DONE_DISMISS_MS)
  }

  /** Thumbnail: o recurso da aula pode não trazer o caminho, então confirma pelo endpoint de leitura. */
  async function waitForThumbnail(id) {
    const entry = runtime.get(id)
    const { ready, cancelled } = await blobRegistration.waitForUpload(
      THUMBNAIL_TARGET(store.getItem(id).lessonId),
      entry.previousPath,
      { isCancelled: () => !store.getItem(id) },
    )
    if (cancelled) return
    if (ready) {
      try {
        // Atualiza listas abertas com a aula já com a thumbnail nova
        const lesson = unwrapRecord(await lessonService.show(store.getItem(id).lessonId))
        if (lesson) store.setReadyLesson(lesson)
      } catch {
        // a thumbnail já está registrada; a lista atualiza no próximo carregamento
      }
    }
    finish(id, { ready })
  }

  async function waitForProcessing(id) {
    if (store.getItem(id)?.kind === 'thumbnail') return waitForThumbnail(id)

    const entry = runtime.get(id)
    const isReady = (lesson) => {
      const item = store.getItem(id)
      // Vídeo: pronto quando o caminho existe e mudou (na troca, o antigo ainda está lá até o webhook)
      if (item?.kind === 'video') return !!lesson?.video_path && lesson.video_path !== entry.previousPath
      return !!lesson?.attachments?.some((a) => a.file_path?.endsWith(entry.blobPath))
    }

    // Espera o webhook registrar o arquivo (intervalos crescentes, ~4,5 min no total).
    const { ready, value, cancelled } = await waitForRegistration({
      fetch: async () => unwrapRecord(await lessonService.show(store.getItem(id).lessonId)),
      isReady,
      isCancelled: () => !store.getItem(id), // dispensado enquanto esperava
    })
    if (cancelled) return
    if (ready) store.setReadyLesson(value)
    finish(id, { ready })
  }

  async function run(id) {
    const item = store.getItem(id)
    const entry = runtime.get(id)
    if (!item || !entry) return

    const controller = new AbortController()
    entry.controller = controller
    store.update(id, { status: 'uploading', progress: 0, error: null, speed: 0, etaSeconds: null })

    const tracker = createSpeedTracker(item.size)
    const onProgress = (percent) => store.update(id, { progress: percent, ...tracker.update(percent) })
    const send = { video: sendVideo, thumbnail: sendThumbnail }[item.kind] ?? sendAttachment

    try {
      entry.blobPath = await send(item, entry.file, { onProgress, signal: controller.signal })
    } catch (err) {
      handleFailure(id, err)
      pump()
      return
    }

    store.update(id, { status: 'processing', progress: 100, speed: 0, etaSeconds: null })
    pump()
    await waitForProcessing(id)
  }

  /** Inicia os próximos itens da fila enquanto houver vaga. */
  function pump() {
    let free = MAX_CONCURRENT_UPLOADS - store.items.filter((i) => i.status === 'uploading').length
    for (const item of store.items.filter((i) => i.status === 'queued')) {
      if (free <= 0) break
      free--
      // `run` marca o item como 'uploading' de forma síncrona, antes do primeiro await.
      run(item.id)
    }
  }

  // ── Ações públicas ────────────────────────────────────────────────────────

  /**
   * Enfileira o upload dos arquivos de uma aula já criada.
   *
   * @param {{ lesson: { id: number, name: string, video_path?: string }, type: 'video'|'file'|'thumbnail', files: File[] }} params
   *   Vídeo e thumbnail enviam só o primeiro arquivo; anexos, todos (um item por arquivo).
   *   Em troca de vídeo, `lesson.video_path` é o caminho atual (para saber quando o novo foi registrado).
   */
  function enqueueLessonUpload({ lesson, type, files }) {
    const single = type === 'video' || type === 'thumbnail'
    const list = single ? [files[0]] : Array.from(files)
    for (const file of list) {
      const id = `upload-${++sequence}`
      runtime.set(id, {
        file,
        controller: null,
        blobPath: null,
        previousPath: type === 'video' ? (lesson.video_path ?? '') : '',
      })
      store.add({
        id,
        lessonId: lesson.id,
        lessonName: lesson.name,
        kind: single ? type : 'attachment',
        fileName: file.name,
        size: file.size,
      })
    }
    pump()
  }

  /** Cancela um envio na fila ou em andamento. */
  function cancel(id) {
    const item = store.getItem(id)
    if (!item) return
    if (item.status === 'queued') {
      store.update(id, { status: 'cancelled' })
    } else if (item.status === 'uploading') {
      runtime.get(id)?.controller?.abort()
    }
  }

  /** Reenvia do começo um item que falhou ou foi cancelado (pede SAS novo). */
  function retry(id) {
    const item = store.getItem(id)
    if (!item || !['error', 'cancelled'].includes(item.status) || !runtime.has(id)) return
    store.update(id, { status: 'queued', progress: 0, error: null, speed: 0, etaSeconds: null })
    pump()
  }

  /** Remove da bandeja um item já finalizado (concluído, com erro ou cancelado). */
  function dismiss(id) {
    const item = store.getItem(id)
    if (!item || !FINISHED_STATUSES.includes(item.status)) return
    runtime.delete(id)
    store.remove(id)
  }

  function clearFinished() {
    store.items.filter((i) => FINISHED_STATUSES.includes(i.status)).forEach((i) => dismiss(i.id))
  }

  return {
    items,
    pendingUploads,
    hasPendingUploads,
    overallProgress,
    lastReadyLesson,
    enqueueLessonUpload,
    cancel,
    retry,
    dismiss,
    clearFinished,
  }
}
