import { describe, it, expect, vi, beforeEach } from 'vitest'
import { ref, effectScope } from 'vue'

vi.mock('@/services/azureBlob.service', () => ({
  default: {
    requestAttachmentSasTokens: vi.fn(),
    requestDeleteSasToken: vi.fn(),
    uploadToBlob: vi.fn(),
    deleteBlob: vi.fn(),
  },
}))

vi.mock('@/services/lesson.service', () => ({ default: { show: vi.fn() } }))
vi.mock('@/lib/blobRegistration', async (importOriginal) => ({
  ...(await importOriginal()),
  waitForRegistration: vi.fn(),
}))

import azureBlobService from '@/services/azureBlob.service'
import lessonService from '@/services/lesson.service'
import { waitForRegistration } from '@/lib/blobRegistration'
import { useLessonAttachments } from '@/composables/useLessonAttachments'

const makeSasResponse = (blobPath = 'lessons/9/lesson_attachments/attachments_2024.pdf') => ({
  data: [{ responseUrl: 'https://sas.url/upload', blobPath, expiresAt: '2024-01-01T13:00:00Z' }],
})

const makeAttachment = (overrides = {}) => ({
  id: 1,
  lesson_id: 9,
  name: 'manual.pdf',
  file_path: 'lessons/9/lesson_attachments/attachments_2024.pdf',
  created_at: '01/01/2024 12:00:00',
  updated_at: '01/01/2024 12:00:00',
  ...overrides,
})

function make(lessonId = 9) {
  const lessonIdRef = ref(lessonId)
  return { lessonIdRef, ...useLessonAttachments(lessonIdRef) }
}

beforeEach(() => {
  vi.clearAllMocks()
  waitForRegistration.mockResolvedValue({ ready: false, value: null, cancelled: false })
})

// ── setAttachments ────────────────────────────────────────────────────────────
describe('useLessonAttachments — setAttachments', () => {
  it('popula a lista com os anexos fornecidos', () => {
    const { setAttachments, attachments } = make()
    setAttachments([makeAttachment()])
    expect(attachments.value).toHaveLength(1)
    expect(attachments.value[0].name).toBe('manual.pdf')
  })

  it('aceita lista vazia ou nula sem lançar erro', () => {
    const { setAttachments, attachments } = make()
    setAttachments(null)
    expect(attachments.value).toEqual([])
    setAttachments([])
    expect(attachments.value).toEqual([])
  })
})

// ── uploadAttachments — validação ─────────────────────────────────────────────
describe('useLessonAttachments — uploadAttachments: validação', () => {
  it('recusa extensão inválida sem chamar o service', async () => {
    const { uploadAttachments, uploadErrors } = make()
    const file = new File(['x'], 'foto.jpg', { type: 'image/jpeg' })
    const result = await uploadAttachments([file])

    expect(result.success).toBe(false)
    expect(uploadErrors.value[0]).toContain('tipo não permitido')
    expect(azureBlobService.requestAttachmentSasTokens).not.toHaveBeenCalled()
  })

  it('recusa arquivo maior que 2 MB sem chamar o service', async () => {
    const { uploadAttachments, uploadErrors } = make()
    const big = new File([new ArrayBuffer(3 * 1024 * 1024)], 'grande.pdf', { type: 'application/pdf' })
    const result = await uploadAttachments([big])

    expect(result.success).toBe(false)
    expect(uploadErrors.value[0]).toContain('excede o limite')
    expect(azureBlobService.requestAttachmentSasTokens).not.toHaveBeenCalled()
  })

  it('acumula erros de múltiplos arquivos inválidos', async () => {
    const { uploadAttachments, uploadErrors } = make()
    const files = [
      new File(['x'], 'foto.jpg', { type: 'image/jpeg' }),
      new File(['x'], 'doc.exe', { type: 'application/octet-stream' }),
    ]
    await uploadAttachments(files)
    expect(uploadErrors.value).toHaveLength(2)
  })
})

// ── uploadAttachments — sucesso ───────────────────────────────────────────────
describe('useLessonAttachments — uploadAttachments: sucesso', () => {
  it('solicita SAS, faz upload e adiciona otimisticamente à lista', async () => {
    azureBlobService.requestAttachmentSasTokens.mockResolvedValue(makeSasResponse())
    azureBlobService.uploadToBlob.mockResolvedValue()

    const { uploadAttachments, attachments } = make(9)
    const file = new File(['pdf content'], 'manual.pdf', { type: 'application/pdf' })
    const result = await uploadAttachments([file])

    expect(result.success).toBe(true)
    expect(azureBlobService.requestAttachmentSasTokens).toHaveBeenCalledWith(
      expect.objectContaining({
        mime: 'application/pdf',
        extension: 'pdf',
        origin_id: 9,
        quantity: 1,
      })
    )
    expect(azureBlobService.uploadToBlob).toHaveBeenCalledWith('https://sas.url/upload', file)
    expect(attachments.value).toHaveLength(1)
    expect(attachments.value[0]._pending).toBe(true)
    expect(attachments.value[0].name).toBe('manual.pdf')
  })

  it('aceita ZIP além de PDF', async () => {
    azureBlobService.requestAttachmentSasTokens.mockResolvedValue(makeSasResponse('lessons/9/lesson_attachments/attachments_2024.zip'))
    azureBlobService.uploadToBlob.mockResolvedValue()

    const { uploadAttachments, attachments } = make(9)
    const file = new File(['zip content'], 'pacote.zip', { type: 'application/zip' })
    const result = await uploadAttachments([file])

    expect(result.success).toBe(true)
    expect(azureBlobService.requestAttachmentSasTokens).toHaveBeenCalledWith(
      expect.objectContaining({ mime: 'application/zip', extension: 'zip' })
    )
    expect(attachments.value).toHaveLength(1)
  })

  it('isUploading fica true durante o upload e false ao terminar', async () => {
    let resolveUpload
    azureBlobService.requestAttachmentSasTokens.mockResolvedValue(makeSasResponse())
    azureBlobService.uploadToBlob.mockReturnValue(new Promise(res => { resolveUpload = res }))

    const { uploadAttachments, isUploading } = make()
    const file = new File(['x'], 'a.pdf', { type: 'application/pdf' })
    const promise = uploadAttachments([file])
    expect(isUploading.value).toBe(true)
    resolveUpload()
    await promise
    expect(isUploading.value).toBe(false)
  })
})

// ── uploadAttachments — erro ──────────────────────────────────────────────────
describe('useLessonAttachments — uploadAttachments: erro', () => {
  it('define uploadErrors e lança quando requestSasToken falha', async () => {
    azureBlobService.requestAttachmentSasTokens.mockRejectedValue(new Error('SAS error'))

    const { uploadAttachments, uploadErrors } = make()
    const file = new File(['x'], 'a.pdf', { type: 'application/pdf' })
    await expect(uploadAttachments([file])).rejects.toThrow('SAS error')
    expect(uploadErrors.value[0]).toBe('SAS error')
  })

  it('define uploadErrors e lança quando uploadToBlob falha', async () => {
    azureBlobService.requestAttachmentSasTokens.mockResolvedValue(makeSasResponse())
    azureBlobService.uploadToBlob.mockRejectedValue(new Error('Azure upload failed: 403'))

    const { uploadAttachments, uploadErrors } = make()
    const file = new File(['x'], 'a.pdf', { type: 'application/pdf' })
    await expect(uploadAttachments([file])).rejects.toThrow()
    expect(uploadErrors.value).toHaveLength(1)
  })

  it('isUploading fica false mesmo após erro', async () => {
    azureBlobService.requestAttachmentSasTokens.mockRejectedValue(new Error('fail'))

    const { uploadAttachments, isUploading } = make()
    const file = new File(['x'], 'a.pdf', { type: 'application/pdf' })
    try { await uploadAttachments([file]) } catch { /* esperado */ }
    expect(isUploading.value).toBe(false)
  })
})

// ── deleteAttachment ──────────────────────────────────────────────────────────
describe('useLessonAttachments — deleteAttachment', () => {
  const makeDeleteSasResponse = (responseUrl = 'https://sas.url/delete') => ({
    data: { responseUrl, blobPath: 'lessons/9/lesson_attachments/attachments_2024.pdf', expiresAt: '2024-01-01T13:00:00Z' },
  })

  it('pede o SAS de delete antes de chamar deleteBlob, e remove o item da lista', async () => {
    azureBlobService.requestDeleteSasToken.mockResolvedValue(makeDeleteSasResponse())
    azureBlobService.deleteBlob.mockResolvedValue()

    const { setAttachments, deleteAttachment, attachments } = make()
    const attachment = makeAttachment()
    setAttachments([attachment])

    await deleteAttachment(attachment)

    expect(azureBlobService.requestDeleteSasToken).toHaveBeenCalledWith({
      origin: 'lesson_attachments',
      origin_id: attachment.id,
      input_alias: 'attachments',
    })
    // deleteBlob usa a responseUrl assinada retornada pelo backend, não o file_path cru
    expect(azureBlobService.deleteBlob).toHaveBeenCalledWith('https://sas.url/delete')
    expect(attachments.value).toHaveLength(0)
  })

  it('propaga o erro e não remove da lista quando requestDeleteSasToken falha', async () => {
    azureBlobService.requestDeleteSasToken.mockRejectedValue(new Error('Forbidden'))

    const { setAttachments, deleteAttachment, attachments } = make()
    const attachment = makeAttachment()
    setAttachments([attachment])

    await expect(deleteAttachment(attachment)).rejects.toThrow('Forbidden')
    expect(azureBlobService.deleteBlob).not.toHaveBeenCalled()
    expect(attachments.value).toHaveLength(1)
  })

  it('propaga o erro quando deleteBlob falha', async () => {
    azureBlobService.requestDeleteSasToken.mockResolvedValue(makeDeleteSasResponse())
    azureBlobService.deleteBlob.mockRejectedValue(new Error('Azure blob delete failed: 403'))

    const { setAttachments, deleteAttachment, attachments } = make()
    const attachment = makeAttachment()
    setAttachments([attachment])

    await expect(deleteAttachment(attachment)).rejects.toThrow('Azure blob delete failed: 403')
    // item permanece na lista quando o delete falha
    expect(attachments.value).toHaveLength(1)
  })
})

// ── getDisplayName ────────────────────────────────────────────────────────────
describe('useLessonAttachments — getDisplayName', () => {
  it('retorna o campo name quando disponível', () => {
    const { getDisplayName } = make()
    expect(getDisplayName({ name: 'manual.pdf', file_path: 'lessons/9/x.pdf' })).toBe('manual.pdf')
  })

  it('extrai o nome do file_path quando name está ausente', () => {
    const { getDisplayName } = make()
    expect(getDisplayName({ name: null, file_path: 'lessons/9/lesson_attachments/attachments_2024.pdf' })).toBe('attachments_2024.pdf')
  })

  it('retorna "arquivo" quando tudo está ausente', () => {
    const { getDisplayName } = make()
    expect(getDisplayName({ name: null, file_path: null })).toBe('arquivo')
  })
})

// ── conferência do webhook (item otimista → registro real) ───────────────────
describe('useLessonAttachments — troca o item otimista pelo registro real', () => {
  const BLOB = 'lessons/9/lesson_attachments/attachments_2024.pdf'
  const REAL = { id: 55, lesson_id: 9, name: 'attachments_2024.pdf', file_path: `/blobs/container/${BLOB}` }
  const pdf = () => new File(['x'], 'manual.pdf', { type: 'application/pdf' })

  const upload = async (composable) => {
    azureBlobService.requestAttachmentSasTokens.mockResolvedValue(makeSasResponse(BLOB))
    azureBlobService.uploadToBlob.mockResolvedValue()
    await composable.uploadAttachments([pdf()])
  }

  it('quando o webhook registra, o item ganha id e deixa de estar pendente', async () => {
    waitForRegistration.mockResolvedValue({ ready: true, value: { id: 9, attachments: [REAL] }, cancelled: false })
    const composable = make(9)
    await upload(composable)
    await vi.waitFor(() => expect(composable.attachments.value[0].id).toBe(55))

    expect(composable.attachments.value).toHaveLength(1)
    expect(composable.attachments.value[0]._pending).toBeUndefined()
  })

  it('sem registro a tempo, o item segue pendente', async () => {
    const composable = make(9)
    await upload(composable)
    await vi.waitFor(() => expect(waitForRegistration).toHaveBeenCalled())
    await Promise.resolve()

    expect(composable.attachments.value[0]._pending).toBe(true)
    expect(composable.attachments.value[0].id).toBeNull()
  })

  it('só troca o item que corresponde ao arquivo enviado', async () => {
    waitForRegistration.mockResolvedValue({ ready: true, value: { id: 9, attachments: [REAL] }, cancelled: false })
    const composable = make(9)
    composable.setAttachments([makeAttachment({ id: 1, file_path: 'lessons/9/lesson_attachments/outro.pdf' })])
    await upload(composable)
    await vi.waitFor(() => expect(composable.attachments.value[1].id).toBe(55))

    expect(composable.attachments.value[0].id).toBe(1)
  })

  it('consulta a aula certa e só considera pronto quando o anexo enviado aparece', async () => {
    const composable = make(9)
    await upload(composable)
    await vi.waitFor(() => expect(waitForRegistration).toHaveBeenCalled())
    const { fetch, isReady } = waitForRegistration.mock.calls[0][0]

    lessonService.show.mockResolvedValue({ data: { id: 9, attachments: [REAL] } })
    expect(await fetch()).toEqual({ id: 9, attachments: [REAL] })
    expect(lessonService.show).toHaveBeenCalledWith(9)

    expect(isReady({ attachments: [REAL] })).toBe(true)
    expect(isReady({ attachments: [{ file_path: '/blobs/container/outro.pdf' }] })).toBe(false)
    expect(isReady({ attachments: [] })).toBe(false)
    expect(isReady(null)).toBe(false)
  })

  it('para de esperar quando a tela é fechada', async () => {
    const scope = effectScope()
    const composable = scope.run(() => make(9))
    await upload(composable)
    await vi.waitFor(() => expect(waitForRegistration).toHaveBeenCalled())
    const { isCancelled } = waitForRegistration.mock.calls[0][0]

    expect(isCancelled()).toBe(false)
    scope.stop()
    expect(isCancelled()).toBe(true)
  })
})
