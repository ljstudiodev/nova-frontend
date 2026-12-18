import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'

vi.mock('@/services/lesson.service', () => ({ default: { show: vi.fn() } }))
vi.mock('@/services/azureBlob.service', () => ({
  default: {
    requestVideoSasToken: vi.fn(),
    requestAttachmentSasTokens: vi.fn(),
    requestSasToken: vi.fn(),
    uploadToBlobInBlocks: vi.fn(),
    uploadToBlobWithProgress: vi.fn(),
  },
}))
const registration = { snapshot: vi.fn(), waitForUpload: vi.fn() }
vi.mock('@/composables/useBlobRegistration', () => ({ useBlobRegistration: () => registration }))
const toast = { success: vi.fn(), warning: vi.fn(), error: vi.fn() }
vi.mock('@/composables/useToast', () => ({ useToast: () => toast }))

import lessonService from '@/services/lesson.service'
import azureBlobService from '@/services/azureBlob.service'
import { useUploadStore } from '@/stores/upload.store'
import { useUploadQueue } from '@/composables/useUploadQueue'

const lesson = { id: 10, name: 'Aula 1' }
const makeFile = (name = 'aula.mp4', size = 2048) => new File([new ArrayBuffer(size)], name)
// Várias passadas: cada `await` da cadeia (SAS → envio → status) precisa de um turno de microtasks.
const flush = async () => {
  for (let i = 0; i < 5; i++) await vi.advanceTimersByTimeAsync(0)
}
const tick = (ms) => vi.advanceTimersByTimeAsync(ms)
const abortable = (signal) =>
  new Promise((_resolve, reject) =>
    signal.addEventListener('abort', () => reject(Object.assign(new Error('cancelled'), { cancelled: true }))),
  )

let store
let queue

beforeEach(() => {
  setActivePinia(createPinia())
  vi.clearAllMocks()
  vi.useFakeTimers()
  store = useUploadStore()
  queue = useUploadQueue()
  azureBlobService.requestVideoSasToken.mockResolvedValue({
    responseUrl: 'https://sas/video',
    blobPath: 'lessons/10/video_x.mp4',
  })
  azureBlobService.requestAttachmentSasTokens.mockImplementation(async ({ extension }) => ({
    data: [{ responseUrl: 'https://sas/attach', blobPath: `lessons/10/lesson_attachments/attachments_x.${extension}` }],
  }))
  azureBlobService.requestSasToken.mockResolvedValue({
    data: { responseUrl: 'https://sas/thumb', blobPath: 'lessons/10/thumbnail_x.png' },
  })
  registration.snapshot.mockResolvedValue('old/thumb.png')
  registration.waitForUpload.mockResolvedValue({ ready: true, cancelled: false })
  azureBlobService.uploadToBlobInBlocks.mockResolvedValue()
  azureBlobService.uploadToBlobWithProgress.mockResolvedValue()
  lessonService.show.mockResolvedValue({ data: { id: 10, video_path: null, attachments: [] } })
})

afterEach(() => vi.useRealTimers())

// ── Vídeo ───────────────────────────────────────────────────────────────────
describe('useUploadQueue — vídeo', () => {
  it('pede o SAS, envia em blocos e passa para "processing"', async () => {
    const file = makeFile('aula.mp4', 2048)
    queue.enqueueLessonUpload({ lesson, type: 'video', files: [file] })
    await flush()

    expect(azureBlobService.requestVideoSasToken).toHaveBeenCalledWith({ size: 2, origin_id: 10 })
    expect(azureBlobService.uploadToBlobInBlocks).toHaveBeenCalledWith(
      'https://sas/video',
      file,
      expect.objectContaining({ onProgress: expect.any(Function), signal: expect.any(AbortSignal) }),
    )
    expect(store.items[0]).toMatchObject({
      lessonId: 10,
      lessonName: 'Aula 1',
      kind: 'video',
      fileName: 'aula.mp4',
      status: 'processing',
      progress: 100,
    })
  })

  it('só o primeiro arquivo é enviado no tipo vídeo', async () => {
    queue.enqueueLessonUpload({ lesson, type: 'video', files: [makeFile('a.mp4'), makeFile('b.mp4')] })
    await flush()
    expect(store.items).toHaveLength(1)
  })

  it('o progresso do envio chega ao store com velocidade e tempo restante', async () => {
    let reportProgress
    azureBlobService.uploadToBlobInBlocks.mockImplementation((_url, _file, { onProgress }) => {
      reportProgress = onProgress
      return new Promise(() => {})
    })
    queue.enqueueLessonUpload({ lesson, type: 'video', files: [makeFile()] })
    await flush()

    await tick(1000)
    reportProgress(50)

    expect(store.items[0]).toMatchObject({ status: 'uploading', progress: 50 })
    expect(store.items[0].speed).toBeGreaterThan(0)
    expect(store.items[0].etaSeconds).toBeGreaterThan(0)
  })

  it('conclui quando o backend registra video_path: avisa, publica a aula e some da bandeja', async () => {
    lessonService.show
      .mockResolvedValueOnce({ data: { id: 10, video_path: null } })
      .mockResolvedValueOnce({ data: { id: 10, video_path: 'subject/video.mp4' } })
    queue.enqueueLessonUpload({ lesson, type: 'video', files: [makeFile()] })
    await flush()

    await tick(3000)
    expect(store.items[0].status).toBe('processing')
    expect(store.lastReadyLesson).toBeNull()

    await tick(4000)
    expect(store.items[0].status).toBe('done')
    expect(store.lastReadyLesson).toEqual({ id: 10, video_path: 'subject/video.mp4' })
    expect(toast.success).toHaveBeenCalledWith(expect.stringContaining('aula.mp4'))

    await tick(8000)
    expect(store.items).toHaveLength(0)
  })

  it('aceita a aula sem o wrapper `data`', async () => {
    lessonService.show.mockResolvedValue({ id: 10, video_path: 'x' })
    queue.enqueueLessonUpload({ lesson, type: 'video', files: [makeFile()] })
    await flush()
    await tick(3000)
    expect(store.lastReadyLesson).toEqual({ id: 10, video_path: 'x' })
  })

  it('espera por vários minutos, com intervalos cada vez maiores (até 15 s)', async () => {
    queue.enqueueLessonUpload({ lesson, type: 'video', files: [makeFile()] })
    await flush()

    await tick(3000)
    expect(lessonService.show).toHaveBeenCalledTimes(1)
    await tick(3999)
    expect(lessonService.show).toHaveBeenCalledTimes(1) // 2ª consulta só aos +4 s
    await tick(1)
    expect(lessonService.show).toHaveBeenCalledTimes(2)

    await tick(60_000)
    expect(store.items[0].status).toBe('processing') // ainda esperando
  })

  it('esgotado o tempo de espera: conclui, avisa que o registro demora e não publica a aula', async () => {
    queue.enqueueLessonUpload({ lesson, type: 'video', files: [makeFile()] })
    await flush()
    await tick(282_000) // soma dos 24 intervalos (3 s … 15 s); o item some 8 s depois

    expect(lessonService.show).toHaveBeenCalledTimes(24)
    expect(store.items[0].status).toBe('done')
    expect(store.lastReadyLesson).toBeNull()
    expect(toast.success).not.toHaveBeenCalled()
    expect(toast.warning).toHaveBeenCalledWith(expect.stringContaining('está demorando'))
  })

  it('falha de rede na consulta não interrompe a espera', async () => {
    lessonService.show
      .mockRejectedValueOnce(new Error('network'))
      .mockResolvedValueOnce({ data: { id: 10, video_path: 'ok' } })
    queue.enqueueLessonUpload({ lesson, type: 'video', files: [makeFile()] })
    await flush()
    await tick(7000)
    expect(store.items[0].status).toBe('done')
    expect(store.lastReadyLesson).toEqual({ id: 10, video_path: 'ok' })
  })

  it('para de consultar se o item for removido durante a espera', async () => {
    queue.enqueueLessonUpload({ lesson, type: 'video', files: [makeFile()] })
    await flush()
    store.remove(store.items[0].id)
    await tick(3000)
    expect(lessonService.show).not.toHaveBeenCalled()
    expect(toast.success).not.toHaveBeenCalled()
  })
})

// ── Anexos ──────────────────────────────────────────────────────────────────
describe('useUploadQueue — anexos', () => {
  it('um item por arquivo, enviados com SAS de anexo', async () => {
    const pdf = makeFile('a.pdf', 1024)
    queue.enqueueLessonUpload({ lesson, type: 'file', files: [pdf] })
    await flush()

    expect(azureBlobService.requestAttachmentSasTokens).toHaveBeenCalledWith({
      mime: 'application/pdf',
      extension: 'pdf',
      size: 1,
      origin_id: 10,
      quantity: 1,
    })
    expect(azureBlobService.uploadToBlobWithProgress).toHaveBeenCalledWith(
      'https://sas/attach',
      pdf,
      expect.objectContaining({ onProgress: expect.any(Function), signal: expect.any(AbortSignal) }),
    )
    expect(store.items[0]).toMatchObject({ kind: 'attachment', fileName: 'a.pdf', status: 'processing' })
  })

  it('só conclui quando o anexo enviado aparece na aula', async () => {
    lessonService.show
      .mockResolvedValueOnce({ data: { id: 10, attachments: [{ file_path: 'outro/arquivo.pdf' }] } })
      .mockResolvedValueOnce({
        data: {
          id: 10,
          attachments: [{ file_path: 'container/blobs/lessons/10/lesson_attachments/attachments_x.pdf' }],
        },
      })
    queue.enqueueLessonUpload({ lesson, type: 'file', files: [makeFile('a.pdf', 1024)] })
    await flush()

    await tick(3000)
    expect(store.lastReadyLesson).toBeNull()
    await tick(4000)
    expect(store.lastReadyLesson.id).toBe(10)
    expect(store.items[0].status).toBe('done')
  })
})

// ── Concorrência ────────────────────────────────────────────────────────────
describe('useUploadQueue — concorrência', () => {
  it('no máximo 2 envios ao mesmo tempo; o próximo começa quando uma vaga abre', async () => {
    const resolvers = []
    azureBlobService.uploadToBlobWithProgress.mockImplementation(
      () => new Promise((resolve) => resolvers.push(resolve)),
    )
    queue.enqueueLessonUpload({
      lesson,
      type: 'file',
      files: [makeFile('a.pdf'), makeFile('b.pdf'), makeFile('c.pdf')],
    })
    await flush()

    expect(store.items.map((i) => i.status)).toEqual(['uploading', 'uploading', 'queued'])

    resolvers[0]()
    await flush()
    expect(store.items.map((i) => i.status)).toEqual(['processing', 'uploading', 'uploading'])
    expect(resolvers).toHaveLength(3)
  })
})

// ── Falhas ──────────────────────────────────────────────────────────────────
describe('useUploadQueue — falhas', () => {
  it('erro genérico: marca como erro, avisa e libera a vaga', async () => {
    azureBlobService.uploadToBlobInBlocks.mockRejectedValue(new Error('403'))
    queue.enqueueLessonUpload({ lesson, type: 'video', files: [makeFile()] })
    await flush()

    expect(store.items[0]).toMatchObject({ status: 'error', error: 'Erro ao enviar o arquivo.' })
    expect(toast.error).toHaveBeenCalledWith(expect.stringContaining('Erro ao enviar o arquivo.'))
  })

  it('envio travado (stalled) tem mensagem própria', async () => {
    azureBlobService.uploadToBlobInBlocks.mockRejectedValue(Object.assign(new Error('s'), { stalled: true }))
    queue.enqueueLessonUpload({ lesson, type: 'video', files: [makeFile()] })
    await flush()
    expect(store.items[0].error).toContain('ficou parado')
  })

  it('falha ao pedir o SAS também vira erro', async () => {
    azureBlobService.requestVideoSasToken.mockRejectedValue(new Error('500'))
    queue.enqueueLessonUpload({ lesson, type: 'video', files: [makeFile()] })
    await flush()
    expect(store.items[0].status).toBe('error')
    expect(azureBlobService.uploadToBlobInBlocks).not.toHaveBeenCalled()
  })

  it('um envio com erro não trava os da fila', async () => {
    azureBlobService.uploadToBlobWithProgress
      .mockRejectedValueOnce(new Error('x'))
      .mockRejectedValueOnce(new Error('y'))
      .mockResolvedValue()
    queue.enqueueLessonUpload({
      lesson,
      type: 'file',
      files: [makeFile('a.pdf'), makeFile('b.pdf'), makeFile('c.pdf')],
    })
    await flush()
    expect(store.items.map((i) => i.status)).toEqual(['error', 'error', 'processing'])
  })
})

// ── Cancelar / tentar de novo / dispensar ───────────────────────────────────
describe('useUploadQueue — cancel', () => {
  it('cancela um envio em andamento (aborta o signal) sem mostrar erro', async () => {
    azureBlobService.uploadToBlobInBlocks.mockImplementation((_u, _f, { signal }) => abortable(signal))
    queue.enqueueLessonUpload({ lesson, type: 'video', files: [makeFile()] })
    await flush()

    queue.cancel(store.items[0].id)
    await flush()

    expect(store.items[0].status).toBe('cancelled')
    expect(toast.error).not.toHaveBeenCalled()
  })

  it('cancela um item que ainda está na fila', async () => {
    azureBlobService.uploadToBlobWithProgress.mockImplementation(() => new Promise(() => {}))
    queue.enqueueLessonUpload({
      lesson,
      type: 'file',
      files: [makeFile('a.pdf'), makeFile('b.pdf'), makeFile('c.pdf')],
    })
    await flush()
    queue.cancel(store.items[2].id)
    expect(store.items[2].status).toBe('cancelled')
  })

  it('ignora id desconhecido e item que já está processando', async () => {
    queue.enqueueLessonUpload({ lesson, type: 'video', files: [makeFile()] })
    await flush()
    expect(() => queue.cancel('nada')).not.toThrow()
    queue.cancel(store.items[0].id)
    expect(store.items[0].status).toBe('processing')
  })
})

describe('useUploadQueue — retry', () => {
  it('reenvia do começo um item com erro, com SAS novo', async () => {
    azureBlobService.uploadToBlobInBlocks.mockRejectedValueOnce(new Error('x')).mockResolvedValue()
    queue.enqueueLessonUpload({ lesson, type: 'video', files: [makeFile()] })
    await flush()
    expect(store.items[0].status).toBe('error')

    queue.retry(store.items[0].id)
    await flush()

    expect(azureBlobService.requestVideoSasToken).toHaveBeenCalledTimes(2)
    expect(store.items[0]).toMatchObject({ status: 'processing', error: null })
  })

  it('também reenvia um item cancelado', async () => {
    azureBlobService.uploadToBlobInBlocks
      .mockImplementationOnce((_u, _f, { signal }) => abortable(signal))
      .mockResolvedValue()
    queue.enqueueLessonUpload({ lesson, type: 'video', files: [makeFile()] })
    await flush()
    queue.cancel(store.items[0].id)
    await flush()

    queue.retry(store.items[0].id)
    await flush()
    expect(store.items[0].status).toBe('processing')
  })

  it('ignora item em andamento, concluído ou desconhecido', async () => {
    queue.enqueueLessonUpload({ lesson, type: 'video', files: [makeFile()] })
    await flush()
    queue.retry(store.items[0].id) // processing
    queue.retry('nada')
    expect(azureBlobService.requestVideoSasToken).toHaveBeenCalledTimes(1)
  })

  it('ignora item que perdeu o arquivo (já dispensado do runtime)', async () => {
    azureBlobService.uploadToBlobInBlocks.mockRejectedValue(new Error('x'))
    queue.enqueueLessonUpload({ lesson, type: 'video', files: [makeFile()] })
    await flush()
    const { id } = store.items[0]
    queue.dismiss(id)
    store.add({ id, lessonId: 10, lessonName: 'A', kind: 'video', fileName: 'z.mp4', size: 1 })
    store.update(id, { status: 'error' })
    queue.retry(id)
    expect(store.getItem(id).status).toBe('error')
  })
})

describe('useUploadQueue — dismiss / clearFinished', () => {
  it('dispensa item com erro, mas não um envio em andamento', async () => {
    azureBlobService.uploadToBlobWithProgress
      .mockRejectedValueOnce(new Error('x'))
      .mockImplementation(() => new Promise(() => {}))
    queue.enqueueLessonUpload({ lesson, type: 'file', files: [makeFile('a.pdf'), makeFile('b.pdf')] })
    await flush()

    queue.dismiss(store.items[1].id) // uploading: ignorado
    expect(store.items).toHaveLength(2)
    queue.dismiss(store.items[0].id) // erro: removido
    expect(store.items).toHaveLength(1)
    queue.dismiss('nada')
  })

  it('clearFinished remove concluídos, com erro e cancelados', async () => {
    azureBlobService.uploadToBlobWithProgress
      .mockRejectedValueOnce(new Error('x'))
      .mockImplementation(() => new Promise(() => {}))
    queue.enqueueLessonUpload({ lesson, type: 'file', files: [makeFile('a.pdf'), makeFile('b.pdf')] })
    await flush()
    queue.clearFinished()
    expect(store.items.map((i) => i.fileName)).toEqual(['b.pdf'])
  })
})

describe('useUploadQueue — estado exposto', () => {
  it('expõe itens, pendentes e progresso geral reativos', async () => {
    azureBlobService.uploadToBlobInBlocks.mockImplementation(() => new Promise(() => {}))
    queue.enqueueLessonUpload({ lesson, type: 'video', files: [makeFile()] })
    await flush()
    expect(queue.items.value).toHaveLength(1)
    expect(queue.hasPendingUploads.value).toBe(true)
    expect(queue.pendingUploads.value).toHaveLength(1)
    expect(queue.overallProgress.value).toBe(0)
    expect(queue.lastReadyLesson.value).toBeNull()
  })
})

// ── Thumbnail ───────────────────────────────────────────────────────────────
describe('useUploadQueue — thumbnail', () => {
  const png = () => makeFile('capa.png', 4096)
  const target = { origin: 'lessons', originId: 10, inputAlias: 'thumbnail' }

  it('guarda o caminho anterior, pede o SAS de imagem e envia', async () => {
    const file = png()
    queue.enqueueLessonUpload({ lesson, type: 'thumbnail', files: [file] })
    await flush()

    expect(registration.snapshot).toHaveBeenCalledWith(target)
    expect(azureBlobService.requestSasToken).toHaveBeenCalledWith({
      mime: '',
      extension: 'png',
      size: 4,
      origin: 'lessons',
      origin_id: 10,
      input_alias: 'thumbnail',
    })
    expect(azureBlobService.uploadToBlobWithProgress).toHaveBeenCalledWith(
      'https://sas/thumb',
      file,
      expect.objectContaining({ onProgress: expect.any(Function), signal: expect.any(AbortSignal) }),
    )
    expect(store.items[0]).toMatchObject({ kind: 'thumbnail', fileName: 'capa.png' })
  })

  it('só o primeiro arquivo é enviado', async () => {
    queue.enqueueLessonUpload({ lesson, type: 'thumbnail', files: [png(), makeFile('b.png')] })
    await flush()
    expect(store.items).toHaveLength(1)
  })

  it('espera o caminho mudar, publica a aula atualizada e conclui com sucesso', async () => {
    lessonService.show.mockResolvedValue({ data: { id: 10, thumbnail_path: 'novo/caminho.png' } })
    queue.enqueueLessonUpload({ lesson, type: 'thumbnail', files: [png()] })
    await flush()

    expect(registration.waitForUpload).toHaveBeenCalledWith(target, 'old/thumb.png', {
      isCancelled: expect.any(Function),
    })
    expect(lessonService.show).toHaveBeenCalledWith(10)
    expect(store.lastReadyLesson).toEqual({ id: 10, thumbnail_path: 'novo/caminho.png' })
    expect(store.items[0].status).toBe('done')
    expect(toast.success).toHaveBeenCalled()
  })

  it('falha ao recarregar a aula não impede a conclusão', async () => {
    lessonService.show.mockRejectedValue(new Error('rede'))
    queue.enqueueLessonUpload({ lesson, type: 'thumbnail', files: [png()] })
    await flush()

    expect(store.items[0].status).toBe('done')
    expect(toast.success).toHaveBeenCalled()
  })

  it('resposta vazia da aula não publica nada', async () => {
    lessonService.show.mockResolvedValue(undefined)
    queue.enqueueLessonUpload({ lesson, type: 'thumbnail', files: [png()] })
    await flush()
    expect(store.lastReadyLesson).toBeNull()
    expect(store.items[0].status).toBe('done')
  })

  it('registro que demora: conclui com aviso e não consulta a aula', async () => {
    registration.waitForUpload.mockResolvedValue({ ready: false, cancelled: false })
    queue.enqueueLessonUpload({ lesson, type: 'thumbnail', files: [png()] })
    await flush()

    expect(lessonService.show).not.toHaveBeenCalled()
    expect(store.items[0].status).toBe('done')
    expect(toast.warning).toHaveBeenCalledWith(expect.stringContaining('está demorando'))
  })

  it('item removido durante a espera: não conclui nem avisa', async () => {
    registration.waitForUpload.mockImplementation(async (_target, _previous, { isCancelled }) => {
      store.remove(store.items[0].id)
      expect(isCancelled()).toBe(true)
      return { ready: false, cancelled: true }
    })
    queue.enqueueLessonUpload({ lesson, type: 'thumbnail', files: [png()] })
    await flush()

    expect(toast.success).not.toHaveBeenCalled()
    expect(toast.warning).not.toHaveBeenCalled()
  })

  it('falha no envio vira erro e, ao tentar de novo, guarda o caminho de novo', async () => {
    azureBlobService.uploadToBlobWithProgress.mockRejectedValueOnce(new Error('403'))
    queue.enqueueLessonUpload({ lesson, type: 'thumbnail', files: [png()] })
    await flush()
    expect(store.items[0].status).toBe('error')

    queue.retry(store.items[0].id)
    await flush()
    expect(registration.snapshot).toHaveBeenCalledTimes(2)
    expect(store.items[0].status).toBe('done')
  })
})

// ── Troca de vídeo de uma aula que já tem vídeo ─────────────────────────────
describe('useUploadQueue — troca de vídeo', () => {
  it('só considera registrado quando o caminho do vídeo muda', async () => {
    const withVideo = { ...lesson, video_path: '/blobs/lessons/10/video_antigo.mp4' }
    lessonService.show
      .mockResolvedValueOnce({ data: { id: 10, video_path: '/blobs/lessons/10/video_antigo.mp4' } })
      .mockResolvedValueOnce({ data: { id: 10, video_path: '/blobs/lessons/10/video_novo.mp4' } })

    queue.enqueueLessonUpload({ lesson: withVideo, type: 'video', files: [makeFile()] })
    await flush()

    await tick(3000)
    expect(store.items[0].status).toBe('processing') // ainda o vídeo antigo
    expect(store.lastReadyLesson).toBeNull()

    await tick(4000)
    expect(store.items[0].status).toBe('done')
    expect(store.lastReadyLesson.video_path).toBe('/blobs/lessons/10/video_novo.mp4')
  })
})
