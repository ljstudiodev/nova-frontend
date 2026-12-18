import { effectScope, ref, nextTick } from 'vue'
import { useLessonThumbnailPicker } from '@/composables/useLessonThumbnailPicker'
import { createFrameExtractor, fetchImageFile } from '@/lib/videoFrames'

vi.mock('@/composables/useUploadQueue', () => ({
  useUploadQueue: vi.fn(() => ({ enqueueLessonUpload: mockEnqueue })),
}))
vi.mock('@/services/lesson.service', () => ({ default: { update: vi.fn() } }))
vi.mock('@/composables/useBlobReadUrl', () => ({
  useBlobReadUrl: vi.fn(() => ({ resolve: mockResolve })),
}))
vi.mock('@/lib/videoFrames', async (importOriginal) => ({
  ...(await importOriginal()),
  createFrameExtractor: vi.fn(),
  fetchImageFile: vi.fn(),
}))

const mockEnqueue = vi.fn()
const mockResolve = vi.fn()

const jpeg = (name = 'a.jpg', size = 1000) => {
  const file = new File(['x'], name, { type: 'image/jpeg' })
  Object.defineProperty(file, 'size', { value: size })
  return file
}

let scope
const make = ({ lesson = { id: 7, name: 'Aula', video_path: '/blobs/v.mp4' }, cover = '' } = {}) => {
  scope = effectScope()
  const lessonRef = ref(lesson)
  const coverRef = ref(cover)
  const picker = scope.run(() => useLessonThumbnailPicker(lessonRef, coverRef))
  return { picker, lessonRef, coverRef }
}

const makeExtractor = () => ({
  frames: vi.fn().mockResolvedValue([
    { time: 10, dataUrl: 'data:a' },
    { time: 30, dataUrl: 'data:b' },
  ]),
  captureFile: vi.fn().mockResolvedValue(jpeg('frame-da-aula.jpg')),
  dispose: vi.fn(),
})

beforeEach(() => {
  vi.clearAllMocks()
  mockResolve.mockResolvedValue('https://blob/video.mp4?sas')
  URL.createObjectURL = vi.fn(() => 'blob:preview')
  URL.revokeObjectURL = vi.fn()
})
afterEach(() => scope?.stop())

describe('useLessonThumbnailPicker — origem inicial', () => {
  it('com capa do curso, começa por ela', () => {
    expect(make({ cover: 'https://cdn/capa.png' }).picker.source.value).toBe('course')
  })

  it('sem capa mas com vídeo, começa pelos frames e já os gera', async () => {
    const extractor = makeExtractor()
    createFrameExtractor.mockResolvedValue(extractor)
    const { picker } = make()
    expect(picker.source.value).toBe('frames')
    await vi.waitFor(() => expect(picker.frames.value).toHaveLength(2))
  })

  it('sem capa nem vídeo, começa pelo upload', () => {
    expect(make({ lesson: { id: 1 } }).picker.source.value).toBe('upload')
  })

  it('expõe se há capa e se há vídeo', () => {
    const { picker } = make({ cover: 'x' })
    expect(picker.hasCourseCover.value).toBe(true)
    expect(picker.hasVideo.value).toBe(true)
  })

  it('não permite salvar antes de escolher', () => {
    expect(make().picker.canSave.value).toBe(false)
  })
})

describe('useLessonThumbnailPicker — capa do curso', () => {
  it('copia a capa como arquivo e marca a escolha', async () => {
    fetchImageFile.mockResolvedValue(jpeg('capa-do-curso.jpg'))
    const { picker } = make({ cover: 'https://cdn/capa.jpg' })
    await picker.pickCourseCover()
    expect(fetchImageFile).toHaveBeenCalledWith('https://cdn/capa.jpg', 'capa-do-curso')
    expect(picker.selectedKey.value).toBe('course')
    expect(picker.thumbnailFile.value.name).toBe('capa-do-curso.jpg')
    expect(picker.canSave.value).toBe(true)
  })

  it('falha de leitura (CORS) mostra o aviso e não escolhe nada', async () => {
    fetchImageFile.mockRejectedValue(new TypeError('Failed to fetch'))
    const { picker } = make({ cover: 'https://cdn/capa.jpg' })
    await picker.pickCourseCover()
    expect(picker.courseError.value).toContain('Envie a imagem manualmente')
    expect(picker.selectedKey.value).toBeNull()
    expect(picker.courseLoading.value).toBe(false)
  })

  it('imagem fora do formato aceito mostra o erro de validação', async () => {
    fetchImageFile.mockResolvedValue(new File(['x'], 'capa.webp', { type: 'image/webp' }))
    const { picker } = make({ cover: 'https://cdn/capa.webp' })
    await picker.pickCourseCover()
    expect(picker.courseError.value).toContain('Formato não permitido')
    expect(picker.selectedKey.value).toBeNull()
  })

  it('sem capa, não faz nada', async () => {
    const { picker } = make()
    await picker.pickCourseCover()
    expect(fetchImageFile).not.toHaveBeenCalled()
  })
})

describe('useLessonThumbnailPicker — frames do vídeo', () => {
  it('pede a URL de leitura do vídeo da aula e abre o extrator', async () => {
    createFrameExtractor.mockResolvedValue(makeExtractor())
    const { picker } = make({ cover: 'x' })
    picker.setSource('frames')
    await vi.waitFor(() => expect(picker.frames.value).toHaveLength(2))
    expect(mockResolve).toHaveBeenCalledWith({
      stored: '/blobs/v.mp4',
      origin: 'lessons',
      originId: 7,
      inputAlias: 'video',
    })
    expect(createFrameExtractor).toHaveBeenCalledWith('https://blob/video.mp4?sas')
  })

  it('só gera os frames uma vez, mesmo trocando de aba', async () => {
    createFrameExtractor.mockResolvedValue(makeExtractor())
    const { picker } = make({ cover: 'x' })
    picker.setSource('frames')
    await vi.waitFor(() => expect(picker.frames.value).toHaveLength(2))
    picker.setSource('upload')
    picker.setSource('frames')
    await nextTick()
    expect(createFrameExtractor).toHaveBeenCalledTimes(1)
  })

  it('escolher um frame captura em alta resolução e marca a escolha', async () => {
    const extractor = makeExtractor()
    createFrameExtractor.mockResolvedValue(extractor)
    const { picker } = make()
    await vi.waitFor(() => expect(picker.frames.value).toHaveLength(2))
    await picker.pickFrame(1)
    expect(extractor.captureFile).toHaveBeenCalledWith(30)
    expect(picker.selectedKey.value).toBe('frame-1')
    expect(picker.canSave.value).toBe(true)
  })

  it('falha ao abrir o vídeo mostra o aviso', async () => {
    createFrameExtractor.mockRejectedValue(new Error('media-error'))
    const { picker } = make()
    await vi.waitFor(() => expect(picker.framesError.value).toContain('Não foi possível ler os frames'))
    expect(picker.framesLoading.value).toBe(false)
  })

  it('URL de leitura vazia também é falha', async () => {
    mockResolve.mockResolvedValue('')
    const { picker } = make()
    await vi.waitFor(() => expect(picker.framesError.value).not.toBe(''))
    expect(createFrameExtractor).not.toHaveBeenCalled()
  })

  it('falha ao capturar o frame avisa e não escolhe', async () => {
    const extractor = makeExtractor()
    extractor.captureFile.mockRejectedValue(new DOMException('tainted', 'SecurityError'))
    createFrameExtractor.mockResolvedValue(extractor)
    const { picker } = make()
    await vi.waitFor(() => expect(picker.frames.value).toHaveLength(2))
    await picker.pickFrame(0)
    expect(picker.framesError.value).toContain('Não foi possível capturar')
    expect(picker.selectedKey.value).toBeNull()
  })

  it('aula sem vídeo não tenta gerar frames', async () => {
    const { picker } = make({ lesson: { id: 1 }, cover: 'x' })
    picker.setSource('frames')
    await nextTick()
    expect(mockResolve).not.toHaveBeenCalled()
  })

  it('pickFrame com índice inexistente é ignorado', async () => {
    const { picker } = make({ cover: 'x' })
    await picker.pickFrame(5)
    expect(picker.selectedKey.value).toBeNull()
  })

  it('dispose solta o vídeo aberto', async () => {
    const extractor = makeExtractor()
    createFrameExtractor.mockResolvedValue(extractor)
    const { picker } = make()
    await vi.waitFor(() => expect(picker.frames.value).toHaveLength(2))
    picker.dispose()
    expect(extractor.dispose).toHaveBeenCalled()
  })
})

describe('useLessonThumbnailPicker — upload, troca de origem e salvar', () => {
  it('imagem válida enviada pelo usuário fica escolhida', () => {
    const { picker } = make({ lesson: { id: 1 } })
    picker.pickUpload(jpeg('minha.jpg'))
    expect(picker.selectedKey.value).toBe('upload')
    expect(picker.thumbnailFile.value.name).toBe('minha.jpg')
  })

  it('arquivo de tipo inválido mostra o erro e não escolhe', () => {
    const { picker } = make({ lesson: { id: 1 } })
    picker.pickUpload(new File(['x'], 'a.gif', { type: 'image/gif' }))
    expect(picker.errors.value.thumbnail).toContain('Formato não permitido')
    expect(picker.selectedKey.value).toBeNull()
  })

  it('arquivo acima de 2 MB mostra o erro', () => {
    const { picker } = make({ lesson: { id: 1 } })
    picker.pickUpload(jpeg('grande.jpg', 3 * 1024 * 1024))
    expect(picker.errors.value.thumbnail).toContain('no máximo 2 MB')
  })

  it('setSource ignora origem desconhecida', () => {
    const { picker } = make({ cover: 'x' })
    picker.setSource('invalida')
    expect(picker.source.value).toBe('course')
  })

  it('clearSelection volta ao estado sem escolha', () => {
    const { picker } = make({ lesson: { id: 1 } })
    picker.pickUpload(jpeg())
    picker.clearSelection()
    expect(picker.selectedKey.value).toBeNull()
    expect(picker.canSave.value).toBe(false)
  })

  it('salvar entrega a thumbnail à fila de uploads da aula', () => {
    const { picker, lessonRef } = make({ lesson: { id: 1 } })
    const file = jpeg('minha.jpg')
    picker.pickUpload(file)
    expect(picker.save()).toBe(true)
    expect(mockEnqueue).toHaveBeenCalledWith({
      lesson: lessonRef.value,
      type: 'thumbnail',
      files: [file],
    })
  })

  it('salvar sem escolha não envia nada', () => {
    const { picker } = make({ lesson: { id: 1 } })
    expect(picker.save()).toBe(false)
    expect(mockEnqueue).not.toHaveBeenCalled()
  })
})
