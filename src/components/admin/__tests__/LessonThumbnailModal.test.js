import { mount, flushPromises } from '@vue/test-utils'
import { ref } from 'vue'
import LessonThumbnailModal from '@/components/admin/LessonThumbnailModal.vue'
import { createFrameExtractor, fetchImageFile } from '@/lib/videoFrames'

const mockEnqueue = vi.fn()

vi.mock('@/composables/useTenantColors', () => ({
  useTenantColors: vi.fn(() => ({ primaryColor: ref('#000000') })),
}))
vi.mock('@/composables/useUploadQueue', () => ({
  useUploadQueue: vi.fn(() => ({ enqueueLessonUpload: mockEnqueue })),
}))
vi.mock('@/services/lesson.service', () => ({ default: { update: vi.fn() } }))
vi.mock('@/composables/useBlobReadUrl', () => ({
  useBlobReadUrl: vi.fn(() => ({ resolve: vi.fn().mockResolvedValue('https://blob/v.mp4?sas') })),
}))
vi.mock('@/lib/videoFrames', async (importOriginal) => ({
  ...(await importOriginal()),
  createFrameExtractor: vi.fn(),
  fetchImageFile: vi.fn(),
}))

const jpeg = (name = 'a.jpg') => new File(['x'], name, { type: 'image/jpeg' })

const extractor = () => ({
  frames: vi.fn().mockResolvedValue([
    { time: 12, dataUrl: 'data:a' },
    { time: 65, dataUrl: 'data:b' },
  ]),
  captureFile: vi.fn().mockResolvedValue(jpeg('frame-da-aula.jpg')),
  dispose: vi.fn(),
})

const mountModal = async (props = {}) => {
  const w = mount(LessonThumbnailModal, {
    props: {
      lesson: { id: 7, name: 'Aula Sete', video_path: '/blobs/v.mp4' },
      courseCoverUrl: 'https://cdn/capa.jpg',
      ...props,
    },
    global: {
      stubs: { Teleport: { template: '<div><slot /></div>' }, BlobImg: true },
    },
  })
  await flushPromises()
  return w
}

beforeEach(() => {
  vi.clearAllMocks()
  createFrameExtractor.mockResolvedValue(extractor())
  fetchImageFile.mockResolvedValue(jpeg('capa-do-curso.jpg'))
  URL.createObjectURL = vi.fn(() => 'blob:preview')
  URL.revokeObjectURL = vi.fn()
})

describe('LessonThumbnailModal — conteúdo fixo', () => {
  it('mostra o nome da aula, o título e as recomendações', async () => {
    const w = await mountModal()
    expect(w.text()).toContain('Aula Sete')
    expect(w.text()).toContain('Thumbnail da aula')
    const tips = w.find('[data-testid="thumb-tips"]').text()
    expect(tips).toContain('Recomendações')
    expect(tips).toContain('16:9')
    expect(tips).toContain('1280×720')
    expect(tips).toContain('2 MB')
  })

  it('oferece as três origens', async () => {
    const w = await mountModal()
    expect(w.find('[data-testid="source-course"]').text()).toContain('Capa do curso')
    expect(w.find('[data-testid="source-frames"]').text()).toContain('Frames do vídeo')
    expect(w.find('[data-testid="source-upload"]').text()).toContain('Enviar imagem')
  })

  it('o Salvar começa desabilitado', async () => {
    const w = await mountModal()
    expect(w.find('[data-testid="thumb-save"]').element.disabled).toBe(true)
  })

  it('Cancelar emite close', async () => {
    const w = await mountModal()
    await w.find('button.footer-cancel').trigger('click')
    expect(w.emitted('close')).toBeTruthy()
  })
})

describe('LessonThumbnailModal — capa do curso', () => {
  it('começa na capa do curso quando ela existe', async () => {
    const w = await mountModal()
    expect(w.find('[data-testid="panel-course"]').exists()).toBe(true)
    expect(w.find('[data-testid="source-course"]').attributes('aria-selected')).toBe('true')
  })

  it('"Usar a capa do curso" escolhe a imagem, mostra a prévia e habilita o Salvar', async () => {
    const w = await mountModal()
    await w.find('[data-testid="use-course-cover"]').trigger('click')
    await flushPromises()
    expect(w.find('[data-testid="thumb-preview-new"]').exists()).toBe(true)
    expect(w.text()).toContain('Capa selecionada')
    expect(w.find('[data-testid="thumb-save"]').element.disabled).toBe(false)
  })

  it('sem capa, avisa que o curso não tem imagem', async () => {
    const w = await mountModal({ courseCoverUrl: '' })
    await w.find('[data-testid="source-course"]').trigger('click')
    expect(w.find('[data-testid="course-empty"]').text()).toContain('ainda não tem')
  })

  it('falha ao copiar a capa mostra o aviso', async () => {
    fetchImageFile.mockRejectedValue(new TypeError('Failed to fetch'))
    const w = await mountModal()
    await w.find('[data-testid="use-course-cover"]').trigger('click')
    await flushPromises()
    expect(w.find('[data-testid="course-error"]').text()).toContain('Envie a imagem manualmente')
  })
})

describe('LessonThumbnailModal — frames do vídeo', () => {
  const openFrames = async (props) => {
    const w = await mountModal(props)
    await w.find('[data-testid="source-frames"]').trigger('click')
    await flushPromises()
    return w
  }

  it('lista os frames com o tempo de cada um', async () => {
    const w = await openFrames()
    expect(w.find('[data-testid="frame-0"]').text()).toContain('0:12')
    expect(w.find('[data-testid="frame-1"]').text()).toContain('1:05')
  })

  it('clicar num frame escolhe e destaca esse frame', async () => {
    const w = await openFrames()
    await w.find('[data-testid="frame-1"]').trigger('click')
    await flushPromises()
    expect(w.find('[data-testid="frame-1"]').classes()).toContain('frame--selected')
    expect(w.find('[data-testid="frame-0"]').classes()).not.toContain('frame--selected')
    expect(w.find('[data-testid="thumb-save"]').element.disabled).toBe(false)
  })

  it('aula sem vídeo avisa', async () => {
    const w = await openFrames({ lesson: { id: 7, name: 'Aula Sete' } })
    expect(w.find('[data-testid="frames-empty"]').text()).toContain('ainda não tem um vídeo')
  })

  it('falha ao ler o vídeo mostra o aviso', async () => {
    createFrameExtractor.mockRejectedValue(new Error('x'))
    const w = await openFrames()
    expect(w.find('[data-testid="frames-error"]').text()).toContain('Não foi possível ler os frames')
  })

  it('enquanto gera, mostra o estado de carregamento', async () => {
    createFrameExtractor.mockReturnValue(new Promise(() => {}))
    const w = await mountModal()
    await w.find('[data-testid="source-frames"]').trigger('click')
    await flushPromises()
    expect(w.find('[data-testid="frames-loading"]').exists()).toBe(true)
  })
})

describe('LessonThumbnailModal — enviar imagem', () => {
  const openUpload = async () => {
    const w = await mountModal()
    await w.find('[data-testid="source-upload"]').trigger('click')
    return w
  }

  const chooseFile = async (w, file) => {
    const input = w.find('[data-testid="upload-input"]')
    Object.defineProperty(input.element, 'files', { value: [file], configurable: true })
    await input.trigger('change')
  }

  it('escolher uma imagem mostra a prévia e habilita o Salvar', async () => {
    const w = await openUpload()
    await chooseFile(w, jpeg('minha.jpg'))
    expect(w.find('[data-testid="thumb-preview-new"]').exists()).toBe(true)
    expect(w.find('[data-testid="thumb-save"]').element.disabled).toBe(false)
  })

  it('arrastar e soltar também escolhe', async () => {
    const w = await openUpload()
    await w.find('[data-testid="upload-drop"]').trigger('drop', { dataTransfer: { files: [jpeg()] } })
    expect(w.find('[data-testid="thumb-preview-new"]').exists()).toBe(true)
  })

  it('formato inválido mostra o erro e não habilita o Salvar', async () => {
    const w = await openUpload()
    await chooseFile(w, new File(['x'], 'a.gif', { type: 'image/gif' }))
    expect(w.find('[data-testid="thumb-error"]').text()).toContain('Formato não permitido')
    expect(w.find('[data-testid="thumb-save"]').element.disabled).toBe(true)
  })
})

describe('LessonThumbnailModal — salvar', () => {
  it('envia a thumbnail à fila, emite saved e fecha', async () => {
    const w = await mountModal()
    await w.find('[data-testid="source-upload"]').trigger('click')
    const input = w.find('[data-testid="upload-input"]')
    const file = jpeg('minha.jpg')
    Object.defineProperty(input.element, 'files', { value: [file], configurable: true })
    await input.trigger('change')
    await w.find('[data-testid="thumb-save"]').trigger('click')
    expect(mockEnqueue).toHaveBeenCalledWith({
      lesson: expect.objectContaining({ id: 7 }),
      type: 'thumbnail',
      files: [file],
    })
    expect(w.emitted('saved')).toBeTruthy()
    expect(w.emitted('close')).toBeTruthy()
  })
})
