import { mount } from '@vue/test-utils'
import Input from '@/components/ui/input/Input.vue'

describe('Input.vue', () => {
  it('renderiza um elemento <input>', () => {
    const wrapper = mount(Input)
    expect(wrapper.find('input').exists()).toBe(true)
  })

  it('exibe o valor de modelValue', () => {
    const wrapper = mount(Input, { props: { modelValue: 'Olá mundo' } })
    expect(wrapper.find('input').element.value).toBe('Olá mundo')
  })

  it('emite update:modelValue ao digitar', async () => {
    const wrapper = mount(Input, { props: { modelValue: '' } })
    await wrapper.find('input').setValue('novo valor')
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
    expect(wrapper.emitted('update:modelValue')?.[0]?.[0]).toBe('novo valor')
  })

  it('usa defaultValue quando modelValue não é passado', () => {
    const wrapper = mount(Input, { props: { defaultValue: 'padrão' } })
    expect(wrapper.find('input').element.value).toBe('padrão')
  })

  it('aceita classe customizada via prop class', () => {
    const wrapper = mount(Input, { props: { class: 'campo-especial' } })
    expect(wrapper.find('input').classes()).toContain('campo-especial')
  })

  it('contém a classe base de estilo', () => {
    const wrapper = mount(Input)
    expect(wrapper.find('input').classes().join(' ')).toContain('rounded-md')
  })
})
