import { mount } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import LastLesson from '@/components/widgets/LastLesson.vue'

const i18n = createI18n({
  legacy: false,
  locale: 'pt',
  messages: {
    pt: {
      home: {
        last_lesson: {
          title: 'Última Aula',
          empty_title: 'Nenhum curso em andamento',
          empty_description: 'Comece um curso para ver aqui',
          lesson_label: 'Aula {n} — {name}',
          progress_pct: '{pct}% concluído',
          lessons_of: '{completed}/{total} aulas',
          completed_count: '{n} aulas concluídas | {n} aula concluída',
        },
      },
    },
  },
})

const mountComp = (props = {}) =>
  mount(LastLesson, {
    props,
    global: { plugins: [i18n] },
  })

describe('LastLesson', () => {
  // ─── loading skeleton ─────────────────────────────────────────────────────
  it('exibe skeleton quando isLoading=true', () => {
    const wrapper = mountComp({ isLoading: true })
    expect(wrapper.html()).toContain('animate-pulse')
  })

  // ─── empty state ──────────────────────────────────────────────────────────
  it('exibe estado vazio quando não há courseName', () => {
    const wrapper = mountComp({ courseName: '' })
    expect(wrapper.text()).toContain('Nenhum curso em andamento')
  })

  it('exibe estado vazio quando courseName não é fornecido', () => {
    const wrapper = mountComp()
    expect(wrapper.text()).toContain('Nenhum curso em andamento')
  })

  // ─── conteúdo ─────────────────────────────────────────────────────────────
  it('exibe o nome do curso quando fornecido', () => {
    const wrapper = mountComp({ courseName: 'Vue Avançado' })
    expect(wrapper.text()).toContain('Vue Avançado')
  })

  // ─── handleContinue ──────────────────────────────────────────────────────
  it('emite "continue" com os dados corretos ao clicar', async () => {
    const wrapper = mountComp({
      courseName: 'Vue Avançado',
      currentLesson: 3,
      courseId: 10,
      lessonId: 42,
    })
    await wrapper.find('.group').trigger('click')
    const emitted = wrapper.emitted('continue')
    expect(emitted).toBeTruthy()
    expect(emitted[0][0]).toEqual({
      courseName: 'Vue Avançado',
      currentLesson: 3,
      courseId: 10,
      lessonId: 42,
    })
  })

  // ─── formattedProgressTime ────────────────────────────────────────────────
  it('formata "00:05:30" como "5min"', () => {
    const wrapper = mountComp({ courseName: 'Curso', progressTime: '00:05:30' })
    expect(wrapper.text()).toContain('5min')
  })

  it('formata "01:23:00" como "1h 23min"', () => {
    const wrapper = mountComp({ courseName: 'Curso', progressTime: '01:23:00' })
    expect(wrapper.text()).toContain('1h 23min')
  })

  it('formata "02:00:00" como "2h"', () => {
    const wrapper = mountComp({ courseName: 'Curso', progressTime: '02:00:00' })
    expect(wrapper.text()).toContain('2h')
  })

  it('retorna null para "00:00:00" — não exibe badge de tempo', () => {
    const wrapper = mountComp({ courseName: 'Curso', progressTime: '00:00:00' })
    // badge de tempo não deve ser renderizado (formattedProgressTime = null)
    expect(wrapper.html()).not.toContain('M12 8v4l3 3')
  })

  it('não exibe badge quando progressTime é null', () => {
    const wrapper = mountComp({ courseName: 'Curso', progressTime: null })
    expect(wrapper.html()).not.toContain('M12 8v4l3 3')
  })

  it('exibe barra de progresso quando totalLessons > 0', () => {
    const wrapper = mountComp({
      courseName: 'Curso',
      totalLessons: 10,
      completedLessons: 5,
      progress: 50,
    })
    expect(wrapper.html()).toContain('50%')
  })
})

describe('LastLesson — capa do curso', () => {
  it('com thumbnailPath mostra a capa', () => {
    const wrapper = mountComp({ courseName: 'Vue', thumbnailPath: 'https://pub/c.png' })
    expect(wrapper.get('[data-testid="course-cover-img"]').attributes('src')).toBe('https://pub/c.png')
  })

  it('sem thumbnailPath não mostra imagem de capa', () => {
    const wrapper = mountComp({ courseName: 'Vue' })
    expect(wrapper.find('[data-testid="course-cover-img"]').exists()).toBe(false)
  })
})
