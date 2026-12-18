import { describe, it, expect, vi } from 'vitest'
import { ref } from 'vue'
import { mount } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import AchievementProgress from '@/components/achievements/AchievementProgress.vue'

vi.mock('@/composables/useTenantColors', () => ({
  useTenantColors: vi.fn(() => ({ primaryColor: ref('#112233') })),
}))

const i18n = createI18n({
  legacy: false,
  locale: 'pt',
  messages: {
    pt: {
      achievements_manage: {
        metric_courses_completed: 'Cursos concluídos',
        metric_exams_passed: 'Exames aprovados',
        metric_exam_min_score: 'Nota mínima em exame',
        metric_video_active_days: 'Dias com vídeo assistido',
      },
    },
  },
})

const mountProgress = (criteria) => mount(AchievementProgress, { props: { criteria }, global: { plugins: [i18n] } })

describe('AchievementProgress', () => {
  it('sem critérios não renderiza nada (nível que não é o próximo)', () => {
    expect(mountProgress([]).find('[data-testid="achievement-progress"]').exists()).toBe(false)
  })

  it('sem a prop usa lista vazia', () => {
    const wrapper = mount(AchievementProgress, { global: { plugins: [i18n] } })
    expect(wrapper.find('[data-testid="achievement-progress"]').exists()).toBe(false)
  })

  it('lista as 2 regras com rótulo e atual/meta', () => {
    const wrapper = mountProgress([
      { metric: 'COURSES_COMPLETED', current_value: 2, target_value: 5, percent: 40 },
      { metric: 'EXAMS_PASSED', current_value: 1, target_value: 3, percent: 33 },
    ])

    const rules = wrapper.findAll('[data-testid="achievement-rule"]')
    expect(rules).toHaveLength(2)
    expect(rules[0].text()).toContain('Cursos concluídos')
    expect(rules[0].text()).toContain('2/5')
    expect(rules[1].text()).toContain('Exames aprovados')
    expect(rules[1].text()).toContain('1/3')
  })

  it('lista as 3 regras', () => {
    const wrapper = mountProgress([
      { metric: 'COURSES_COMPLETED', current_value: 2, target_value: 5, percent: 40 },
      { metric: 'EXAMS_PASSED', current_value: 1, target_value: 3, percent: 33 },
      { metric: 'VIDEO_ACTIVE_DAYS', current_value: 4, target_value: 10, percent: 40 },
    ])

    expect(wrapper.findAll('[data-testid="achievement-rule"]')).toHaveLength(3)
    expect(wrapper.text()).toContain('Dias com vídeo assistido')
  })

  it('exams_min_score mostra só a meta, com o rótulo da nota mínima', () => {
    const wrapper = mountProgress([{ metric: 'EXAMS_MIN_SCORE', current_value: null, target_value: 90, percent: null }])

    const rule = wrapper.find('[data-testid="achievement-rule"]')
    expect(rule.text()).toContain('Nota mínima em exame')
    expect(rule.text()).toContain('90')
    expect(rule.text()).not.toContain('/')
  })

  it('progresso geral é o menor percent e vai na barra', () => {
    const wrapper = mountProgress([
      { metric: 'COURSES_COMPLETED', current_value: 4, target_value: 5, percent: 80 },
      { metric: 'EXAMS_PASSED', current_value: 1, target_value: 3, percent: 33 },
    ])

    const bar = wrapper.find('[role="progressbar"]')
    expect(bar.attributes('aria-valuenow')).toBe('33')
    expect(wrapper.find('[data-testid="achievement-overall"]').text()).toContain('33%')
    expect(bar.find('div').attributes('style')).toContain('width: 33%')
  })

  it('progresso geral some quando nenhuma regra tem percent, mas as regras continuam', () => {
    const wrapper = mountProgress([{ metric: 'EXAMS_MIN_SCORE', current_value: null, target_value: 90, percent: null }])

    expect(wrapper.find('[data-testid="achievement-overall"]').exists()).toBe(false)
    expect(wrapper.findAll('[data-testid="achievement-rule"]')).toHaveLength(1)
  })

  it('regra sem percent não entra no cálculo do geral', () => {
    const wrapper = mountProgress([
      { metric: 'COURSES_COMPLETED', current_value: 3, target_value: 5, percent: 60 },
      { metric: 'EXAMS_MIN_SCORE', current_value: null, target_value: 90, percent: null },
    ])

    expect(wrapper.find('[role="progressbar"]').attributes('aria-valuenow')).toBe('60')
  })
})
