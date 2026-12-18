import examAttemptService from '@/services/examAttempt.service'

const PER_PAGE = 10

/**
 * useExamAttemptsData — busca o histórico de tentativas de prova do usuário
 * logado, para a tela de histórico do aluno.
 *
 * State (attempts, isLoading, error, pagination) vive na view via
 * `useListManager`; refs são injetados pra este composable atualizá-los sem
 * ter uma segunda cópia.
 *
 * @param {Object} deps
 * @param {import('vue').Ref} deps.attempts     Items ref do useListManager.
 * @param {import('vue').Ref} deps.isLoading    Loading flag do useListManager.
 * @param {import('vue').Ref} deps.error        Error message ref.
 * @param {Function}          deps.setPaginationFromMeta  Setter de paginação do useListManager.
 * @param {Object}            deps.authStore    Pinia auth store (fornece user.id).
 * @param {Function}          deps.t            Função de tradução i18n.
 */
export function useExamAttemptsData({ attempts, isLoading, error, setPaginationFromMeta, authStore, t }) {
  const fetchAttempts = async (page = 1) => {
    isLoading.value = true
    error.value = ''
    try {
      // Backend só aceita ordenar por colunas de ExamAttemptListRequest::ORDER_COLUMNS
      // (created_at não está na lista e retorna 422).
      const data = await examAttemptService.listByUser(authStore.user?.id, {
        page,
        perPage: PER_PAGE,
        orderColumn: 'completed_at',
        orderDirection: 'DESC',
      })
      attempts.value = data.data || []
      setPaginationFromMeta(data.meta || {})
    } catch {
      error.value = t('exam_history.error_load')
    } finally {
      isLoading.value = false
    }
  }

  return { fetchAttempts }
}
