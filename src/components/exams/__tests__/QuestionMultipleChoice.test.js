import { mount } from '@vue/test-utils'
import QuestionMultipleChoice from '@/components/exams/QuestionMultipleChoice.vue'

const question = {
  question: 'Qual é a capital do Brasil?',
  options: [
    { id: 'a', text: 'São Paulo' },
    { id: 'b', text: 'Brasília' },
    { id: 'c', text: 'Rio de Janeiro' },
  ],
}

const mountQ = (props = {}) =>
  mount(QuestionMultipleChoice, { props: { question, ...props } })

describe('QuestionMultipleChoice', () => {
  it('exibe o texto da pergunta', () => {
    const wrapper = mountQ()
    expect(wrapper.text()).toContain('Qual é a capital do Brasil?')
  })

  it('renderiza todas as opções', () => {
    const wrapper = mountQ()
    expect(wrapper.findAll('button')).toHaveLength(3)
  })

  it('emite "update:modelValue" ao selecionar uma opção', async () => {
    const wrapper = mountQ()
    await wrapper.findAll('button')[1].trigger('click')
    expect(wrapper.emitted('update:modelValue')?.[0]).toEqual(['b'])
  })

  it('não emite quando disabled=true', async () => {
    const wrapper = mountQ({ disabled: true })
    await wrapper.findAll('button')[0].trigger('click')
    expect(wrapper.emitted('update:modelValue')).toBeFalsy()
  })

  it('aplica classe de seleção na opção escolhida', async () => {
    const wrapper = mountQ({ modelValue: 'b' })
    const buttons = wrapper.findAll('button')
    expect(buttons[1].html()).toContain('border-red-500')
    expect(buttons[0].html()).not.toContain('border-red-500')
  })

  it('sincroniza com modelValue externo via watch', async () => {
    const wrapper = mountQ({ modelValue: 'a' })
    await wrapper.setProps({ modelValue: 'c' })
    await wrapper.vm.$nextTick()
    expect(wrapper.findAll('button')[2].html()).toContain('border-red-500')
  })

  it('exibe ícone de check apenas na opção selecionada', () => {
    const wrapper = mountQ({ modelValue: 'b' })
    const svgs = wrapper.findAll('svg')
    // O check está no botão da opção 'b' (index 1)
    expect(wrapper.findAll('button')[1].html()).toContain('M5 13l4 4L19 7')
    expect(wrapper.findAll('button')[0].html()).not.toContain('M5 13l4 4L19 7')
  })
})
