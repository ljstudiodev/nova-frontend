import { mount } from '@vue/test-utils'
import Button from '@/components/ui/button/Button.vue'

// Primitive (reka-ui) renderiza o elemento definido em `as`. Aqui fazemos
// um stub mínimo que repassa os attrs para o elemento HTML correto.
const PrimitiveStub = {
  props: ['as', 'asChild'],
  inheritAttrs: false,
  template: `<component :is="as || 'button'" v-bind="$attrs"><slot /></component>`,
}

const mountButton = (options = {}) =>
  mount(Button, {
    ...options,
    global: { stubs: { Primitive: PrimitiveStub } },
  })

describe('Button.vue', () => {
  it('renderiza conteúdo do slot', () => {
    const wrapper = mountButton({ slots: { default: 'Salvar' } })
    expect(wrapper.text()).toBe('Salvar')
  })

  it('renderiza como elemento <button> por padrão', () => {
    const wrapper = mountButton()
    expect(wrapper.find('button').exists()).toBe(true)
  })

  it('renderiza como <a> quando as="a"', () => {
    const wrapper = mountButton({ props: { as: 'a' } })
    expect(wrapper.find('a').exists()).toBe(true)
  })

  it('aplica classe da variante destructive', () => {
    const wrapper = mountButton({ props: { variant: 'destructive' } })
    expect(wrapper.find('button').classes().join(' ')).toContain('bg-destructive')
  })

  it('aplica classe da variante outline', () => {
    const wrapper = mountButton({ props: { variant: 'outline' } })
    expect(wrapper.find('button').classes().join(' ')).toContain('border-input')
  })

  it('aplica classe de tamanho lg', () => {
    const wrapper = mountButton({ props: { size: 'lg' } })
    expect(wrapper.find('button').classes().join(' ')).toContain('h-10')
  })

  it('aplica classe de tamanho sm', () => {
    const wrapper = mountButton({ props: { size: 'sm' } })
    expect(wrapper.find('button').classes().join(' ')).toContain('h-8')
  })

  it('aceita classe customizada via prop class', () => {
    const wrapper = mountButton({ props: { class: 'minha-classe' } })
    expect(wrapper.find('button').classes()).toContain('minha-classe')
  })
})
