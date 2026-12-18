import { computed, ref, watch } from 'vue'
import examService from '@/services/exam.service'

/**
 * useCourseFinalExam — a prova final do curso na tela "Meus Cursos".
 *
 * A prova vem no próprio curso (`GET /courses/{id}` → `exam`, a prova final ATIVA ou `null`), então
 * não há chamada extra para saber QUAL é a prova — `GET /exams/list` é restrito à equipe e dava 403
 * para o aluno. As tentativas do aluno vêm de `GET /exams/{id}` (`examAttempts`), carregadas aqui
 * para saber se ele já foi aprovado ou esgotou as tentativas. Prova de módulo não entra aqui: ela
 * vem em `nodes[].exam` e é aberta pelo módulo.
 *
 * @param {Object} deps
 * @param {import('vue').Ref<?Object>} deps.course  Curso já carregado.
 * @param {Object} deps.router
 * @param {Object} deps.route                       Rota atual (usa `params.id`).
 * @param {Object} [deps.authStore]                 Se informado, só conta as tentativas do usuário logado.
 */
export function useCourseFinalExam({ course, router, route, authStore = null }) {
  const attempts = ref([])

  const finalExam = computed(() => {
    const exam = course.value?.exam
    // Defesa extra: uma prova explicitamente inativa nunca é oferecida ao aluno.
    return exam && exam.id != null && exam.is_active !== false ? exam : null
  })

  const hasFinalExam = computed(() => finalExam.value !== null)

  const passedAttempt = computed(() => attempts.value.find((attempt) => attempt.passed) ?? null)
  const hasPassed = computed(() => passedAttempt.value !== null)
  const attemptsUsed = computed(() => attempts.value.length)
  const maxAttempts = computed(() => finalExam.value?.max_attempts ?? null)
  const attemptsExhausted = computed(
    () => !hasPassed.value && maxAttempts.value != null && attemptsUsed.value >= maxAttempts.value,
  )
  const canTakeFinalExam = computed(() => hasFinalExam.value && !hasPassed.value && !attemptsExhausted.value)

  const loadAttempts = async () => {
    attempts.value = []
    if (!finalExam.value) return
    try {
      const response = await examService.show(finalExam.value.id)
      const all = (response?.data ?? response)?.examAttempts ?? []
      const userId = authStore?.user?.id
      attempts.value = userId != null ? all.filter((attempt) => attempt.user_id === userId) : all
    } catch {
      attempts.value = []
    }
  }

  watch(() => finalExam.value?.id, loadAttempts, { immediate: true })

  const goToFinalExam = () => {
    if (!finalExam.value || !canTakeFinalExam.value) return
    router.push({
      name: 'exam',
      params: { courseId: route.params.id },
      query: { examId: finalExam.value.id },
    })
  }

  return {
    finalExam,
    hasFinalExam,
    canTakeFinalExam,
    goToFinalExam,
    attempts,
    attemptsUsed,
    maxAttempts,
    passedAttempt,
    hasPassed,
    attemptsExhausted,
    loadAttempts,
  }
}
