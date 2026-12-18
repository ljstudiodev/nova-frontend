import { ref, computed } from 'vue'
import examService from '@/services/exam.service'
import examQuestionService from '@/services/examQuestion.service'
import examAttemptService from '@/services/examAttempt.service'
import { emitAchievementTrigger } from '@/lib/achievementEvents'

/**
 * useExamSession — estado e lógica compartilhada para ExamView e ExamSimpleView.
 *
 * Carrega prova e perguntas da API real, calcula pontuação e persiste a
 * tentativa via ExamAttemptService ao submeter.
 *
 * @param {Object} deps
 * @param {boolean}  deps.isFinalExam  true = prova final de curso (muda mensagem de confirmação).
 * @param {Object}   deps.authStore    Pinia auth store (fornece user.id).
 * @param {Object}   deps.router       Vue Router instance.
 * @param {Function} deps.t            Função de tradução i18n.
 */
export function useExamSession({ isFinalExam = false, authStore, router, t }) {
  // ─── Estado ───────────────────────────────────────────────────────────────
  const isLoading = ref(true)
  const isSubmitting = ref(false)
  const submitError = ref(null)
  const loadError = ref(null)
  const exam = ref(null)
  const questions = ref([])
  const answers = ref({})
  const currentQuestionIndex = ref(0)
  const showConfirmModal = ref(false)
  const startedAt = ref(null)

  // ─── Computed ─────────────────────────────────────────────────────────────
  const currentQuestion = computed(() => questions.value[currentQuestionIndex.value])

  const answeredQuestions = computed(() =>
    questions.value
      .map((q, i) => (answers.value[q.id] != null ? i + 1 : null))
      .filter((i) => i !== null),
  )

  const answeredCount = computed(() =>
    Object.keys(answers.value).filter((k) => answers.value[k] != null).length,
  )

  const allQuestionsAnswered = computed(
    () => answeredCount.value === questions.value.length && questions.value.length > 0,
  )

  const confirmMessage = computed(() =>
    isFinalExam ? t('exam.confirm_final') : t('exam.confirm_regular'),
  )

  // ─── Parse helpers ────────────────────────────────────────────────────────

  /** Decodifica JSON, inclusive o "duplamente codificado" que existe nos dados antigos ("\"[...]\""). */
  const decodeJson = (value) => {
    let decoded = value
    for (let i = 0; i < 2 && typeof decoded === 'string'; i++) {
      try {
        decoded = JSON.parse(decoded)
      } catch {
        return null
      }
    }
    return decoded
  }

  /**
   * Converte as opções (JSON em texto, ou já array/objeto) em `[{id, text}, ...]`.
   * `{"0":"A","1":"B"}` e `["A","B"]` viram o mesmo: id = índice/chave numérica.
   */
  const parseOptions = (rawOptions) => {
    if (!rawOptions) return []
    const decoded = typeof rawOptions === 'string' ? decodeJson(rawOptions) : rawOptions
    if (Array.isArray(decoded)) return decoded.map((text, index) => ({ id: index, text }))
    if (decoded && typeof decoded === 'object') {
      return Object.entries(decoded).map(([key, text], index) => ({
        id: Number.isNaN(parseInt(key)) ? index : parseInt(key),
        text,
      }))
    }
    return []
  }

  const parseCorrectAnswer = (correctAnswerJson) => {
    try {
      return JSON.parse(correctAnswerJson)
    } catch {
      return null
    }
  }

  // ─── Cálculo de pontuação ─────────────────────────────────────────────────
  const calculateScore = () => {
    if (!questions.value.length) return 0

    let totalPoints = 0
    let earnedPoints = 0

    questions.value.forEach((q) => {
      const pts = parseFloat(q.score) || 1
      totalPoints += pts
      const userAnswer = answers.value[q.id]
      const correct = parseCorrectAnswer(q.correct_answer)

      if (q.question_type === 'simple_choice') {
        // correct_answer = número (índice)
        if (userAnswer === correct) earnedPoints += pts
      } else if (q.question_type === 'multiple_choice') {
        // correct_answer = array de índices; userAnswer = array de índices
        if (
          Array.isArray(userAnswer) &&
          Array.isArray(correct) &&
          userAnswer.length === correct.length &&
          [...userAnswer].sort().join(',') === [...correct].sort().join(',')
        ) {
          earnedPoints += pts
        }
      }
      // essay: sem correção automática
    })

    return totalPoints === 0 ? 0 : Math.round((earnedPoints / totalPoints) * 100)
  }

  // ─── Navegação entre questões ─────────────────────────────────────────────
  const nextQuestion = () => {
    if (currentQuestionIndex.value < questions.value.length - 1) {
      currentQuestionIndex.value++
    }
  }

  const previousQuestion = () => {
    if (currentQuestionIndex.value > 0) {
      currentQuestionIndex.value--
    }
  }

  // ─── Submissão ────────────────────────────────────────────────────────────
  const submitExam = () => {
    showConfirmModal.value = true
  }

  /**
   * Confirma a submissão: envia as respostas e usa o resultado que o SERVIDOR calcula.
   *
   * A correção é do backend (`POST /exam-attempts/create` recusa `score`, `passed` e `attempt_number`):
   * o aluno nem recebe a resposta certa, e uma nota calculada no navegador não valeria. Se o envio
   * falhar, a prova NÃO navega para um resultado inventado: `submitError` é preenchido e o aluno pode tentar de novo.
   *
   * @param {Function}              onNavigate  Recebe `result` = { score, passed, examId, examName, passingScore, totalQuestions, attemptId }
   * @param {import('vue').Ref|null} [timerRef] Ref do ExamTimer; chama stopTimer() se presente.
   * @returns {Promise<boolean>} true se a tentativa foi registrada.
   */
  const confirmSubmit = async (onNavigate, timerRef = null) => {
    showConfirmModal.value = false
    if (timerRef?.value?.stopTimer) timerRef.value.stopTimer()

    isSubmitting.value = true
    submitError.value = null

    try {
      const created = await examAttemptService.create({
        exam_id: exam.value.id,
        answers: JSON.stringify(answers.value),
        started_at: startedAt.value,
        completed_at: new Date().toISOString(),
      })
      const attempt = created?.data ?? created
      emitAchievementTrigger()

      onNavigate({
        score: attempt.score,
        passed: Boolean(attempt.passed),
        examId: exam.value?.id,
        examName: exam.value?.name,
        passingScore: exam.value?.passing_score,
        totalQuestions: questions.value.length,
        isNodeExam: exam.value?.node_id != null,
        courseName: exam.value?.course?.name,
        attemptNumber: attempt.attempt_number,
        maxAttempts: exam.value?.max_attempts,
        // Necessário pra ExamResultView recuperar o resultado via API se a página for recarregada.
        attemptId: attempt.id,
      })
      return true
    } catch {
      submitError.value = t('exam.submit_error')
      return false
    } finally {
      isSubmitting.value = false
    }
  }

  // ─── Inicialização ────────────────────────────────────────────────────────
  /**
   * Carrega a prova e suas perguntas da API.
   * Retorna false e redireciona para `/` se não encontrar.
   *
   * @param {string|number} examId
   * @returns {Promise<boolean>}
   */
  const initExam = async (examId) => {
    if (!examId) {
      router.push({ name: 'home' })
      return false
    }

    isLoading.value = true
    loadError.value = null
    startedAt.value = new Date().toISOString()

    try {
      const examResponse = await examService.show(examId)
      exam.value = examResponse.data || examResponse

      // O GET /exams/{id} já traz as questões (`examQuestion`; para o aluno, sem a resposta certa).
      // exam-questions/list é 403 para o Student, então só é usado se a prova vier sem elas.
      let rawQuestions = exam.value.examQuestion
      if (!Array.isArray(rawQuestions)) {
        const questionsResponse = await examQuestionService.listByExam(examId)
        rawQuestions = questionsResponse.data || questionsResponse || []
      }

      questions.value = rawQuestions.map((q) => ({
        ...q,
        options: parseOptions(q.options),
      }))

      questions.value.forEach((q) => {
        answers.value[q.id] = null
      })

      isLoading.value = false
      return true
    } catch {
      loadError.value = 'Erro ao carregar prova.'
      isLoading.value = false
      router.push({ name: 'home' })
      return false
    }
  }

  return {
    isLoading,
    isSubmitting,
    submitError,
    loadError,
    exam,
    questions,
    answers,
    currentQuestionIndex,
    showConfirmModal,
    currentQuestion,
    answeredQuestions,
    answeredCount,
    allQuestionsAnswered,
    confirmMessage,
    nextQuestion,
    previousQuestion,
    submitExam,
    confirmSubmit,
    initExam,
    calculateScore,
  }
}
