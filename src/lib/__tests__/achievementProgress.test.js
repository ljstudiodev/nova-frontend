import { describe, it, expect } from 'vitest'
import { metricLabelKey, ruleValueText, progressRules, overallProgress } from '@/lib/achievementProgress'

describe('metricLabelKey', () => {
  it('monta a chave do i18n em minúsculas', () => {
    expect(metricLabelKey('COURSES_COMPLETED')).toBe('achievements_manage.metric_courses_completed')
    expect(metricLabelKey('VIDEO_ACTIVE_DAYS')).toBe('achievements_manage.metric_video_active_days')
  })

  it('exams_min_score da API usa a chave metric_exam_min_score', () => {
    expect(metricLabelKey('EXAMS_MIN_SCORE')).toBe('achievements_manage.metric_exam_min_score')
    expect(metricLabelKey('exams_min_score')).toBe('achievements_manage.metric_exam_min_score')
  })

  it('métrica ausente não quebra', () => {
    expect(metricLabelKey(undefined)).toBe('achievements_manage.metric_')
  })
})

describe('ruleValueText', () => {
  it('mostra atual/meta', () => {
    expect(ruleValueText({ current_value: 3, target_value: 10 })).toBe('3/10')
    expect(ruleValueText({ current_value: 0, target_value: 5 })).toBe('0/5')
  })

  it('nota mínima (current nulo) mostra só a meta', () => {
    expect(ruleValueText({ current_value: null, target_value: 90 })).toBe('90')
  })
})

describe('progressRules', () => {
  it('lista todas as regras, na ordem, com rótulo e valor', () => {
    const rules = progressRules([
      { metric: 'COURSES_COMPLETED', current_value: 1, target_value: 5 },
      { metric: 'EXAMS_PASSED', current_value: 0, target_value: 3 },
      { metric: 'EXAMS_MIN_SCORE', current_value: null, target_value: 90 },
    ])

    expect(rules).toEqual([
      { metric: 'COURSES_COMPLETED', labelKey: 'achievements_manage.metric_courses_completed', text: '1/5' },
      { metric: 'EXAMS_PASSED', labelKey: 'achievements_manage.metric_exams_passed', text: '0/3' },
      { metric: 'EXAMS_MIN_SCORE', labelKey: 'achievements_manage.metric_exam_min_score', text: '90' },
    ])
  })

  it('sem critérios (nível que não é o próximo) devolve lista vazia', () => {
    expect(progressRules([])).toEqual([])
    expect(progressRules()).toEqual([])
  })
})

describe('overallProgress', () => {
  it('é o menor percent entre as regras', () => {
    expect(overallProgress([{ percent: 80 }, { percent: 30 }, { percent: 55 }])).toBe(30)
  })

  it('regras sem percent não entram no cálculo', () => {
    expect(overallProgress([{ percent: 60 }, { percent: null }, {}])).toBe(60)
  })

  it('zero conta como percent válido', () => {
    expect(overallProgress([{ percent: 0 }, { percent: 70 }])).toBe(0)
  })

  it('sem nenhum percent (ou sem critérios) devolve null', () => {
    expect(overallProgress([{ percent: null }, { current_value: null }])).toBeNull()
    expect(overallProgress([])).toBeNull()
    expect(overallProgress()).toBeNull()
  })
})
