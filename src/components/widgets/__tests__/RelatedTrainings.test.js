import { mount } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import RelatedTrainings from '@/components/widgets/RelatedTrainings.vue'

vi.mock('@/lib/utils', () => ({
  getInitials: vi.fn((name) => name.slice(0, 2).toUpperCase()),
  formatPrice: vi.fn((v) => v.toFixed(2)),
}))

const i18n = createI18n({
  legacy: false,
  locale: 'pt',
  messages: {
    pt: {
      home: {
        related_trainings: {
          title: 'Treinamentos Relacionados',
          explore_more: 'Explorar',
          empty_title: 'Nenhum curso',
          empty_description: 'Descrição',
          free: 'Gratuito',
        },
      },
    },
  },
})

const mountWidget = (props = {}) =>
  mount(RelatedTrainings, { props: { courses: [], ...props }, global: { plugins: [i18n] } })

describe('RelatedTrainings', () => {
  it('exibe estado de loading', () => {
    const wrapper = mountWidget({ isLoading: true })
    expect(wrapper.findAll('.animate-pulse')).toHaveLength(4)
  })

  it('exibe mensagem de lista vazia', () => {
    const wrapper = mountWidget()
    expect(wrapper.text()).toContain('Nenhum curso')
  })

  it('renderiza um card por curso', () => {
    const courses = [
      { id: 1, name: 'Vue', price: 0 },
      { id: 2, name: 'React', price: 99 },
    ]
    const wrapper = mountWidget({ courses })
    expect(wrapper.findAll('.group')).toHaveLength(2)
  })

  it('exibe badge "Gratuito" quando price=0', () => {
    const courses = [{ id: 1, name: 'Vue', price: 0 }]
    const wrapper = mountWidget({ courses })
    expect(wrapper.text()).toContain('Gratuito')
  })

  it('exibe preço formatado quando price > 0', () => {
    const courses = [{ id: 1, name: 'React', price: 199.9 }]
    const wrapper = mountWidget({ courses })
    expect(wrapper.text()).toContain('199.90')
  })

  it('não exibe preço quando price é undefined', () => {
    const courses = [{ id: 1, name: 'Node' }]
    const wrapper = mountWidget({ courses })
    expect(wrapper.text()).not.toContain('Gratuito')
    expect(wrapper.text()).not.toContain('R$')
  })

  it('emite "course-click" ao clicar em um curso', async () => {
    const course = { id: 1, name: 'Vue', price: 0 }
    const wrapper = mountWidget({ courses: [course] })
    await wrapper.find('.group').trigger('click')
    expect(wrapper.emitted('course-click')?.[0]).toEqual([course])
  })
})

describe('RelatedTrainings — capa do curso', () => {
  it('com thumbnail_path mostra a capa; sem, não', () => {
    const courses = [
      { id: 1, name: 'Vue', price: 0, thumbnail_path: 'https://pub/c.png' },
      { id: 2, name: 'React', price: 99 },
    ]
    const wrapper = mountWidget({ courses })
    expect(wrapper.findAll('[data-testid="course-cover-img"]')).toHaveLength(1)
  })
})
