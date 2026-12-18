import { mount } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import CurrentCourses from '@/components/widgets/CurrentCourses.vue'

vi.mock('@/lib/utils', () => ({
  getInitials: vi.fn((name) => name.slice(0, 2).toUpperCase()),
}))

const i18n = createI18n({
  legacy: false,
  locale: 'pt',
  messages: {
    pt: {
      home: {
        current_trainings: {
          title: 'Treinamentos Atuais',
          see_all: 'Ver todos',
          empty_title: 'Nenhum treinamento',
          empty_description: 'Descrição vazia',
          lessons_of: '{completed} de {total}',
          completed_count: '{n} aulas',
        },
      },
    },
  },
})

const mountWidget = (props = {}) =>
  mount(CurrentCourses, { props: { courses: [], ...props }, global: { plugins: [i18n] } })

describe('CurrentCourses', () => {
  it('exibe estado de loading com skeletons', () => {
    const wrapper = mountWidget({ isLoading: true })
    expect(wrapper.findAll('.animate-pulse')).toHaveLength(3)
  })

  it('exibe mensagem de lista vazia quando courses=[]', () => {
    const wrapper = mountWidget()
    expect(wrapper.text()).toContain('Nenhum treinamento')
  })

  it('renderiza um card por curso', () => {
    const courses = [
      { id: 1, name: 'Vue', completedLessons: 2, totalLessons: 5, progress: 40 },
      { id: 2, name: 'React', completedLessons: 1, totalLessons: 3, progress: 33 },
    ]
    const wrapper = mountWidget({ courses })
    expect(wrapper.findAll('.group')).toHaveLength(2)
  })

  it('exibe as iniciais quando entityLogo está ausente', () => {
    const courses = [{ id: 1, name: 'Angular', completedLessons: 0, totalLessons: 0, progress: 0 }]
    const wrapper = mountWidget({ courses })
    expect(wrapper.text()).toContain('AN')
  })

  it('emite "course-click" com o curso ao clicar', async () => {
    const course = { id: 1, name: 'Vue', completedLessons: 1, totalLessons: 5, progress: 20 }
    const wrapper = mountWidget({ courses: [course] })
    await wrapper.find('.group').trigger('click')
    expect(wrapper.emitted('course-click')?.[0]).toEqual([course])
  })

  it('exibe barra de progresso quando totalLessons > 0', () => {
    const courses = [{ id: 1, name: 'Vue', completedLessons: 2, totalLessons: 5, progress: 40 }]
    const wrapper = mountWidget({ courses })
    expect(wrapper.find('.rounded-full').exists()).toBe(true)
  })
})

describe('CurrentCourses — capa do curso', () => {
  it('com thumbnail_path mostra a capa; sem, não', () => {
    const courses = [
      { id: 1, name: 'Vue', completedLessons: 0, totalLessons: 0, progress: 0, thumbnail_path: 'https://pub/c.png' },
      { id: 2, name: 'React', completedLessons: 0, totalLessons: 0, progress: 0 },
    ]
    const wrapper = mountWidget({ courses })
    const imgs = wrapper.findAll('[data-testid="course-cover-img"]')
    expect(imgs).toHaveLength(1)
    expect(imgs[0].attributes('src')).toBe('https://pub/c.png')
  })
})
