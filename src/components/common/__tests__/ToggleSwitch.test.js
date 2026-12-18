import { mount } from '@vue/test-utils'
import ToggleSwitch from '@/components/common/ToggleSwitch.vue'

const mountToggle = (modelValue = false) =>
  mount(ToggleSwitch, { props: { modelValue } })

describe('ToggleSwitch.vue', () => {
  it('renderiza um botão com role="switch"', () => {
    const wrapper = mountToggle()
    expect(wrapper.find('button').attributes('role')).toBe('switch')
  })

  it('aria-checked é false quando desligado', () => {
    const wrapper = mountToggle(false)
    expect(wrapper.find('button').attributes('aria-checked')).toBe('false')
  })

  it('aria-checked é true quando ligado', () => {
    const wrapper = mountToggle(true)
    expect(wrapper.find('button').attributes('aria-checked')).toBe('true')
  })

  it('aplica classe de fundo ativo quando ligado', () => {
    const wrapper = mountToggle(true)
    expect(wrapper.find('button').classes()).toContain('bg-red-600')
  })

  it('aplica classe de fundo inativo quando desligado', () => {
    const wrapper = mountToggle(false)
    expect(wrapper.find('button').classes()).toContain('bg-zinc-600')
  })

  it('emite update:modelValue com o valor invertido ao clicar', async () => {
    const wrapper = mountToggle(false)
    await wrapper.find('button').trigger('click')
    expect(wrapper.emitted('update:modelValue')?.[0]?.[0]).toBe(true)
  })

  it('emite false ao clicar quando estava ligado', async () => {
    const wrapper = mountToggle(true)
    await wrapper.find('button').trigger('click')
    expect(wrapper.emitted('update:modelValue')?.[0]?.[0]).toBe(false)
  })
})
