import { mount } from '@vue/test-utils'
import Toast from '@/components/feedback/Toast.vue'

vi.useFakeTimers()

const mountToast = (props = {}) =>
  mount(Toast, { props: { message: 'Mensagem', ...props } })

describe('Toast', () => {
  afterEach(() => vi.clearAllTimers())

  // ─── variantClasses ────────────────────────────────────────────────────────

  it.each([
    ['success', 'bg-green-900'],
    ['error', 'bg-red-900'],
    ['warning', 'bg-yellow-900'],
    ['info', 'bg-blue-900'],
  ])('variant="%s" aplica "%s"', (variant, expected) => {
    const wrapper = mountToast({ variant })
    expect(wrapper.html()).toContain(expected)
  })

  // ─── variant padrão ───────────────────────────────────────────────────────

  it('variant padrão é "success"', () => {
    const wrapper = mountToast()
    expect(wrapper.html()).toContain('bg-green-900')
  })

  // ─── cor fixa (sem variar por light/dark mode) ──────────────────────────────

  it('não usa classes "dark:" — cor de fundo fica escura em qualquer tema', () => {
    const wrapper = mountToast({ variant: 'error' })
    expect(wrapper.html()).not.toContain('dark:bg-')
    expect(wrapper.html()).not.toContain('dark:text-')
  })

  // ─── largura ──────────────────────────────────────────────────────────────

  it('tem largura fixa e um teto que respeita a viewport', () => {
    const wrapper = mountToast()
    expect(wrapper.html()).toContain('w-64')
    expect(wrapper.html()).toContain('max-w-[calc(100vw-2rem)]')
  })

  // ─── código de erro no lugar do ícone ───────────────────────────────────────

  it('mostra o código no lugar do ícone quando variant=error e code é passado', () => {
    const wrapper = mountToast({ variant: 'error', code: 404 })
    expect(wrapper.text()).toContain('404')
    expect(wrapper.find('svg').exists()).toBe(false)
  })

  it('mostra o ícone normal quando variant=error sem code', () => {
    const wrapper = mountToast({ variant: 'error' })
    expect(wrapper.find('svg').exists()).toBe(true)
  })

  it('ignora code em variantes que não são error', () => {
    const wrapper = mountToast({ variant: 'success', code: 200 })
    expect(wrapper.text()).not.toContain('200')
    expect(wrapper.find('svg').exists()).toBe(true)
  })

  // ─── close manual ─────────────────────────────────────────────────────────

  it('emite "close" ao clicar no card', async () => {
    const wrapper = mountToast({ duration: 0 })
    await wrapper.trigger('click')
    expect(wrapper.emitted('close')).toBeTruthy()
  })

  it('não tem mais um botão de fechar dedicado — o card inteiro é clicável', () => {
    const wrapper = mountToast()
    expect(wrapper.find('button').exists()).toBe(false)
  })

  // ─── auto-close ───────────────────────────────────────────────────────────

  it('emite "close" automaticamente após duration ms', async () => {
    const wrapper = mountToast({ duration: 3000 })
    vi.advanceTimersByTime(3000)
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('close')).toBeTruthy()
  })

  it('não emite "close" automaticamente quando duration=0', async () => {
    const wrapper = mountToast({ duration: 0 })
    vi.advanceTimersByTime(10000)
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('close')).toBeFalsy()
  })

  // ─── barrinha de progresso ────────────────────────────────────────────────

  it('mostra a barra de progresso com a duração sincronizada ao auto-close', () => {
    const wrapper = mountToast({ duration: 4000 })
    const bar = wrapper.find('.toast-progress-bar')
    expect(bar.exists()).toBe(true)
    expect(bar.attributes('style')).toContain('4000ms')
  })

  it('não mostra a barra de progresso quando duration=0 (sem auto-close)', () => {
    const wrapper = mountToast({ duration: 0 })
    expect(wrapper.find('.toast-progress-bar').exists()).toBe(false)
  })
})
