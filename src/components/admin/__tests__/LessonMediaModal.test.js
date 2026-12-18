import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { ref } from 'vue'
import LessonMediaModal from '@/components/admin/LessonMediaModal.vue'

vi.mock('@/composables/useTenantColors', () => ({
  useTenantColors: vi.fn(() => ({ primaryColor: ref('#000000') })),
}))

const queue = { enqueueLessonUpload: vi.fn() }
vi.mock('@/composables/useUploadQueue', () => ({ useUploadQueue: () => queue }))

const makeLesson = (overrides = {}) => ({
  id: 10,
  name: 'Aula 1',
  video_path: null,
  thumbnail_path: null,
  ...overrides,
})

const png = (name = 'capa.png') => new File([new ArrayBuffer(1024)], name, { type: 'image/png' })
const mp4 = (name = 'aula.mp4') => new File([new ArrayBuffer(2048)], name, { type: 'video/mp4' })

const mountModal = (lesson = makeLesson()) =>
  mount(LessonMediaModal, { props: { lesson }, global: { stubs: { Teleport: true } } })

const pick = async (wrapper, testId, file) => {
  const input = wrapper.find(`[data-testid="${testId}"]`)
  Object.defineProperty(input.element, 'files', { value: [file], configurable: true })
  await input.trigger('change')
}

beforeEach(() => {
  vi.clearAllMocks()
  URL.createObjectURL = vi.fn(() => 'blob:preview')
  URL.revokeObjectURL = vi.fn()
})

describe('LessonMediaModal — renderização', () => {
  it('mostra o nome da aula e começa com "Enviar" desabilitado', () => {
    const w = mountModal(makeLesson({ name: 'Introdução' }))
    expect(w.text()).toContain('Introdução')
    expect(w.find('[data-testid="save-media"]').attributes('disabled')).toBeDefined()
  })

  it('sem thumbnail nem vídeo atuais, não mostra prévia nem aviso de substituição', () => {
    const w = mountModal()
    expect(w.find('[data-testid="thumbnail-preview"]').exists()).toBe(false)
    expect(w.text()).not.toContain('já tem vídeo')
    expect(w.text()).not.toContain('Thumbnail atual')
  })

  it('aula com vídeo avisa que o envio substitui', () => {
    const w = mountModal(makeLesson({ video_path: '/blobs/x/video.mp4' }))
    expect(w.text()).toContain('já tem vídeo')
  })

  it('aula com thumbnail avisa que dá para substituir', () => {
    const w = mountModal(makeLesson({ thumbnail_path: 'https://cdn.example.com/capa.png' }))
    expect(w.text()).toContain('Thumbnail atual')
    expect(w.find('img').attributes('src')).toBe('https://cdn.example.com/capa.png')
  })
})

describe('LessonMediaModal — escolher arquivos', () => {
  it('thumbnail válida mostra prévia e nome e habilita o envio', async () => {
    const w = mountModal()
    await pick(w, 'thumbnail-input', png('minha-capa.png'))

    expect(w.find('[data-testid="thumbnail-preview"]').attributes('src')).toBe('blob:preview')
    expect(w.text()).toContain('minha-capa.png')
    expect(w.find('[data-testid="save-media"]').attributes('disabled')).toBeUndefined()
  })

  it('thumbnail inválida mostra o erro e não habilita o envio', async () => {
    const w = mountModal()
    await pick(w, 'thumbnail-input', new File(['x'], 'a.gif', { type: 'image/gif' }))

    expect(w.find('[data-testid="thumbnail-error"]').text()).toContain('Formato não permitido')
    expect(w.find('[data-testid="save-media"]').attributes('disabled')).toBeDefined()
  })

  it('remover a thumbnail escolhida volta ao estado anterior', async () => {
    const w = mountModal()
    await pick(w, 'thumbnail-input', png())
    await w.find('[data-testid="remove-thumbnail"]').trigger('click')

    expect(w.find('[data-testid="thumbnail-preview"]').exists()).toBe(false)
    expect(w.find('[data-testid="save-media"]').attributes('disabled')).toBeDefined()
  })

  it('vídeo válido aparece com nome e tamanho e habilita o envio', async () => {
    const w = mountModal()
    await pick(w, 'video-input', mp4('aula-nova.mp4'))

    expect(w.text()).toContain('aula-nova.mp4')
    expect(w.text()).toContain('2.0 KB'.replace('.', ','))
    expect(w.find('[data-testid="save-media"]').attributes('disabled')).toBeUndefined()
  })

  it('vídeo inválido mostra o erro', async () => {
    const w = mountModal()
    await pick(w, 'video-input', new File(['x'], 'a.mov', { type: 'video/quicktime' }))
    expect(w.find('[data-testid="video-error"]').text()).toContain('Use MP4')
  })

  it('remover o vídeo escolhido desabilita o envio de novo', async () => {
    const w = mountModal()
    await pick(w, 'video-input', mp4())
    await w.find('[data-testid="remove-video"]').trigger('click')
    expect(w.find('[data-testid="save-media"]').attributes('disabled')).toBeDefined()
  })
})

describe('LessonMediaModal — enviar e fechar', () => {
  it('enviar enfileira os arquivos e fecha na hora', async () => {
    const lesson = makeLesson()
    const w = mountModal(lesson)
    const thumb = png()
    await pick(w, 'thumbnail-input', thumb)
    await w.find('[data-testid="save-media"]').trigger('click')

    expect(queue.enqueueLessonUpload).toHaveBeenCalledWith({ lesson, type: 'thumbnail', files: [thumb] })
    expect(w.emitted('close')).toHaveLength(1)
  })

  it('cancelar fecha sem enfileirar nada', async () => {
    const w = mountModal()
    await pick(w, 'thumbnail-input', png())
    await w.findAll('button').find((b) => b.text() === 'Cancelar').trigger('click')

    expect(queue.enqueueLessonUpload).not.toHaveBeenCalled()
    expect(w.emitted('close')).toHaveLength(1)
  })

  it('clicar fora da janela não fecha', async () => {
    const w = mountModal()
    await w.find('[data-testid="lesson-media-modal"]').trigger('click')
    expect(w.emitted('close')).toBeUndefined()
  })

  it('o X do cabeçalho fecha', async () => {
    const w = mountModal()
    await w.find('.modal-header button').trigger('click')
    expect(w.emitted('close')).toHaveLength(1)
  })
})
