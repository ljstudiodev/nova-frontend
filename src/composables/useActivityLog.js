import activityService from '@/services/activity.service'

export const ACTIVITY_TYPES = ['CREATE', 'UPDATE', 'DELETE']

const PER_PAGE = 20

const TYPE_BADGE_CLASSES = {
  CREATE: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400',
  UPDATE: 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400',
  DELETE: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400',
}
const DEFAULT_BADGE_CLASSES = 'bg-zinc-100 text-zinc-800 dark:bg-zinc-700 dark:text-zinc-300'

/**
 * Formata segundos como "m:ss" (ex.: 125 → "2:05"). Valor inválido vira "0:00".
 * @param {number|string} seconds
 */
export const formatDuration = (seconds) => {
  const total = Math.max(Math.floor(Number(seconds)) || 0, 0)
  const minutes = Math.floor(total / 60)
  return `${minutes}:${String(total % 60).padStart(2, '0')}`
}

/**
 * De onde a atividade vem, a partir da relação que o backend preenche:
 * 'exam' (exam_attempt), 'lesson' (user_progress) ou 'payment'; null se nenhuma.
 * @param {Object} activity
 * @returns {'exam'|'lesson'|'payment'|null}
 */
export const activitySource = (activity) => {
  if (activity?.exam_attempt) return 'exam'
  if (activity?.user_progress) return 'lesson'
  if (activity?.payment) return 'payment'
  return null
}

/**
 * Helpers de exibição de uma atividade, compartilhados pelo log e pelo
 * monitoramento: rótulo da ação (criação/atualização/exclusão), cor do selo,
 * a origem (pagamento, aula ou prova) e o "contexto" da atividade.
 *
 * @param {Function} t  Função de tradução do vue-i18n.
 */
export function useActivityDisplay(t) {
  const typeLabel = (type) => (ACTIVITY_TYPES.includes(type) ? t(`activity.types.${type}`) : type)

  const typeBadgeClass = (type) => TYPE_BADGE_CLASSES[type] ?? DEFAULT_BADGE_CLASSES

  const sourceLabel = (activity) => t(`activity.sources.${activitySource(activity) ?? 'none'}`)

  const describeActivity = (activity) => {
    if (activity.exam_attempt) {
      return t('activity.ref_exam', {
        id: activity.exam_attempt.id,
        score: activity.exam_attempt.score,
      })
    }
    if (activity.user_progress) {
      return t('activity.ref_lesson', {
        id: activity.user_progress.lesson_id,
        time: formatDuration(activity.user_progress.progress_time),
      })
    }
    if (activity.payment) {
      return t('activity.ref_payment', {
        id: activity.payment.transaction_id,
        method: activity.payment.payment_method,
        status: activity.payment.status,
      })
    }
    return t('activity.ref_none')
  }

  return { typeLabel, typeBadgeClass, sourceLabel, describeActivity }
}

/**
 * useActivityLog — carrega o log de atividades pra LogsView.
 *
 * State (items, loading, error, filtros, paginação) vive na view via
 * `useListManager`; os refs são injetados aqui pra este composable atualizá-los
 * sem manter uma segunda cópia.
 *
 * Como o backend não ordena por data (ver `activityService.list`), a lista
 * chega da mais antiga pra mais nova. Pra o log abrir no que interessa, a
 * primeira carga vai direto pra ÚLTIMA página e cada página é exibida do mais
 * novo pro mais antigo; "página anterior" leva a atividades mais velhas.
 *
 * @param {Object} deps
 * @param {import('vue').Ref} deps.items        Items ref do useListManager.
 * @param {import('vue').Ref} deps.isLoading    Loading flag do useListManager.
 * @param {import('vue').Ref} deps.error        Error message ref.
 * @param {import('vue').Ref} deps.filters      Filtros ({ activity_type, ip_address }).
 * @param {Function}          deps.setPaginationFromMeta  Setter de paginação do useListManager.
 * @param {Function}          deps.t            Função de tradução do vue-i18n.
 */
export function useActivityLog({ items, isLoading, error, filters, setPaginationFromMeta, t }) {
  const buildParams = (page) => {
    const params = { page, perPage: PER_PAGE }
    if (filters.value.activity_type) params.activity_type = filters.value.activity_type
    const ip = filters.value.ip_address?.trim()
    if (ip) params.ip_address = ip
    return params
  }

  /**
   * Carrega uma página. Sem `page`, abre na mais recente (última página).
   * @param {number} [page]
   */
  const loadActivities = async (page) => {
    isLoading.value = true
    error.value = ''
    try {
      let response = await activityService.list(buildParams(page ?? 1))

      const lastPage = response.meta?.last_page ?? 1
      if (page === undefined && lastPage > 1) {
        response = await activityService.list(buildParams(lastPage))
      }

      items.value = [...(response.data || [])].reverse()
      setPaginationFromMeta(response.meta || {})
    } catch (err) {
      items.value = []
      // O backend valida o IP (422); qualquer outra falha é genérica.
      const status = err?.response?.status ?? err?.status
      error.value = t(status === 422 ? 'activity.logs.error_filter' : 'activity.logs.error_load')
    } finally {
      isLoading.value = false
    }
  }

  return { loadActivities, ...useActivityDisplay(t) }
}
