/**
 * Progresso de uma conquista a partir de `criteria[]` (ver `buildCatalog`).
 *
 * A conquista só é concedida quando TODOS os critérios são atendidos, por isso o card lista
 * todas as regras do próximo nível e o progresso geral é o do critério mais atrasado.
 */

/** A API manda `exams_min_score`; o i18n das métricas usa `metric_exam_min_score`. */
const METRIC_KEY_ALIASES = { exams_min_score: 'exam_min_score' }

/** Chave i18n do rótulo da métrica (`COURSES_COMPLETED` → `achievements_manage.metric_courses_completed`). */
export function metricLabelKey(metric) {
  const key = String(metric ?? '').toLowerCase()
  return `achievements_manage.metric_${METRIC_KEY_ALIASES[key] ?? key}`
}

/** Atual/meta de uma regra; sem contagem (nota mínima: `current_value` nulo) mostra só a meta. */
export function ruleValueText(criterion) {
  if (criterion.current_value == null) return String(criterion.target_value)
  return `${criterion.current_value}/${criterion.target_value}`
}

/** Regras para exibir: rótulo da métrica e valor, na ordem recebida. */
export function progressRules(criteria = []) {
  return criteria.map((criterion) => ({
    metric: criterion.metric,
    labelKey: metricLabelKey(criterion.metric),
    text: ruleValueText(criterion),
  }))
}

/**
 * Progresso geral (0–100): o menor `percent` entre as regras que têm `percent`, já que a conquista só sai
 * quando todas chegam a 100. Regras sem `percent` não entram; se nenhuma tem, devolve `null` (sem indicador).
 */
export function overallProgress(criteria = []) {
  const percents = criteria.map((criterion) => criterion.percent).filter((percent) => typeof percent === 'number')
  if (percents.length === 0) return null
  return Math.min(...percents)
}
