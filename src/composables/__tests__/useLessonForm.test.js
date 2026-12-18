import { describe, it, expect, vi, beforeEach } from 'vitest'
import { ref } from 'vue'
import { useLessonForm, ALLOWED_THUMBNAIL_MIMES, ALLOWED_VIDEO_MIMES, MAX_THUMBNAIL_MB, MAX_VIDEO_MB } from '../useLessonForm'

vi.mock('@/services/lesson.service', () => ({
  default: { create: vi.fn(), update: vi.fn() },
}))

vi.mock('@/services/azureBlob.service', () => ({
  default: {
    requestSasToken: vi.fn(),
    requestVideoSasToken: vi.fn(),
    uploadToBlob: vi.fn(),
    uploadToBlobInBlocks: vi.fn(),
  },
}))

import lessonService from '@/services/lesson.service'
import azureBlobService from '@/services/azureBlob.service'

function make(lesson = null, nodeId = 10) {
  return useLessonForm(ref(lesson), ref(nodeId))
}

beforeEach(() => vi.clearAllMocks())

// ─── Constantes exportadas ────────────────────────────────────────────────────

describe('constantes exportadas', () => {
  it('ALLOWED_THUMBNAIL_MIMES inclui jpeg, png e svg', () => {
    expect(ALLOWED_THUMBNAIL_MIMES).toContain('image/jpeg')
    expect(ALLOWED_THUMBNAIL_MIMES).toContain('image/png')
    expect(ALLOWED_THUMBNAIL_MIMES).toContain('image/svg+xml')
  })

  it('ALLOWED_VIDEO_MIMES inclui apenas mp4', () => {
    expect(ALLOWED_VIDEO_MIMES).toEqual(['video/mp4'])
  })

  it('MAX_THUMBNAIL_MB e MAX_VIDEO_MB são positivos', () => {
    expect(MAX_THUMBNAIL_MB).toBeGreaterThan(0)
    expect(MAX_VIDEO_MB).toBeGreaterThan(0)
  })
})

// ─── Estado inicial ────────────────────────────────────────────────────────────

describe('useLessonForm — estado inicial', () => {
  it('inicia em modo criar com formulário vazio', () => {
    const { form, isEditing } = make()
    expect(form.value.name).toBe('')
    expect(isEditing.value).toBe(false)
  })

  it('popula formulário e ativa isEditing quando lesson prop tem valor', () => {
    const { form, isEditing } = make({ id: 1, name: 'Aula A', node_id: 5 })
    expect(form.value.name).toBe('Aula A')
    expect(isEditing.value).toBe(true)
  })

  it('thumbnailFile e videoFile iniciam null', () => {
    const { thumbnailFile, videoFile } = make()
    expect(thumbnailFile.value).toBeNull()
    expect(videoFile.value).toBeNull()
  })
})

// ─── validateForm ─────────────────────────────────────────────────────────────

describe('validateForm', () => {
  it('retorna true quando nome está preenchido e sem arquivos', () => {
    const { form, validateForm } = make()
    form.value.name = 'Aula X'
    expect(validateForm()).toBe(true)
  })

  it('erro quando nome vazio', () => {
    const { errors, validateForm } = make()
    validateForm()
    expect(errors.value.name).toBeTruthy()
  })

  it('erro quando thumbnail com mime inválido', () => {
    const { form, thumbnailFile, errors, validateForm } = make()
    form.value.name = 'Aula'
    thumbnailFile.value = new File(['x'], 'f.pdf', { type: 'application/pdf' })
    validateForm()
    expect(errors.value.thumbnail).toBeTruthy()
  })

  it('erro quando vídeo com mime inválido', () => {
    const { form, videoFile, errors, validateForm } = make()
    form.value.name = 'Aula'
    videoFile.value = new File(['x'], 'f.avi', { type: 'video/avi' })
    validateForm()
    expect(errors.value.video).toBeTruthy()
  })

  it('sem erros com thumbnail jpeg e vídeo mp4 válidos', () => {
    const { form, thumbnailFile, videoFile, validateForm } = make()
    form.value.name = 'Aula'
    thumbnailFile.value = new File(['x'], 'thumb.jpg', { type: 'image/jpeg' })
    videoFile.value = new File(['x'], 'video.mp4', { type: 'video/mp4' })
    expect(validateForm()).toBe(true)
  })
})

// ─── save — modo criar ────────────────────────────────────────────────────────

describe('save — modo criar', () => {
  it('retorna null quando validação falha', async () => {
    const { save } = make()
    const result = await save(null)
    expect(result).toBeNull()
    expect(lessonService.create).not.toHaveBeenCalled()
  })

  it('chama lessonService.create com name, node_id e order', async () => {
    lessonService.create.mockResolvedValue({ data: { id: 7 } })
    const { form, save } = make(null, 10)
    form.value.name = 'Nova Aula'
    const savedId = await save(null)
    expect(lessonService.create).toHaveBeenCalledWith({ name: 'Nova Aula', node_id: 10, order: 0 })
    expect(savedId).toBe(7)
  })

  it('faz upload de thumbnail via requestSasToken quando arquivo selecionado', async () => {
    lessonService.create.mockResolvedValue({ data: { id: 3 } })
    azureBlobService.requestSasToken.mockResolvedValue({ data: { responseUrl: 'https://blob.url/upload' } })
    azureBlobService.uploadToBlob.mockResolvedValue()
    const { form, thumbnailFile, save } = make(null, 10)
    form.value.name = 'Aula'
    thumbnailFile.value = new File(['x'], 'thumb.jpg', { type: 'image/jpeg' })
    await save(null)
    expect(azureBlobService.requestSasToken).toHaveBeenCalledWith(
      expect.objectContaining({ origin: 'lessons', input_alias: 'thumbnail', origin_id: 3 }),
    )
    expect(azureBlobService.uploadToBlob).toHaveBeenCalledWith('https://blob.url/upload', thumbnailFile.value)
  })

  it('faz upload de vídeo via requestVideoSasToken quando arquivo selecionado', async () => {
    lessonService.create.mockResolvedValue({ data: { id: 4 } })
    // requestVideoSasToken já desembrulha 2 níveis (response.data.data) — o
    // mock reflete o retorno plano de verdade, sem wrapper `data` extra.
    azureBlobService.requestVideoSasToken.mockResolvedValue({ responseUrl: 'https://blob.url/video' })
    azureBlobService.uploadToBlobInBlocks.mockResolvedValue()
    const { form, videoFile, save } = make(null, 10)
    form.value.name = 'Aula'
    videoFile.value = new File(['x'], 'video.mp4', { type: 'video/mp4' })
    await save(null)
    expect(azureBlobService.requestVideoSasToken).toHaveBeenCalledWith(
      expect.objectContaining({ origin: 'lessons', input_alias: 'video', origin_id: 4 }),
    )
    expect(azureBlobService.uploadToBlobInBlocks).toHaveBeenCalledWith('https://blob.url/video', videoFile.value)
  })

  it('não chama uploadToBlob quando não há arquivos', async () => {
    lessonService.create.mockResolvedValue({ data: { id: 1 } })
    const { form, save } = make(null, 10)
    form.value.name = 'Aula'
    await save(null)
    expect(azureBlobService.uploadToBlob).not.toHaveBeenCalled()
    expect(azureBlobService.uploadToBlobInBlocks).not.toHaveBeenCalled()
  })

  it('define successMessage em caso de sucesso', async () => {
    lessonService.create.mockResolvedValue({ data: { id: 1 } })
    const { form, save, successMessage } = make(null, 10)
    form.value.name = 'Aula'
    await save(null)
    expect(successMessage.value).toBeTruthy()
  })

  it('retorna null e define errorMessage em caso de erro', async () => {
    lessonService.create.mockRejectedValue(new Error('fail'))
    const { form, save, errorMessage } = make(null, 10)
    form.value.name = 'Aula'
    const result = await save(null)
    expect(result).toBeNull()
    expect(errorMessage.value).toBeTruthy()
  })

  it('sempre restaura loading=false', async () => {
    lessonService.create.mockResolvedValue({ data: { id: 1 } })
    const { form, save, loading } = make(null, 10)
    form.value.name = 'Aula'
    await save(null)
    expect(loading.value).toBe(false)
  })
})

// ─── save — modo editar ───────────────────────────────────────────────────────

describe('save — modo editar', () => {
  it('chama lessonService.update com id e nome', async () => {
    lessonService.update.mockResolvedValue({})
    const { form, save } = make({ id: 5, name: 'Antiga', node_id: 2 })
    form.value.name = 'Nova'
    const savedId = await save(5)
    expect(lessonService.update).toHaveBeenCalledWith(5, { name: 'Nova' })
    expect(savedId).toBe(5)
  })

  it('não envia node_id nem order na atualização', async () => {
    lessonService.update.mockResolvedValue({})
    const { form, save } = make({ id: 5, name: 'X', node_id: 2 })
    form.value.name = 'Y'
    await save(5)
    const [, body] = lessonService.update.mock.calls[0]
    expect(body).not.toHaveProperty('node_id')
    expect(body).not.toHaveProperty('order')
  })
})

// ─── reset ────────────────────────────────────────────────────────────────────

describe('reset', () => {
  it('limpa form, arquivos e estado', () => {
    const { form, thumbnailFile, videoFile, reset, isEditing } = make({ id: 1, name: 'X', node_id: 1 })
    thumbnailFile.value = new File(['x'], 'f.jpg', { type: 'image/jpeg' })
    videoFile.value = new File(['x'], 'v.mp4', { type: 'video/mp4' })
    reset()
    expect(form.value.name).toBe('')
    expect(thumbnailFile.value).toBeNull()
    expect(videoFile.value).toBeNull()
    expect(isEditing.value).toBe(false)
  })
})
