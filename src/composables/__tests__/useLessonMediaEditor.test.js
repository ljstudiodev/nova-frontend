import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { ref, effectScope, nextTick } from 'vue'

const queue = { enqueueLessonUpload: vi.fn() }
vi.mock('@/composables/useUploadQueue', () => ({ useUploadQueue: () => queue }))
vi.mock('@/services/lesson.service', () => ({ default: { update: vi.fn() } }))
import lessonService from '@/services/lesson.service'

import {
  useLessonMediaEditor,
  THUMBNAIL_MAX_MB,
  VIDEO_MAX_MB,
} from '@/composables/useLessonMediaEditor'

const lesson = { id: 10, name: 'Aula 1', video_path: '/blobs/x/video.mp4' }
// Só o size importa nas validações: simulá-lo evita alocar buffers de centenas de MB (o limite de vídeo é 1,5 GB).
const file = (name, type, size = 1024) => {
  const f = new File(['x'], name, { type })
  Object.defineProperty(f, 'size', { value: size })
  return f
}
const png = (size) => file('capa.png', 'image/png', size)
const mp4 = (size) => file('aula.mp4', 'video/mp4', size)

let scope
const make = (lessonValue = lesson) => {
  scope = effectScope()
  return scope.run(() => useLessonMediaEditor(ref(lessonValue)))
}

beforeEach(() => {
  vi.clearAllMocks()
  URL.createObjectURL = vi.fn(() => 'blob:preview-1')
  URL.revokeObjectURL = vi.fn()
})
afterEach(() => scope?.stop())

describe('useLessonMediaEditor — estado inicial', () => {
  it('sem arquivos, sem erros e sem poder salvar', () => {
    const { thumbnailFile, videoFile, errors, canSave, thumbnailPreviewUrl } = make()
    expect(thumbnailFile.value).toBeNull()
    expect(videoFile.value).toBeNull()
    expect(errors.value).toEqual({ thumbnail: '', video: '' })
    expect(canSave.value).toBe(false)
    expect(thumbnailPreviewUrl.value).toBe('')
  })
})

describe('useLessonMediaEditor — thumbnail', () => {
  it('aceita JPEG, PNG e SVG até 2 MB', () => {
    const editor = make()
    for (const type of ['image/jpeg', 'image/png', 'image/svg+xml']) {
      editor.selectThumbnail(file('c', type, 100))
      expect(editor.thumbnailFile.value.type).toBe(type)
      expect(editor.errors.value.thumbnail).toBe('')
    }
  })

  it('recusa formato não permitido', () => {
    const editor = make()
    editor.selectThumbnail(file('c.gif', 'image/gif'))
    expect(editor.thumbnailFile.value).toBeNull()
    expect(editor.errors.value.thumbnail).toContain('Formato não permitido')
  })

  it('recusa arquivo acima do limite', () => {
    const editor = make()
    editor.selectThumbnail(png(THUMBNAIL_MAX_MB * 1024 * 1024 + 1))
    expect(editor.thumbnailFile.value).toBeNull()
    expect(editor.errors.value.thumbnail).toContain(`${THUMBNAIL_MAX_MB} MB`)
  })

  it('arquivo inválido não substitui o já escolhido', () => {
    const editor = make()
    const first = png(100)
    editor.selectThumbnail(first)
    editor.selectThumbnail(file('c.gif', 'image/gif'))
    expect(editor.thumbnailFile.value).toBe(first)
  })

  it('ignora seleção vazia', () => {
    const editor = make()
    editor.selectThumbnail(undefined)
    expect(editor.thumbnailFile.value).toBeNull()
    expect(editor.errors.value.thumbnail).toBe('')
  })

  it('gera a prévia local e a libera ao trocar de arquivo, remover e fechar', async () => {
    const editor = make()
    editor.selectThumbnail(png(100))
    await nextTick()
    expect(editor.thumbnailPreviewUrl.value).toBe('blob:preview-1')

    URL.createObjectURL.mockReturnValue('blob:preview-2')
    editor.selectThumbnail(png(200))
    await nextTick()
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:preview-1')
    expect(editor.thumbnailPreviewUrl.value).toBe('blob:preview-2')

    editor.removeThumbnail()
    await nextTick()
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:preview-2')
    expect(editor.thumbnailPreviewUrl.value).toBe('')

    editor.selectThumbnail(png(100))
    await nextTick()
    scope.stop()
    expect(URL.revokeObjectURL).toHaveBeenCalledTimes(3)
  })

  it('sem suporte a URL.createObjectURL, segue sem prévia', async () => {
    URL.createObjectURL = undefined
    const editor = make()
    editor.selectThumbnail(png(100))
    await nextTick()
    expect(editor.thumbnailPreviewUrl.value).toBe('')
    expect(editor.thumbnailFile.value).not.toBeNull()
  })

  it('removeThumbnail limpa arquivo e erro', () => {
    const editor = make()
    editor.selectThumbnail(file('c.gif', 'image/gif'))
    editor.selectThumbnail(png(100))
    editor.removeThumbnail()
    expect(editor.thumbnailFile.value).toBeNull()
    expect(editor.errors.value.thumbnail).toBe('')
  })
})

describe('useLessonMediaEditor — vídeo', () => {
  it('aceita MP4 até o limite', () => {
    const editor = make()
    const video = mp4(VIDEO_MAX_MB * 1024 * 1024)
    editor.selectVideo(video)
    expect(editor.videoFile.value).toBe(video)
  })

  it('recusa outro formato', () => {
    const editor = make()
    editor.selectVideo(file('a.mov', 'video/quicktime'))
    expect(editor.videoFile.value).toBeNull()
    expect(editor.errors.value.video).toContain('Use MP4')
  })

  it('recusa acima do limite', () => {
    const editor = make()
    editor.selectVideo(mp4(VIDEO_MAX_MB * 1024 * 1024 + 1))
    expect(editor.videoFile.value).toBeNull()
    expect(editor.errors.value.video).toContain(`${VIDEO_MAX_MB} MB`)
  })

  it('ignora seleção vazia e removeVideo limpa arquivo e erro', () => {
    const editor = make()
    editor.selectVideo(null)
    expect(editor.videoFile.value).toBeNull()

    editor.selectVideo(file('a.mov', 'video/quicktime'))
    editor.selectVideo(mp4(100))
    editor.removeVideo()
    expect(editor.videoFile.value).toBeNull()
    expect(editor.errors.value.video).toBe('')
  })
})

describe('useLessonMediaEditor — save', () => {
  it('sem arquivos, não enfileira nada', () => {
    const editor = make()
    expect(editor.save()).toBe(false)
    expect(queue.enqueueLessonUpload).not.toHaveBeenCalled()
  })

  it('só thumbnail: enfileira a thumbnail', () => {
    const editor = make()
    const thumb = png(100)
    editor.selectThumbnail(thumb)

    expect(editor.canSave.value).toBe(true)
    expect(editor.save()).toBe(true)
    expect(queue.enqueueLessonUpload).toHaveBeenCalledTimes(1)
    expect(queue.enqueueLessonUpload).toHaveBeenCalledWith({ lesson, type: 'thumbnail', files: [thumb] })
  })

  it('só vídeo: enfileira o vídeo com o caminho atual da aula (para detectar a troca)', () => {
    const editor = make()
    const video = mp4(100)
    editor.selectVideo(video)
    editor.save()
    expect(queue.enqueueLessonUpload).toHaveBeenCalledWith({ lesson, type: 'video', files: [video] })
  })

  it('os dois: o vídeo vai primeiro', () => {
    const editor = make()
    editor.selectThumbnail(png(100))
    editor.selectVideo(mp4(100))
    editor.save()
    expect(queue.enqueueLessonUpload.mock.calls.map(([arg]) => arg.type)).toEqual(['video', 'thumbnail'])
  })

  it('sem aula, não enfileira', () => {
    const editor = make(null)
    editor.selectThumbnail(png(100))
    expect(editor.save()).toBe(false)
    expect(queue.enqueueLessonUpload).not.toHaveBeenCalled()
  })
})

describe('useLessonMediaEditor — reset', () => {
  it('limpa arquivos e erros', () => {
    const editor = make()
    editor.selectThumbnail(png(100))
    editor.selectVideo(file('a.mov', 'video/quicktime'))
    editor.reset()
    expect(editor.thumbnailFile.value).toBeNull()
    expect(editor.videoFile.value).toBeNull()
    expect(editor.errors.value).toEqual({ thumbnail: '', video: '' })
  })
})

// — remover a thumbnail/vídeo que a aula já tem
describe('useLessonMediaEditor — remoção da mídia salva', () => {
  it('marcar a remoção habilita salvar, sem enfileirar upload', () => {
    const editor = make()
    expect(editor.canSave.value).toBe(false)
    editor.removeSavedVideo()
    expect(editor.hasRemovals.value).toBe(true)
    expect(editor.canSave.value).toBe(true)
    expect(editor.isRemoved('video')).toBe(true)
    expect(editor.save()).toBe(false)
    expect(queue.enqueueLessonUpload).not.toHaveBeenCalled()
  })

  it('applyRemovals envia remove_video e devolve a aula atualizada', async () => {
    lessonService.update.mockResolvedValue({ data: { id: 10, video_path: null } })
    const editor = make()
    editor.removeSavedVideo()
    const updated = await editor.applyRemovals()
    expect(lessonService.update).toHaveBeenCalledWith(10, { remove_video: true })
    expect(updated).toEqual({ id: 10, video_path: null })
    expect(editor.hasRemovals.value).toBe(false)
  })

  it('thumbnail e vídeo juntos: as duas flags', async () => {
    lessonService.update.mockResolvedValue({ data: { id: 10 } })
    const editor = make()
    editor.removeSavedThumbnail()
    editor.removeSavedVideo()
    await editor.applyRemovals()
    expect(lessonService.update).toHaveBeenCalledWith(10, { remove_thumbnail: true, remove_video: true })
  })

  it('arquivo novo no mesmo campo substitui: sem flag', async () => {
    lessonService.update.mockResolvedValue({ data: {} })
    const editor = make()
    editor.removeSavedThumbnail()
    editor.removeSavedVideo()
    editor.selectVideo(mp4(100))
    await editor.applyRemovals()
    expect(lessonService.update).toHaveBeenCalledWith(10, { remove_thumbnail: true })
  })

  it('escolher arquivo depois de marcar cancela a remoção daquele campo', () => {
    const editor = make()
    editor.removeSavedThumbnail()
    editor.selectThumbnail(png(100))
    expect(editor.isRemoved('thumbnail')).toBe(false)
  })

  it('desfazer a remoção', () => {
    const editor = make()
    editor.removeSavedVideo()
    editor.undoSavedRemoval('video')
    expect(editor.hasRemovals.value).toBe(false)
  })

  it('sem remoções, applyRemovals não chama o backend', async () => {
    const editor = make()
    expect(await editor.applyRemovals()).toBeNull()
    expect(lessonService.update).not.toHaveBeenCalled()
  })

  it('sem aula, applyRemovals não faz nada', async () => {
    const editor = make(null)
    editor.removeSavedVideo()
    expect(await editor.applyRemovals()).toBeNull()
  })

  it('falha: guarda a mensagem do backend, relança e mantém a remoção marcada', async () => {
    lessonService.update.mockRejectedValue({ response: { data: { message: 'Não foi possível' } } })
    const editor = make()
    editor.removeSavedVideo()
    await expect(editor.applyRemovals()).rejects.toBeTruthy()
    expect(editor.errorMessage.value).toBe('Não foi possível')
    expect(editor.hasRemovals.value).toBe(true)
    expect(editor.isApplying.value).toBe(false)
  })

  it('falha sem mensagem do backend: texto padrão', async () => {
    lessonService.update.mockRejectedValue(new Error('net'))
    const editor = make()
    editor.removeSavedThumbnail()
    await expect(editor.applyRemovals()).rejects.toThrow('net')
    expect(editor.errorMessage.value).toMatch(/remover/i)
  })

  it('devolve o próprio response quando não há envelope data', async () => {
    lessonService.update.mockResolvedValue({ id: 10 })
    const editor = make()
    editor.removeSavedVideo()
    expect((await editor.applyRemovals())).toEqual({ id: 10 })
  })

  it('reset limpa remoções e erro', async () => {
    const editor = make()
    editor.removeSavedVideo()
    editor.reset()
    expect(editor.hasRemovals.value).toBe(false)
    expect(editor.errorMessage.value).toBe('')
  })
})

// — orientação de proporção/resolução da thumbnail da aula (nunca bloqueia)
describe('useLessonMediaEditor — aviso da thumbnail', () => {
  const RealImage = globalThis.Image
  const fakeImage = (width, height) => {
    globalThis.Image = class {
      set src(_v) {
        this.naturalWidth = width
        this.naturalHeight = height
        queueMicrotask(() => this.onload())
      }
    }
  }
  afterEach(() => {
    globalThis.Image = RealImage
  })

  it('16:9 em boa resolução: sem aviso', async () => {
    fakeImage(1280, 720)
    const editor = make()
    editor.selectThumbnail(png(100))
    await flushPromises()
    expect(editor.thumbnailWarning.value).toBe('')
  })

  it('quadrada: avisa a proporção e mantém o arquivo', async () => {
    fakeImage(800, 800)
    const editor = make()
    editor.selectThumbnail(png(100))
    await flushPromises()
    expect(editor.thumbnailWarning.value).toBe('ratio')
    expect(editor.thumbnailFile.value).not.toBeNull()
  })

  it('16:9 pequena: avisa a resolução', async () => {
    fakeImage(320, 180)
    const editor = make()
    editor.selectThumbnail(png(100))
    await flushPromises()
    expect(editor.thumbnailWarning.value).toBe('small')
  })

  it('SVG não é medido', async () => {
    fakeImage(10, 10)
    const editor = make()
    editor.selectThumbnail(file('capa.svg', 'image/svg+xml', 100))
    await flushPromises()
    expect(editor.thumbnailWarning.value).toBe('')
  })

  it('remover a thumbnail apaga o aviso e ignora a medição que chega depois', async () => {
    fakeImage(800, 800)
    const editor = make()
    editor.selectThumbnail(png(100))
    editor.removeThumbnail()
    await flushPromises()
    expect(editor.thumbnailWarning.value).toBe('')
  })

  it('reset apaga o aviso', async () => {
    fakeImage(800, 800)
    const editor = make()
    editor.selectThumbnail(png(100))
    await flushPromises()
    editor.reset()
    expect(editor.thumbnailWarning.value).toBe('')
  })
})
