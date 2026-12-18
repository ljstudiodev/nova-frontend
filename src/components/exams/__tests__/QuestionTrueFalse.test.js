import { mount } from '@vue/test-utils'
import QuestionTrueFalse from '@/components/exams/QuestionTrueFalse.vue'

const question = { question: 'A afirmação de exemplo é verdadeira?' }

const mountQ = (props = {}) =>
  mount(QuestionTrueFalse, { props: { question, ...props } })

describe('QuestionTrueFalse', () => {
  it('exibe o texto da pergunta', () => {
    const wrapper = mountQ()
    expect(wrapper.text()).toContain('A afirmação de exemplo é verdadeira?')
  })

  it('exibe botões Verdadeiro e Falso', () => {
    const wrapper = mountQ()
    expect(wrapper.text()).toContain('Verdadeiro')
    expect(wrapper.text()).toContain('Falso')
  })

  it('emite true ao clicar em Verdadeiro', async () => {
    const wrapper = mountQ()
    await wrapper.findAll('button')[0].trigger('click')
    expect(wrapper.emitted('update:modelValue')?.[0]).toEqual([true])
  })

  it('emite false ao clicar em Falso', async () => {
    const wrapper = mountQ()
    await wrapper.findAll('button')[1].trigger('click')
    expect(wrapper.emitted('update:modelValue')?.[0]).toEqual([false])
  })

  it('não emite quando disabled=true', async () => {
    const wrapper = mountQ({ disabled: true })
    await wrapper.findAll('button')[0].trigger('click')
    expect(wrapper.emitted('update:modelValue')).toBeFalsy()
  })

  it('aplica classe verde em Verdadeiro quando selecionado', () => {
    const wrapper = mountQ({ modelValue: true })
    expect(wrapper.findAll('button')[0].html()).toContain('border-green-500')
  })

  it('aplica classe vermelha em Falso quando selecionado', () => {
    const wrapper = mountQ({ modelValue: false })
    expect(wrapper.findAll('button')[1].html()).toContain('border-red-500')
  })

  it('sincroniza com modelValue externo via watch', async () => {
    const wrapper = mountQ({ modelValue: true })
    await wrapper.setProps({ modelValue: false })
    await wrapper.vm.$nextTick()
    expect(wrapper.findAll('button')[1].html()).toContain('border-red-500')
    expect(wrapper.findAll('button')[0].html()).not.toContain('border-green-500')
  })
})
