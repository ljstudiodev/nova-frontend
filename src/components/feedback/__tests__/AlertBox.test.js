import { mount } from '@vue/test-utils'
import AlertBox from '@/components/feedback/AlertBox.vue'

const mountAlert = (props = {}) =>
  mount(AlertBox, { props: { message: 'Mensagem de teste', ...props } })

describe('AlertBox', () => {
  // ─── variantClasses ────────────────────────────────────────────────────────

  it.each([
    ['error', 'bg-red-50'],
    ['warning', 'bg-yellow-50'],
    ['success', 'bg-green-50'],
    ['info', 'bg-blue-50'],
  ])('variant="%s" aplica classe "%s" no container', (variant, expected) => {
    const wrapper = mountAlert({ variant })
    expect(wrapper.find('div').classes().join(' ')).toContain(expected.replace('bg-', 'bg-'))
    expect(wrapper.html()).toContain(expected)
  })

  // ─── iconColorClass ────────────────────────────────────────────────────────

  it.each([
    ['error', 'text-red-400'],
    ['warning', 'text-yellow-400'],
    ['success', 'text-green-400'],
    ['info', 'text-blue-400'],
  ])('variant="%s" aplica iconColorClass "%s"', (variant, expected) => {
    const wrapper = mountAlert({ variant })
    expect(wrapper.html()).toContain(expected)
  })

  // ─── titleColorClass ──────────────────────────────────────────────────────

  it('exibe título quando fornecido', () => {
    const wrapper = mountAlert({ title: 'Erro crítico' })
    expect(wrapper.text()).toContain('Erro crítico')
  })

  it('não exibe tag h3 quando title está vazio', () => {
    const wrapper = mountAlert()
    expect(wrapper.find('h3').exists()).toBe(false)
  })

  it.each([
    ['error', 'text-red-800'],
    ['warning', 'text-yellow-800'],
    ['success', 'text-green-800'],
    ['info', 'text-blue-800'],
  ])('titleColorClass para variant="%s" contém "%s"', (variant, expected) => {
    const wrapper = mountAlert({ variant, title: 'Título' })
    expect(wrapper.html()).toContain(expected)
  })

  // ─── mensagem ─────────────────────────────────────────────────────────────

  it('exibe a mensagem', () => {
    const wrapper = mountAlert({ message: 'Algo deu errado.' })
    expect(wrapper.text()).toContain('Algo deu errado.')
  })

  // ─── padrão ───────────────────────────────────────────────────────────────

  it('variant padrão é "error"', () => {
    const wrapper = mountAlert()
    expect(wrapper.html()).toContain('bg-red-50')
  })
})
