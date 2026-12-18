import { ref, watch } from 'vue'
import { useAuthStore } from '@/stores/auth.store'
import examService from '@/services/exam.service'
import examQuestionService from '@/services/examQuestion.service'

/**
 * useExamWizard — orchestrates the guided "create final exam" flow (ExamCreateView).
 *
 * Steps 1–2 (Informações/Configurações) stay client-side until the user
 * advances past step 2 — at that point the exam is actually persisted (create
 * on the first pass, update on any later pass back through step 2), exactly
 * like useNodeExamModal's "Informações → Perguntas" flow. That gives step 3 a
 * real examId, so each question there is saved immediately against the exam
 * (same create/delete-on-the-fly behaviour as node exams), instead of being
 * accumulated client-side and sent in one final payload.
 *
 * The exam is always created inactive (is_active: false) — step 4 is the only
 * place in the wizard that can flip it to active, right before leaving.
 *
 * The examId and current step are mirrored to the route query (like
 * useCourseWizard) so the flow survives a refresh once the exam is real —
 * before that (steps 1–2, pre-creation), nothing is persisted yet, so a
 * refresh there just restarts the form, same as the course wizard.
 *
 * @param {Object} deps
 * @param {import('vue').Ref} deps.courseId  Course id the exam belongs to.
 * @param {Object}            deps.router    Vue Router instance.
 * @param {Object}            deps.route     Current route (reactive).
 * @param {Object}            deps.toast     useToast instance (success / error).
 */
export function useExamWizard({ courseId, router, route, toast }) {
  const authStore = useAuthStore()

  const totalSteps = 4
  const currentStep = ref(1)
  const examId = ref(route.query.examId ? String(route.query.examId) : null)
  const isSaving = ref(false)
  const isLoadingExam = ref(false)
  const loadError = ref(false)
  const errors = ref({})

  const form = ref({
    name: '',
    description: '',
    duration_minutes: null,
    passing_score: null,
    max_attempts: null,
    is_active: false,
  })

  // ─── Etapa 1 — Informações ────────────────────────────────────────────────
  const validateInfoStep = () => {
    errors.value = {}
    if (!form.value.name?.trim()) {
      errors.value.name = 'O nome é obrigatório.'
    }
    if (!form.value.description?.trim()) {
      errors.value.description = 'A descrição é obrigatória.'
    }
    return Object.keys(errors.value).length === 0
  }

  // ─── Etapa 2 — Configurações ──────────────────────────────────────────────
  const validateConfigStep = () => {
    errors.value = {}
    if (!form.value.duration_minutes) {
      errors.value.duration_minutes = 'A duração é obrigatória.'
    }
    if (form.value.passing_score === null || form.value.passing_score === '') {
      errors.value.passing_score = 'A nota mínima é obrigatória.'
    }
    if (!form.value.max_attempts) {
      errors.value.max_attempts = 'O número de tentativas é obrigatório.'
    }
    return Object.keys(errors.value).length === 0
  }

  // ─── Etapa 3 — Perguntas ──────────────────────────────────────────────────
  // Mesmo mini-wizard visual do useNodeExamModal: escolher o tipo (cards com
  // ícone) antes de preencher os detalhes, opções reveladas incrementalmente,
  // e a resposta certa marcada na própria linha da opção.
  const questions = ref([])
  const showQuestionForm = ref(false)
  // 1 = escolher o tipo, 2 = preencher os detalhes.
  const questionStep = ref(1)
  const isCreatingQuestion = ref(false)
  const editingQuestionId = ref(null)
  const qErrors = ref({})

  const _initialQuestionForm = () => ({
    question: '',
    question_type: '',
    score: null,
    options: [''],
    correct_answer_multiple: [],
    correct_answer_simple: null,
  })

  const questionForm = ref(_initialQuestionForm())

  // Revela uma opção de cada vez: assim que a última visível é preenchida,
  // aparece a próxima em branco automaticamente (até um teto razoável).
  const MAX_OPTIONS = 10
  watch(
    () => questionForm.value.options,
    (opts) => {
      if (!opts.length || opts.length >= MAX_OPTIONS) return
      const last = opts[opts.length - 1]
      if (last?.trim()) opts.push('')
    },
    { deep: true },
  )

  // Nomes pensados pra não confundir: "múltipla escolha" no uso comum já
  // significa escolher 1 entre várias opções — por isso "Escolha Única" (radio)
  // vs. "Múltiplas Respostas" (checkbox, mais de uma pode estar certa).
  const questionTypeLabel = (type) =>
    (
      {
        simple_choice: 'Escolha Única',
        multiple_choice: 'Múltiplas Respostas',
      }[type] || type
    )

  const onQuestionTypeChange = () => {
    questionForm.value.correct_answer_multiple = []
    questionForm.value.correct_answer_simple = null
    if (questionForm.value.options.length < 1) {
      questionForm.value.options = ['']
    }
    qErrors.value = {}
  }

  // Só marca o tipo — o avanço pra etapa de detalhes é feito pelo botão
  // "Continuar" (mesmo padrão do wizard de curso: seleciona, depois confirma).
  const selectQuestionType = (type) => {
    if (questionForm.value.question_type !== type) {
      questionForm.value.question_type = type
      onQuestionTypeChange()
    }
  }

  const goToQuestionDetails = () => {
    if (!questionForm.value.question_type) return
    questionStep.value = 2
  }

  const goBackToQuestionType = () => {
    questionStep.value = 1
  }

  const startCreateQuestion = () => {
    resetQuestionForm()
    editingQuestionId.value = null
    questionStep.value = 1
    showQuestionForm.value = true
  }

  const removeOption = (idx) => {
    if (questionForm.value.options.length <= 1) return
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

  // Marcar a resposta certa acontece na própria linha da opção (radio/checkbox
  // ao lado do texto) — sem uma segunda lista repetindo as mesmas opções.
  const isOptionCorrect = (idx) =>
    questionForm.value.question_type === 'multiple_choice'
      ? questionForm.value.correct_answer_multiple.includes(idx)
      : questionForm.value.correct_answer_simple === idx

  const toggleCorrectOption = (idx) => {
    if (questionForm.value.question_type === 'multiple_choice') {
      const i = questionForm.value.correct_answer_multiple.indexOf(idx)
      if (i === -1) questionForm.value.correct_answer_multiple.push(idx)
      else questionForm.value.correct_answer_multiple.splice(i, 1)
    } else {
      questionForm.value.correct_answer_simple = idx
    }
  }

  const resetQuestionForm = () => {
    questionForm.value = _initialQuestionForm()
    qErrors.value = {}
  }

  const cancelQuestionForm = () => {
    showQuestionForm.value = false
    editingQuestionId.value = null
    questionStep.value = 1
    resetQuestionForm()
  }

  /**
   * Deserializa um campo que pode chegar como string JSON (da API que devolve
   * texto) ou já parseado (axios desserializou o JSON da resposta).
   */
  const _deserialize = (value) => {
    if (value === null || value === undefined) return null
    if (typeof value === 'string') {
      try {
        return JSON.parse(value)
      } catch {
        return null
      }
    }
    return value
  }

  /** Converte qualquer formato de opções em array de strings.
   *  Trata string simples (1×) e string double-encoded (2×) que o backend pode devolver. */
  const _parseOptions = (raw) => {
    let parsed = _deserialize(raw)
    if (typeof parsed === 'string') parsed = _deserialize(parsed)
    if (Array.isArray(parsed)) return parsed
    if (parsed && typeof parsed === 'object') return Object.values(parsed)
    return []
  }

  const startEditQuestion = (q) => {
    const opts = _parseOptions(q.options)

    let correctMultiple = []
    let correctSimple = null

    const answer = _deserialize(q.correct_answer)
    if (answer !== null) {
      if (q.question_type === 'multiple_choice') {
        correctMultiple = Array.isArray(answer) ? answer : []
      } else if (q.question_type === 'simple_choice') {
        const numericAnswer = typeof answer === 'number' ? answer : Number(answer)
        correctSimple = Number.isNaN(numericAnswer) ? null : numericAnswer
      }
    }

    questionForm.value = {
      question: q.question || '',
      question_type: q.question_type || '',
      score: q.score ?? null,
      options: opts.length >= 1 ? opts : [''],
      correct_answer_multiple: correctMultiple,
      correct_answer_simple: correctSimple,
    }
    qErrors.value = {}
    editingQuestionId.value = q.id
    // O tipo já é conhecido ao editar — pula direto pros detalhes.
    questionStep.value = 2
    showQuestionForm.value = true
  }

  // A revelação incremental sempre deixa uma opção vazia no fim (pra mostrar
  // o próximo campo) — ela nunca é enviada: o backend rejeita valor vazio
  // dentro de "options", e ninguém consegue marcá-la como correta mesmo
  // (o seletor fica desabilitado enquanto está vazia).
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
      options: optionsObj,
      correct_answer:
        form.question_type === 'multiple_choice'
          ? form.correct_answer_multiple
          : form.correct_answer_simple,
    }
  }

  const validateQuestionForm = () => {
    qErrors.value = {}
    const f = questionForm.value

    if (!f.question.trim()) qErrors.value.question = 'Obrigatório.'
    if (!f.question_type) qErrors.value.question_type = 'Obrigatório.'
    if (!f.score && f.score !== 0) qErrors.value.score = 'Obrigatório.'
    if (f.options.filter((o) => o.trim()).length < 2) {
      qErrors.value.options = 'Mínimo 2 opções.'
    }
    if (f.question_type === 'multiple_choice' && f.correct_answer_multiple.length === 0) {
      qErrors.value.correct_answer = 'Selecione ao menos uma.'
    }
    if (f.question_type === 'simple_choice' && f.correct_answer_simple === null) {
      qErrors.value.correct_answer = 'Selecione uma opção.'
    }
    return Object.keys(qErrors.value).length === 0
  }

  const createQuestion = async () => {
    if (!validateQuestionForm()) return

    isCreatingQuestion.value = true
    try {
      const response = await examQuestionService.create(buildQuestionPayload())
      questions.value.push(response.data || response)
      cancelQuestionForm()
      toast.success('Pergunta adicionada!')
    } catch (err) {
      toast.error(err.response?.data?.message || 'Erro ao criar pergunta.')
    } finally {
      isCreatingQuestion.value = false
    }
  }

  const updateQuestion = async () => {
    if (!validateQuestionForm()) return

    isCreatingQuestion.value = true
    try {
      const response = await examQuestionService.update(
        editingQuestionId.value,
        buildQuestionPayload(),
      )
      const updated = response.data || response
      const idx = questions.value.findIndex((q) => q.id === editingQuestionId.value)
      if (idx !== -1) questions.value[idx] = updated
      cancelQuestionForm()
      toast.success('Pergunta atualizada!')
    } catch (err) {
      toast.error(err.response?.data?.message || 'Erro ao atualizar pergunta.')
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

  const loadQuestions = async () => {
    if (!examId.value) return
    try {
      const response = await examQuestionService.listByExam(examId.value)
      questions.value = response.data || response || []
    } catch {
      // mantém a lista atual — a etapa 3 mostra o estado vazio
    }
  }

  // ─── Navegação entre etapas ───────────────────────────────────────────────
  // Espelha step (e examId, assim que existir) na query da rota, pra um
  // refresh poder retomar de onde parou em vez de cair na etapa 1 vazia.
  const goToStep = async (step) => {
    if (step < 1 || step > totalSteps) return
    if (step > 2 && !examId.value) return

    currentStep.value = step
    await router.replace({
      query: { ...route.query, examId: examId.value ?? undefined, step },
    })
  }

  // Etapa 1→2 valida; 3→4 (Perguntas → Publicar) é livre, perguntas são
  // opcionais. A transição 2→3 é a goToQuestions abaixo, porque só ela
  // precisa persistir a prova antes de avançar.
  const goNext = () => {
    if (currentStep.value === 1) {
      if (!validateInfoStep()) return
      goToStep(2)
      return
    }
    if (currentStep.value === 3) {
      goToStep(4)
    }
  }

  const goBack = () => {
    if (currentStep.value <= 1) return
    errors.value = {}
    goToStep(currentStep.value - 1)
  }

  // Retoma uma prova em andamento (?examId=&step=) depois de um refresh — se
  // o fetch falhar, NÃO deixa a tela cair pro formulário vazio da etapa 1
  // (pareceria "criar do zero" quando a prova, e possivelmente perguntas, já
  // existem). Mostra erro + permite tentar de novo, mantendo examId intacto.
  const loadExistingExam = async () => {
    if (!examId.value) return

    isLoadingExam.value = true
    loadError.value = false
    try {
      const response = await examService.show(examId.value)
      const exam = response.data || response
      form.value = {
        name: exam.name || '',
        description: exam.description || '',
        duration_minutes: exam.duration_minutes || null,
        passing_score: exam.passing_score || null,
        max_attempts: exam.max_attempts || null,
        is_active: !!exam.is_active,
      }
      await loadQuestions()

      const requestedStep = parseInt(route.query.step)
      currentStep.value = requestedStep ? Math.min(Math.max(requestedStep, 1), totalSteps) : 3
    } catch {
      loadError.value = true
    } finally {
      isLoadingExam.value = false
    }
  }

  const _buildExamPayload = () => ({
    name: form.value.name,
    description: form.value.description,
    created_by: authStore.user?.id,
    duration_minutes: parseInt(form.value.duration_minutes),
    passing_score: parseFloat(form.value.passing_score),
    max_attempts: parseInt(form.value.max_attempts),
    is_active: form.value.is_active,
  })

  // Sai da etapa 2 criando a prova de verdade (ou atualizando, se o usuário
  // voltou e mexeu nos campos de novo) — a etapa 3 precisa de um examId real
  // pra cada pergunta poder ser salva na hora contra o recurso já existente.
  const goToQuestions = async () => {
    if (!validateConfigStep()) return false

    isSaving.value = true
    try {
      if (examId.value) {
        await examService.update(examId.value, _buildExamPayload())
      } else {
        // course_id só é aceito na criação — ExamUpdateRequest proíbe (não dá
        // pra mover a prova de curso depois de criada).
        const payload = { ..._buildExamPayload(), course_id: parseInt(courseId.value) }
        const response = await examService.create(payload)
        const newExam = response.data || response
        examId.value = newExam.id
        toast.success('Prova criada com sucesso!')
      }
      await goToStep(3)
      return true
    } catch (err) {
      toast.error(err.response?.data?.message || 'Erro ao salvar prova.')
      if (err.response?.data?.errors) {
        errors.value = { ...errors.value, ...err.response.data.errors }
      }
      return false
    } finally {
      isSaving.value = false
    }
  }

  // Enunciado ou alguma alternativa preenchidos, mas o formulário de pergunta
  // ainda aberto (não clicou em Adicionar) — concluir agora descartaria esse
  // rascunho sem aviso.
  const _hasUnsavedQuestionDraft = () =>
    showQuestionForm.value &&
    (questionForm.value.question.trim() !== '' ||
      questionForm.value.options.some((o) => o.trim() !== ''))

  // A prova nasce inativa (rascunho) — só publica de verdade (PUT com
  // is_active: true) se o usuário ligou o toggle na etapa 4. Deixando
  // desligado, nada muda no servidor: não vale a pena um PUT pra manter o
  // mesmo estado que a prova já tem desde a criação.
  const finish = async () => {
    if (
      _hasUnsavedQuestionDraft() &&
      !confirm('A pergunta atual ainda não foi salva. Deseja continuar mesmo assim?')
    ) {
      return
    }

    if (form.value.is_active) {
      isSaving.value = true
      try {
        await examService.update(examId.value, _buildExamPayload())
        toast.success('Prova publicada com sucesso!')
      } catch (err) {
        toast.error(err.response?.data?.message || 'Erro ao publicar prova.')
        return
      } finally {
        isSaving.value = false
      }
    }

    router.push({ name: 'exam-edit', params: { courseId: courseId.value, examId: examId.value } })
  }

  return {
    totalSteps,
    currentStep,
    examId,
    isSaving,
    isLoadingExam,
    loadError,
    form,
    errors,
    questions,
    showQuestionForm,
    questionStep,
    editingQuestionId,
    isCreatingQuestion,
    qErrors,
    questionForm,
    questionTypeLabel,
    onQuestionTypeChange,
    selectQuestionType,
    goToQuestionDetails,
    goBackToQuestionType,
    startCreateQuestion,
    removeOption,
    isOptionCorrect,
    toggleCorrectOption,
    cancelQuestionForm,
    startEditQuestion,
    createQuestion,
    updateQuestion,
    deleteQuestion,
    loadQuestions,
    validateInfoStep,
    validateConfigStep,
    goNext,
    goBack,
    goToStep,
    goToQuestions,
    loadExistingExam,
    finish,
  }
}
