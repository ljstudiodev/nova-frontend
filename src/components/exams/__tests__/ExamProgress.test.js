import { mount } from '@vue/test-utils'
import ExamProgress from '@/components/exams/ExamProgress.vue'

const mountProgress = (props = {}) =>
  mount(ExamProgress, {
    props: { currentQuestion: 1, totalQuestions: 10, ...props },
  })

describe('ExamProgress', () => {
  it('exibe "Questão X de Y"', () => {
    const wrapper = mountProgress({ currentQuestion: 3, totalQuestions: 10 })
    expect(wrapper.text()).toContain('Questão 3 de 10')
  })

  it('progressPercentage = 0 quando nenhuma respondida', () => {
    const wrapper = mountProgress({ answeredQuestions: [] })
    expect(wrapper.text()).toContain('0%')
  })

  it('progressPercentage = 50 com metade respondida', () => {
    const wrapper = mountProgress({ totalQuestions: 10, answeredQuestions: [1, 2, 3, 4, 5] })
    expect(wrapper.text()).toContain('50%')
  })

  it('progressPercentage = 100 com todas respondidas', () => {
    const wrapper = mountProgress({
      totalQuestions: 4,
      answeredQuestions: [1, 2, 3, 4],
    })
    expect(wrapper.text()).toContain('100%')
  })

  it('progressPercentage arredonda para inteiro', () => {
    const wrapper = mountProgress({ totalQuestions: 3, answeredQuestions: [1] })
    expect(wrapper.text()).toContain('33%')
  })

  it('aplica largura da barra proporcional ao progresso', () => {
    const wrapper = mountProgress({ totalQuestions: 4, answeredQuestions: [1, 2] })
    expect(wrapper.html()).toContain('width: 50%')
  })

  it('renderiza um indicador por questão', () => {
    const wrapper = mountProgress({ totalQuestions: 5 })
    expect(wrapper.findAll('.w-8.h-8')).toHaveLength(5)
  })
})
