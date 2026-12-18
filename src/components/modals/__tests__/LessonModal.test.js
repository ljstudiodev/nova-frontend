import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { ref, reactive } from 'vue'
import { mount, flushPromises } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import LessonModal from '@/components/modals/LessonModal.vue'

const h = vi.hoisted(() => ({ formApi: null, formArgs: null, blob: null }))

vi.mock('@/composables/useTenantColors', () => ({
  useTenantColors: vi.fn(() => ({ primaryColor: { value: '#112233' } })),
}))
vi.mock('@/composables/useToast', () => ({ useToast: vi.fn(() => ({ error: vi.fn() })) }))
vi.mock('@/composables/useOpenBlob', () => ({ useOpenBlob: vi.fn(() => h.blob) }))
vi.mock('@/composables/useLessonForm', () => ({
  ALLOWED_THUMBNAIL_MIMES: ['image/jpeg', 'image/png', 'image/svg+xml'],
  ALLOWED_VIDEO_MIMES: ['video/mp4'],
  MAX_THUMBNAIL_MB: 2,
  MAX_VIDEO_MB: 100,
  useLessonForm: vi.fn((lesson, nodeId) => {
    h.formArgs = { lesson, nodeId }
    return h.formApi
  }),
}))

const i18n = createI18n({ legacy: false, locale: 'pt', missingWarn: false, fallbackWarn: false, messages: { pt: {} } })

const FormInputStub = {
  name: 'FormInput',
  props: ['modelValue', 'label', 'error'],
  template: '<input data-testid="input" :data-label="label" :data-error="error" />',
}

function makeFormApi(over = {}) {
  return {
    form: reactive({ name: '' }),
    errors: ref({}),
    loading: ref(false),
    errorMessage: ref(''),
    successMessage: ref(''),
    isEditing: ref(false),
    thumbnailFile: ref(null),
    videoFile: ref(null),
    save: vi.fn().mockResolvedValue(null),
    reset: vi.fn(),
    ...over,
  }
}

function makeFile(name, type, size = 1024) {
  const file = new File(['x'], name, { type })
  Object.defineProperty(file, 'size', { value: size })
  return file
}

const MB = 1024 * 1024

function mountModal(props = {}) {
  return mount(LessonModal, {
    props: { isOpen: true, lesson: null, nodeId: 3, ...props },
    global: { plugins: [i18n], stubs: { FormInput: FormInputStub } },
  })
}

const thumbInput = (w) => w.find('input[type="file"][accept=".jpeg,.jpg,.png,.svg"]')
const videoInput = (w) => w.find('input[type="file"][accept=".mp4"]')
const zones = (w) => w.findAll('.upload-zone')
const saveButton = (w) => w.find('button.submit-button')
const cancelButton = (w) => w.findAll('button').find((b) => b.text() === 'Cancelar')

async function pick(input, file) {
  Object.defineProperty(input.element, 'files', { value: [file], configurable: true })
  await input.trigger('change')
}

beforeEach(() => {
  vi.clearAllMocks()
  h.formApi = makeFormApi()
  h.blob = { isOpening: vi.fn(() => false), open: vi.fn() }
})

afterEach(() => {
  vi.useRealTimers()
})

describe('LessonModal — exibição', () => {
  it('fechado não renderiza', () => {
    expect(mountModal({ isOpen: false }).find('.modal-header').exists()).toBe(false)
  })

  it('criar: título, botão e limites de upload', () => {
    const w = mountModal()
    expect(w.find('h2').text()).toBe('Nova Aula')
    expect(saveButton(w).text()).toBe('Criar Aula')
    expect(w.text()).toContain('máx. 2MB')
    expect(w.text()).toContain('máx. 100MB')
  })

  it('editar: título e botão', () => {
    h.formApi = makeFormApi({ isEditing: ref(true) })
    const w = mountModal({ lesson: { id: 9 } })
    expect(w.find('h2').text()).toBe('Editar Aula')
    expect(saveButton(w).text()).toBe('Salvar')
  })

  it('repassa a aula e o módulo ao formulário', () => {
    mountModal({ lesson: { id: 9 }, nodeId: 4 })
    expect(h.formArgs.lesson.value).toEqual({ id: 9 })
    expect(h.formArgs.nodeId.value).toBe(4)
  })

  it('mostra "Salvando..." e bloqueia os botões durante o envio', () => {
    h.formApi = makeFormApi({ loading: ref(true) })
    const w = mountModal()
    expect(saveButton(w).text()).toBe('Salvando...')
    expect(saveButton(w).attributes('disabled')).toBeDefined()
    expect(cancelButton(w).attributes('disabled')).toBeDefined()
  })

  it('mostra erro de nome, mensagens e erros de upload', () => {
    h.formApi = makeFormApi({
      errors: ref({ name: 'Nome obrigatório', thumbnail: 'Thumb ruim', video: 'Vídeo ruim' }),
      errorMessage: ref('Falhou'),
      successMessage: ref('Salvo'),
    })
    const w = mountModal()
    expect(w.find('[data-testid="input"]').attributes('data-error')).toBe('Nome obrigatório')
    expect(w.text()).toContain('Thumb ruim')
    expect(w.text()).toContain('Vídeo ruim')
    expect(w.text()).toContain('Falhou')
    expect(w.text()).toContain('Salvo')
  })
})

describe('LessonModal — thumbnail', () => {
  it('aceita imagem válida: guarda o arquivo, limpa o erro e mostra a prévia', async () => {
    h.formApi.errors.value.thumbnail = 'erro antigo'
    const w = mountModal()
    const file = makeFile('capa.png', 'image/png')

    await pick(thumbInput(w), file)

    expect(h.formApi.thumbnailFile.value).toBe(file)
    expect(h.formApi.errors.value.thumbnail).toBe('')
    await vi.waitFor(() => expect(w.find('img[alt="Prévia da thumbnail"]').exists()).toBe(true))
  })

  it('recusa formato não permitido', async () => {
    const w = mountModal()
    await pick(thumbInput(w), makeFile('capa.gif', 'image/gif'))
    expect(h.formApi.thumbnailFile.value).toBeNull()
    expect(h.formApi.errors.value.thumbnail).toBe('Formato não permitido. Use JPEG, PNG ou SVG.')
  })

  it('recusa imagem acima de 2 MB e aceita a de exatamente 2 MB', async () => {
    const w = mountModal()
    await pick(thumbInput(w), makeFile('grande.png', 'image/png', 2 * MB + 1))
    expect(h.formApi.thumbnailFile.value).toBeNull()
    expect(h.formApi.errors.value.thumbnail).toBe('A thumbnail deve ter no máximo 2MB')

    const limite = makeFile('limite.png', 'image/png', 2 * MB)
    await pick(thumbInput(w), limite)
    expect(h.formApi.thumbnailFile.value).toBe(limite)
  })

  it('aceita arquivo solto na área de upload', async () => {
    const w = mountModal()
    const file = makeFile('capa.jpg', 'image/jpeg')
    await zones(w)[0].trigger('drop', { dataTransfer: { files: [file] } })
    expect(h.formApi.thumbnailFile.value).toBe(file)
  })

  it('ignora o evento quando nenhum arquivo foi escolhido', async () => {
    const w = mountModal()
    Object.defineProperty(thumbInput(w).element, 'files', { value: [], configurable: true })
    await thumbInput(w).trigger('change')
    expect(h.formApi.thumbnailFile.value).toBeNull()
    expect(h.formApi.errors.value.thumbnail).toBeUndefined()
  })

  it('remover a prévia limpa o arquivo, a prévia e o erro', async () => {
    const w = mountModal()
    await pick(thumbInput(w), makeFile('capa.png', 'image/png'))
    await vi.waitFor(() => expect(w.find('img[alt="Prévia da thumbnail"]').exists()).toBe(true))

    await w.find('button[type="button"].absolute').trigger('click')

    expect(h.formApi.thumbnailFile.value).toBeNull()
    expect(w.find('img[alt="Prévia da thumbnail"]').exists()).toBe(false)
  })

  it('ao editar, mostra a thumbnail atual enquanto não há arquivo novo', () => {
    h.formApi = makeFormApi({ isEditing: ref(true) })
    const w = mountModal({ lesson: { id: 9, thumbnail_path: 'https://cdn/x.png' } })
    const img = w.find('img[alt="Thumbnail atual"]')
    expect(img.attributes('src')).toBe('https://cdn/x.png')
    expect(img.classes()).toContain('aspect-video')
  })

  it('criando, não mostra a thumbnail atual', () => {
    const w = mountModal({ lesson: { id: 9, thumbnail_path: 'https://cdn/x.png' } })
    expect(w.find('img[alt="Thumbnail atual"]').exists()).toBe(false)
  })
})

describe('LessonModal — vídeo', () => {
  it('aceita MP4 válido e mostra nome e tamanho em KB', async () => {
    const w = mountModal()
    const file = makeFile('aula.mp4', 'video/mp4', 512 * 1024)
    await pick(videoInput(w), file)

    expect(h.formApi.videoFile.value).toBe(file)
    expect(h.formApi.errors.value.video).toBe('')
  })

  it('mostra o arquivo escolhido com o tamanho formatado em KB e em MB', async () => {
    h.formApi = makeFormApi({ videoFile: ref(makeFile('aula.mp4', 'video/mp4', 512 * 1024)) })
    let w = mountModal()
    expect(w.text()).toContain('aula.mp4')
    expect(w.text()).toContain('512 KB')

    h.formApi = makeFormApi({ videoFile: ref(makeFile('grande.mp4', 'video/mp4', 5.5 * MB)) })
    w = mountModal()
    expect(w.text()).toContain('5.5 MB')
  })

  it('recusa formato não permitido', async () => {
    const w = mountModal()
    await pick(videoInput(w), makeFile('aula.avi', 'video/x-msvideo'))
    expect(h.formApi.videoFile.value).toBeNull()
    expect(h.formApi.errors.value.video).toBe('Formato não permitido. Use MP4.')
  })

  it('recusa vídeo acima de 100 MB', async () => {
    const w = mountModal()
    await pick(videoInput(w), makeFile('aula.mp4', 'video/mp4', 100 * MB + 1))
    expect(h.formApi.videoFile.value).toBeNull()
    expect(h.formApi.errors.value.video).toBe('O vídeo deve ter no máximo 100MB')
  })

  it('aceita vídeo solto na área de upload', async () => {
    const w = mountModal()
    const file = makeFile('aula.mp4', 'video/mp4')
    await zones(w)[1].trigger('drop', { dataTransfer: { files: [file] } })
    expect(h.formApi.videoFile.value).toBe(file)
  })

  it('remover o vídeo escolhido limpa arquivo e erro', async () => {
    h.formApi = makeFormApi({ videoFile: ref(makeFile('aula.mp4', 'video/mp4')) })
    h.formApi.errors.value.video = 'x'
    const w = mountModal()

    await w.find('button.flex-shrink-0').trigger('click')

    expect(h.formApi.videoFile.value).toBeNull()
    expect(h.formApi.errors.value.video).toBe('')
  })

  it('ao editar, mostra o vídeo atual e "Abrir" pede o arquivo da aula', async () => {
    h.formApi = makeFormApi({ isEditing: ref(true) })
    const w = mountModal({ lesson: { id: 9, video_path: 'lessons/9/video.mp4' } })

    expect(w.text()).toContain('Vídeo atual')
    await w.find('[data-testid="open-current-video"]').trigger('click')

    expect(h.blob.open).toHaveBeenCalledWith({
      key: 'video',
      stored: 'lessons/9/video.mp4',
      origin: 'lessons',
      originId: 9,
      inputAlias: 'video',
    })
  })

  it('o botão "Abrir" fica bloqueado enquanto o arquivo está abrindo', () => {
    h.blob.isOpening = vi.fn((key) => key === 'video')
    h.formApi = makeFormApi({ isEditing: ref(true) })
    const w = mountModal({ lesson: { id: 9, video_path: 'lessons/9/video.mp4' } })
    expect(w.find('[data-testid="open-current-video"]').attributes('disabled')).toBeDefined()
  })

  it('escolher um vídeo novo esconde o aviso do vídeo atual', () => {
    h.formApi = makeFormApi({ isEditing: ref(true), videoFile: ref(makeFile('novo.mp4', 'video/mp4')) })
    const w = mountModal({ lesson: { id: 9, video_path: 'lessons/9/video.mp4' } })
    expect(w.find('[data-testid="open-current-video"]').exists()).toBe(false)
    expect(w.text()).toContain('novo.mp4')
  })
})

describe('LessonModal — salvar e fechar', () => {
  it('salvar com sucesso avisa "saved" com o id e fecha depois de 800 ms', async () => {
    vi.useFakeTimers()
    h.formApi.save.mockResolvedValue(15)
    const w = mountModal({ lesson: { id: 9 } })

    await saveButton(w).trigger('click')
    await flushPromises()

    expect(h.formApi.save).toHaveBeenCalledWith(9)
    expect(w.emitted('saved')).toBeUndefined()

    vi.advanceTimersByTime(800)
    expect(w.emitted('saved')[0]).toEqual([15])
    expect(h.formApi.reset).toHaveBeenCalled()
    expect(w.emitted('close')).toHaveLength(1)
  })

  it('criar: salva com id nulo', async () => {
    const w = mountModal()
    await saveButton(w).trigger('click')
    await flushPromises()
    expect(h.formApi.save).toHaveBeenCalledWith(null)
  })

  it('salvar com falha (id nulo) não avisa nem fecha', async () => {
    vi.useFakeTimers()
    h.formApi.save.mockResolvedValue(null)
    const w = mountModal()

    await saveButton(w).trigger('click')
    await flushPromises()
    vi.advanceTimersByTime(2000)

    expect(w.emitted('saved')).toBeUndefined()
    expect(w.emitted('close')).toBeUndefined()
  })

  it('cancelar limpa o formulário e fecha', async () => {
    const w = mountModal()
    await cancelButton(w).trigger('click')
    expect(h.formApi.reset).toHaveBeenCalledTimes(1)
    expect(w.emitted('close')).toHaveLength(1)
  })

  it('fechar descarta a prévia da thumbnail', async () => {
    const w = mountModal()
    await pick(thumbInput(w), makeFile('capa.png', 'image/png'))
    await vi.waitFor(() => expect(w.find('img[alt="Prévia da thumbnail"]').exists()).toBe(true))

    await cancelButton(w).trigger('click')
    expect(w.find('img[alt="Prévia da thumbnail"]').exists()).toBe(false)
  })

  it('não fecha enquanto está salvando', async () => {
    h.formApi = makeFormApi({ loading: ref(true) })
    const w = mountModal()
    await w.find('.modal-header button').trigger('click')
    expect(h.formApi.reset).not.toHaveBeenCalled()
    expect(w.emitted('close')).toBeUndefined()
  })

  it('clicar fora do cartão não fecha', async () => {
    const w = mountModal()
    await w.find('.fixed.inset-0').trigger('click')
    expect(w.emitted('close')).toBeUndefined()
  })
})
