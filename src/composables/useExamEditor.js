import { ref } from 'vue'
import examService from '@/services/exam.service'
import examQuestionService from '@/services/examQuestion.service'

/**
 * useExamEditor — manages all state and logic for ExamEditView.
 *
 * Owns two related domains:
 *   1. Exam form  (examData, errors, load/save exam)
 *   2. Question form  (questions list, inline create/delete question)
 *
 * examId is always present here — creation lives in useExamWizard/ExamCreateView.
 *
 * @param {Object} deps
 * @param {import('vue').Ref}     deps.courseId   Read-only computed ref for the course id.
 * @param {import('vue').Ref}     deps.examId     Ref for the exam id being edited.
 * @param {Object}                deps.authStore  Auth Pinia store (provides user.id).
 * @param {Object}                deps.toast      useToast instance (success / error / warning).
 */
export function useExamEditor({ courseId, examId, authStore, toast }) {
  // ─── Exam state ───────────────────────────────────────────────────────────
  const isLoading = ref(false)
  const isSaving = ref(false)
  const loadError = ref(null)
  const errors = ref({})

  const examData = ref({
    name: '',
    description: '',
    duration_minutes: null,
    passing_score: null,
    max_attempts: null,
    is_active: false,
  })

  // ─── Question-list state ──────────────────────────────────────────────────
  const questions = ref([])
  const showQuestionForm = ref(false)
  const isCreatingQuestion = ref(false)
  const qErrors = ref({})

  const _initialQuestionForm = () => ({
    question: '',
    question_type: '',
    score: null,
    options: ['', ''],
    correct_answer_multiple: [],
    correct_answer_simple: null,
  })

  const questionForm = ref(_initialQuestionForm())

  // ─── Helpers ──────────────────────────────────────────────────────────────
  // Só multiple_choice e simple_choice existem no backend (App\Enums\QuestionTypes).
  const questionTypeLabel = (type) => {
    const labels = {
      multiple_choice: 'Múltipla escolha',
      simple_choice: 'Escolha simples',
    }
    return labels[type] || type
  }

  const onQuestionTypeChange = () => {
    questionForm.value.correct_answer_multiple = []
    questionForm.value.correct_answer_simple = null
    if (questionForm.value.options.length < 2) {
      questionForm.value.options = ['', '']
    }
    qErrors.value = {}
  }

  const addOption = () => {
    questionForm.value.options.push('')
  }

  const removeOption = (idx) => {
    if (questionForm.value.options.length <= 2) return
    questionForm.value.options.splice(idx, 1)
    questionForm.value.correct_answer_multiple = questionForm.value.correct_answer_multiple
      .filter((i) => i !== idx)
      .map((i) => (i > idx ? i - 1 : i))
    if (questionForm.value.correct_answer_simple === idx) {
      questionForm.value.correct_answer_simple = null
    } else if (
      questionForm.value.correct_answer_simple !== null &&
      questionForm.value.correct_answer_simple > idx
    ) {
      questionForm.value.correct_answer_simple -= 1
    }
  }

  const resetQuestionForm = () => {
    questionForm.value = _initialQuestionForm()
    qErrors.value = {}
  }

  const cancelQuestionForm = () => {
    showQuestionForm.value = false
    resetQuestionForm()
  }

  // ─── Question payload builder ─────────────────────────────────────────────
  // Opções em branco (deixadas sem preencher) nunca são enviadas — o backend
  // rejeita valor vazio dentro de "options".
  const _filledOptions = (options) => {
    const trimmed = [...options]
    while (trimmed.length > 0 && !trimmed[trimmed.length - 1].trim()) {
      trimmed.pop()
    }
    return trimmed
  }

  const buildQuestionPayload = () => {
    const form = questionForm.value
    const optionsObj = {}
    _filledOptions(form.options).forEach((opt, idx) => {
      optionsObj[idx] = opt
    })

    return {
      exam_id: parseInt(examId.value),
      question: form.question,
      question_type: form.question_type,
      score: parseFloat(form.score),
      // Objeto/array de verdade — o backend valida com a regra "array" e
      // rejeita string JSON (era o bug: JSON.stringify aqui mandava string).
      options: optionsObj,
      correct_answer:
        form.question_type === 'multiple_choice'
          ? form.correct_answer_multiple
          : form.correct_answer_simple,
    }
  }

  // ─── Validation ───────────────────────────────────────────────────────────
  const validateExamForm = () => {
    errors.value = {}
    if (!examData.value.name?.trim()) {
      errors.value.name = 'O nome é obrigatório.'
    }
    if (!examData.value.description?.trim()) {
      errors.value.description = 'A descrição é obrigatória.'
    }
    if (!examData.value.duration_minutes) {
      errors.value.duration_minutes = 'A duração é obrigatória.'
    }
    if (examData.value.passing_score === null || examData.value.passing_score === '') {
      errors.value.passing_score = 'A nota mínima é obrigatória.'
    }
    if (!examData.value.max_attempts) {
      errors.value.max_attempts = 'O número de tentativas é obrigatório.'
    }
    return Object.keys(errors.value).length === 0
  }

  const validateQuestionForm = () => {
    qErrors.value = {}
    const form = questionForm.value

    if (!form.question.trim()) {
      qErrors.value.question = 'O enunciado é obrigatório.'
    }
    if (!form.question_type) {
      qErrors.value.question_type = 'O tipo de questão é obrigatório.'
    }
    if (!form.score && form.score !== 0) {
      qErrors.value.score = 'A pontuação é obrigatória.'
    }

    const nonEmpty = form.options.filter((o) => o.trim() !== '')
    if (nonEmpty.length < 2) {
      qErrors.value.options = 'Adicione ao menos 2 opções preenchidas.'
    }
    if (form.question_type === 'multiple_choice' && form.correct_answer_multiple.length === 0) {
      qErrors.value.correct_answer = 'Selecione ao menos uma resposta correta.'
    }
    if (form.question_type === 'simple_choice' && form.correct_answer_simple === null) {
      qErrors.value.correct_answer = 'Selecione a resposta correta.'
    }

    return Object.keys(qErrors.value).length === 0
  }

  // ─── API: questions ───────────────────────────────────────────────────────
  const loadQuestions = async () => {
    try {
      const response = await examQuestionService.listByExam(examId.value)
      questions.value = response.data || response || []
    } catch {
      toast.error('Erro ao carregar perguntas.')
    }
  }

  const createQuestion = async () => {
    if (!validateQuestionForm()) return

    isCreatingQuestion.value = true
    try {
      const payload = buildQuestionPayload()
      const response = await examQuestionService.create(payload)
      const newQuestion = response.data || response
      questions.value.push(newQuestion)
      resetQuestionForm()
      showQuestionForm.value = false
      toast.success('Pergunta adicionada com sucesso!')
    } catch (err) {
      toast.error(err.response?.data?.message || 'Erro ao criar pergunta.')
    } finally {
      isCreatingQuestion.value = false
    }
  }

  const deleteQuestion = async (id) => {
    if (!confirm('Deseja remover esta pergunta?')) return
    try {
      await examQuestionService.delete(id)
      questions.value = questions.value.filter((q) => q.id !== id)
      toast.success('Pergunta removida.')
    } catch {
      toast.error('Erro ao remover pergunta.')
    }
  }

  // ─── API: exam ────────────────────────────────────────────────────────────
  const loadExam = async () => {
    isLoading.value = true
    try {
      const response = await examService.show(examId.value)
      const exam = response.data || response
      examData.value = {
        name: exam.name || '',
        description: exam.description || '',
        duration_minutes: exam.duration_minutes || null,
        passing_score: exam.passing_score || null,
        max_attempts: exam.max_attempts || null,
        is_active: !!exam.is_active,
      }
      await loadQuestions()
    } catch {
      loadError.value = 'Erro ao carregar prova.'
    } finally {
      isLoading.value = false
    }
  }

  const saveExam = async () => {
    if (!validateExamForm()) {
      toast.warning('Preencha todos os campos obrigatórios.')
      return
    }

    isSaving.value = true
    try {
      const payload = {
        name: examData.value.name,
        description: examData.value.description,
        // `course_id` não vai no update — o ExamUpdateRequest o proíbe (regra `missing`).
        created_by: authStore.user?.id,
        duration_minutes: parseInt(examData.value.duration_minutes),
        passing_score: parseFloat(examData.value.passing_score),
        max_attempts: parseInt(examData.value.max_attempts),
        is_active: examData.value.is_active,
      }

      await examService.update(examId.value, payload)
      toast.success('Prova atualizada com sucesso!')
    } catch (err) {
      toast.error(err.response?.data?.message || 'Erro ao salvar prova.')
      if (err.response?.data?.errors) {
        errors.value = { ...errors.value, ...err.response.data.errors }
      }
    } finally {
      isSaving.value = false
    }
  }

  return {
    // ── Exam ──
    examData,
    errors,
    isLoading,
    isSaving,
    loadError,
    validateExamForm,
    loadExam,
    saveExam,
    // ── Questions ──
    questions,
    showQuestionForm,
    isCreatingQuestion,
    qErrors,
    questionForm,
    questionTypeLabel,
    onQuestionTypeChange,
    addOption,
    removeOption,
    resetQuestionForm,
    cancelQuestionForm,
    buildQuestionPayload,
    validateQuestionForm,
    loadQuestions,
    createQuestion,
    deleteQuestion,
  }
}
