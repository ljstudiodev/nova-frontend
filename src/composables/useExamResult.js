import { ref } from 'vue'
import examAttemptService from '@/services/examAttempt.service'

/**
 * useExamResult — carrega o resultado a ser exibido em ExamResultView.
 *
 * Caminho rápido: usa `window.history.state.result`, deixado pelo
 * `router.push` de ExamView/ExamSimpleView logo após a submissão — sem
 * chamada de API.
 *
 * Fallback: se o router state não estiver disponível (ex.: página
 * recarregada, `history.state` não sobrevive a isso), busca o resultado via
 * `examAttemptService.show(attemptId)`, usando o `attemptId` da query string.
 * Sem nenhuma das duas fontes, redireciona para `my-courses`.
 *
 * @param {Object} deps
 * @param {Object} deps.route   Instância de `useRoute()`.
 * @param {Object} deps.router  Instância de `useRouter()`.
 */
export function useExamResult({ route, router }) {
  const isLoading = ref(true)
  const result = ref(null)

  const buildResultFromAttempt = (attempt) => ({
    score: attempt.score,
    passed: attempt.passed,
    examName: attempt.exam?.name,
    passingScore: attempt.exam?.passing_score,
    isNodeExam: attempt.exam?.node_id != null,
    courseName: attempt.exam?.course?.name,
    attemptNumber: attempt.attempt_number,
    maxAttempts: attempt.exam?.max_attempts,
  })

  const loadResult = async () => {
    const stateResult = window.history.state?.result ?? null

    if (stateResult) {
      result.value = stateResult
      isLoading.value = false
      return
    }

    const attemptId = route.query.attemptId

    if (!attemptId) {
      router.push({ name: 'my-courses' })
      return
    }

    try {
      const response = await examAttemptService.show(attemptId)
      result.value = buildResultFromAttempt(response?.data ?? response)
    } catch {
      router.push({ name: 'my-courses' })
      return
    }

    isLoading.value = false
  }

  return { isLoading, result, loadResult }
}
