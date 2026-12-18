import { mount, flushPromises } from '@vue/test-utils'
import { ref } from 'vue'
import LessonCreateWizard from '@/components/admin/LessonCreateWizard.vue'

vi.mock('@/composables/useTenantColors', () => ({
  useTenantColors: vi.fn(() => ({ primaryColor: ref('#000000') })),
}))
vi.mock('@/stores/auth.store', () => ({
  useAuthStore: vi.fn(() => ({ user: { name: 'Prof Teste' } })),
}))
vi.mock('@/services/lesson.service', () => ({ default: { create: vi.fn() } }))
vi.mock('@/composables/useUploadQueue', () => ({
  useUploadQueue: vi.fn(() => ({ enqueueLessonUpload: vi.fn() })),
}))

const mp4 = (name = 'aula.mp4') => new File(['x'], name, { type: 'video/mp4' })
const pdf = (name = 'apoio.pdf') => new File(['x'], name, { type: 'application/pdf' })

const mountWizard = (props = {}) =>
  mount(LessonCreateWizard, {
    props: { nodeId: 1, moduleName: 'Módulo 1', ...props },
    global: { stubs: { Teleport: { template: '<div><slot /></div>' } } },
  })

const goToUpload = async (w, type) => {
  const cards = w.findAll('.type-card')
  await cards[type === 'video' ? 0 : 1].trigger('click')
  await w.find('.footer-primary').trigger('click')
  await flushPromises()
}

const drop = async (w, files) => {
  await w.find('.dropzone').trigger('drop', { dataTransfer: { files } })
  await flushPromises()
}

beforeEach(() => {
  URL.createObjectURL = vi.fn(() => 'blob:preview')
  URL.revokeObjectURL = vi.fn()
})

describe('LessonCreateWizard — contagem de etapas', () => {
  it('sem passo de escolha: "Etapa 1 de 3" e sem Voltar', () => {
    const w = mountWizard()
    expect(w.text()).toContain('Etapa 1 de 3')
    expect(w.find('[title="Voltar"]').exists()).toBe(false)
  })

  it('depois do passo de escolha (stepOffset=1): "Etapa 2 de 4" e o Voltar emite back', async () => {
    const w = mountWizard({ stepOffset: 1 })
    expect(w.text()).toContain('Etapa 2 de 4')
    await w.find('[title="Voltar"]').trigger('click')
    expect(w.emitted('back')).toBeTruthy()
  })
})

describe('LessonCreateWizard — etapa de upload de vídeo', () => {
  it('antes de escolher mostra a área de arrastar e nenhum botão de trocar', async () => {
    const w = mountWizard()
    await goToUpload(w, 'video')
    expect(w.find('.dropzone').exists()).toBe(true)
    expect(w.find('[data-testid="replace-video"]').exists()).toBe(false)
  })

  it('depois de escolher um vídeo a área some e aparece "Trocar vídeo"', async () => {
    const w = mountWizard()
    await goToUpload(w, 'video')
    await drop(w, [mp4()])
    expect(w.find('.dropzone').exists()).toBe(false)
    expect(w.find('[data-testid="replace-video"]').text()).toContain('Trocar vídeo')
    expect(w.text()).toContain('aula.mp4')
  })

  it('soltar vários arquivos fica só com o primeiro e avisa', async () => {
    const w = mountWizard()
    await goToUpload(w, 'video')
    await drop(w, [mp4('primeiro.mp4'), mp4('segundo.mp4')])
    expect(w.text()).toContain('primeiro.mp4')
    expect(w.text()).not.toContain('segundo.mp4')
    expect(w.find('[data-testid="drop-notice"]').exists()).toBe(true)
  })

  it('"Trocar vídeo" abre o seletor de arquivos', async () => {
    const w = mountWizard()
    await goToUpload(w, 'video')
    await drop(w, [mp4()])
    const input = w.find('input[type="file"]')
    const click = vi.spyOn(input.element, 'click').mockImplementation(() => {})
    await w.find('[data-testid="replace-video"]').trigger('click')
    expect(click).toHaveBeenCalled()
  })

  it('escolher pelo seletor substitui o vídeo e some o aviso', async () => {
    const w = mountWizard()
    await goToUpload(w, 'video')
    await drop(w, [mp4('a.mp4'), mp4('b.mp4')])
    const input = w.find('input[type="file"]')
    Object.defineProperty(input.element, 'files', { value: [mp4('novo.mp4')], configurable: true })
    await input.trigger('change')
    expect(w.text()).toContain('novo.mp4')
    expect(w.text()).not.toContain('a.mp4')
    expect(w.find('[data-testid="drop-notice"]').exists()).toBe(false)
  })

  it('remover o vídeo traz a área de arrastar de volta', async () => {
    const w = mountWizard()
    await goToUpload(w, 'video')
    await drop(w, [mp4()])
    await w.find('[title="Remover"]').trigger('click')
    expect(w.find('.dropzone').exists()).toBe(true)
  })
})

describe('LessonCreateWizard — etapa de upload de arquivos de apoio', () => {
  it('mantém a área de arrastar e aceita vários arquivos', async () => {
    const w = mountWizard()
    await goToUpload(w, 'file')
    await drop(w, [pdf('um.pdf'), pdf('dois.pdf')])
    expect(w.find('.dropzone').exists()).toBe(true)
    expect(w.text()).toContain('um.pdf')
    expect(w.text()).toContain('dois.pdf')
    expect(w.find('[data-testid="replace-video"]').exists()).toBe(false)
  })
})
