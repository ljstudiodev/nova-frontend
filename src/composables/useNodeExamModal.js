import { ref, watch } from 'vue'
import { useAuthStore } from '@/stores/auth.store'
import { useToast } from '@/composables/useToast'
import examService from '@/services/exam.service'
import examQuestionService from '@/services/examQuestion.service'

/**
 * Gerencia o modal de prova de um módulo (NodeExamModal).
 * Cobre: CRUD de prova, CRUD de perguntas (múltipla escolha, escolha simples),
 * validação completa e conversão de payload.
 *
 * @param {import('vue').Ref<string|number>} nodeIdRef - ref reativa para o id do módulo
 * @param {import('vue').Ref<Object|null>} existingExamRef - ref para a prova existente (null = criar nova)
 * @param {Function} emit - função emit do componente pai
 */
export function useNodeExamModal(nodeIdRef, existingExamRef, emit) {
  const authStore = useAuthStore()
  const toast = useToast()

  const existing = existingExamRef.value

  const step = ref(1)
  const examId = ref(existing?.id || null)
  const isSaving = ref(false)
  const saveError = ref(null)
  const errors = ref({})
  // Guarda o toast de "prova criada/atualizada" pra exibir só quando o modal
  // fechar de fato — avançar da etapa 1 pra 2 já salva, mas não deve notificar.
  const pendingToastMessage = ref(null)

  const examData = ref({
    name: existing?.name || '',
    description: existing?.description || '',
    duration_minutes: existing?.duration_minutes || null,
    passing_score: existing?.passing_score || null,
    max_attempts: existing?.max_attempts || null,
  })

  const questions = ref([])
  const showQuestionForm = ref(false)
  // Mini-wizard de criação de pergunta: 1 = escolher o tipo, 2 = preencher os detalhes.
  const questionStep = ref(1)
  const isCreatingQuestion = ref(false)
  const editingQuestionId = ref(null)
  const qErrors = ref({})

  const qForm = ref({
    question: '',
    question_type: '',
    score: null,
    options: [''],
    correct_answer_multiple: [],
    correct_answer_simple: null,
  })

  // Revela uma opção de cada vez: assim que a última visível é preenchida,
  // aparece a próxima em branco automaticamente (até um teto razoável).
  const MAX_OPTIONS = 10
  watch(
    () => qForm.value.options,
    (opts) => {
      if (!opts.length || opts.length >= MAX_OPTIONS) return
      const last = opts[opts.length - 1]
      if (last?.trim()) opts.push('')
    },
    { deep: true },
  )

  // ---------------------------------------------------------------------------
  // Helpers de tipo de pergunta
  // ---------------------------------------------------------------------------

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

  const onTypeChange = () => {
    qForm.value.correct_answer_multiple = []
    qForm.value.correct_answer_simple = null
    if (qForm.value.options.length < 1) {
      qForm.value.options = ['']
    }
    qErrors.value = {}
  }

  // Só marca o tipo — o avanço pra etapa de detalhes é feito pelo botão
  // "Continuar" (mesmo padrão do wizard de aula: seleciona, depois confirma).
  const selectQuestionType = (type) => {
    if (qForm.value.question_type !== type) {
      qForm.value.question_type = type
      onTypeChange()
    }
  }

  const goToQuestionDetails = () => {
    if (!qForm.value.question_type) return
    questionStep.value = 2
  }

  const goBackToQuestionType = () => {
    questionStep.value = 1
  }

  const startCreateQuestion = () => {
    resetQForm()
    editingQuestionId.value = null
    questionStep.value = 1
    showQuestionForm.value = true
  }

  const removeOption = (idx) => {
    if (qForm.value.options.length <= 1) return
    qForm.value.options.splice(idx, 1)
    qForm.value.correct_answer_multiple = qForm.value.correct_answer_multiple
      .filter((i) => i !== idx)
      .map((i) => (i > idx ? i - 1 : i))
    if (qForm.value.correct_answer_simple === idx) {
      qForm.value.correct_answer_simple = null
    } else if (qForm.value.correct_answer_simple > idx) {
      qForm.value.correct_answer_simple -= 1
    }
  }

  // Marcar a resposta certa acontece na própria linha da opção (radio/checkbox
  // ao lado do texto) — sem uma segunda lista repetindo as mesmas opções.
  const isOptionCorrect = (idx) =>
    qForm.value.question_type === 'multiple_choice'
      ? qForm.value.correct_answer_multiple.includes(idx)
      : qForm.value.correct_answer_simple === idx

  const toggleCorrectOption = (idx) => {
    if (qForm.value.question_type === 'multiple_choice') {
      const i = qForm.value.correct_answer_multiple.indexOf(idx)
      if (i === -1) qForm.value.correct_answer_multiple.push(idx)
      else qForm.value.correct_answer_multiple.splice(i, 1)
    } else {
      qForm.value.correct_answer_simple = idx
    }
  }

  // ---------------------------------------------------------------------------
  // Formulário de pergunta
  // ---------------------------------------------------------------------------

  const resetQForm = () => {
    qForm.value = {
      question: '',
      question_type: '',
      score: null,
      options: [''],
      correct_answer_multiple: [],
      correct_answer_simple: null,
    }
    qErrors.value = {}
  }

  const cancelQuestionForm = () => {
    showQuestionForm.value = false
    editingQuestionId.value = null
    questionStep.value = 1
    resetQForm()
  }

  /**
   * Deserializa um campo que pode chegar como string JSON (da API que devolve texto)
   * ou já parseado (axios desserializou o JSON da resposta).
   */
  const _deserialize = (value) => {
    if (value === null || value === undefined) return null
    if (typeof value === 'string') {
      try { return JSON.parse(value) } catch { return null }
    }
    return value // já é objeto/array/primitivo
  }

  /** Converte qualquer formato de opções em array de strings.
   *  Trata string simples (1×) e string double-encoded (2×) que o backend pode devolver. */
  const _parseOptions = (raw) => {
    let parsed = _deserialize(raw)
    // Se ainda vier string após o primeiro parse, o backend codificou duas vezes — parsear de novo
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
        correctSimple = typeof answer === 'number' ? answer : Number(answer) ?? null
      }
    }

    qForm.value = {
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

  const validateQForm = () => {
    qErrors.value = {}
    const f = qForm.value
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

  const buildQPayload = () => {
    const f = qForm.value
    const optObj = {}
    _filledOptions(f.options).forEach((o, i) => {
      optObj[i] = o
    })
    return {
      exam_id: parseInt(examId.value),
      question: f.question,
      question_type: f.question_type,
      score: parseFloat(f.score),
      // Objeto/array de verdade — o backend valida com a regra "array" e
      // rejeita string JSON (era o bug: JSON.stringify aqui mandava string).
      options: optObj,
      correct_answer:
        f.question_type === 'multiple_choice'
          ? f.correct_answer_multiple
          : f.correct_answer_simple,
    }
  }

  const createQuestion = async () => {
    if (!validateQForm()) return
    isCreatingQuestion.value = true
    try {
      const response = await examQuestionService.create(buildQPayload())
      questions.value.push(response.data || response)
      cancelQuestionForm()
      toast.success('Pergunta adicionada!')
    } catch (e) {
      toast.error(e.response?.data?.message || 'Erro ao criar pergunta.')
    } finally {
      isCreatingQuestion.value = false
    }
  }

  const updateQuestion = async () => {
    if (!validateQForm()) return
    isCreatingQuestion.value = true
    try {
      const response = await examQuestionService.update(editingQuestionId.value, buildQPayload())
      const updated = response.data || response
      const idx = questions.value.findIndex((q) => q.id === editingQuestionId.value)
      if (idx !== -1) questions.value[idx] = updated
      cancelQuestionForm()
      toast.success('Pergunta atualizada!')
    } catch (e) {
      toast.error(e.response?.data?.message || 'Erro ao atualizar pergunta.')
    } finally {
      isCreatingQuestion.value = false
    }
  }

  const deleteQuestion = async (id) => {
    if (!confirm('Remover esta pergunta?')) return
    try {
      await examQuestionService.delete(id)
      questions.value = questions.value.filter((q) => q.id !== id)
      toast.success('Pergunta removida.')
    } catch {
      toast.error('Erro ao remover pergunta.')
    }
  }

  // ---------------------------------------------------------------------------
  // Prova
  // ---------------------------------------------------------------------------

  const validateExam = () => {
    errors.value = {}
    if (!examData.value.name.trim()) errors.value.name = 'Obrigatório.'
    if (!examData.value.description.trim()) errors.value.description = 'Obrigatório.'
    if (!examData.value.duration_minutes) errors.value.duration_minutes = 'Obrigatório.'
    if (examData.value.passing_score === null || examData.value.passing_score === '') {
      errors.value.passing_score = 'Obrigatório.'
    }
    if (!examData.value.max_attempts) errors.value.max_attempts = 'Obrigatório.'
    return Object.keys(errors.value).length === 0
  }

  // Salva só os dados da prova (etapa 1) — quem decide o que fazer depois
  // (avançar etapa, fechar o modal) é o componente, não este helper.
  const saveExam = async () => {
    if (!validateExam()) return false
    isSaving.value = true
    saveError.value = null
    try {
      const payload = {
        name: examData.value.name,
        description: examData.value.description,
        created_by: authStore.user?.id,
        duration_minutes: parseInt(examData.value.duration_minutes),
        passing_score: parseFloat(examData.value.passing_score),
        max_attempts: parseInt(examData.value.max_attempts),
        // Sem toggle na UI — toda prova é considerada ativa ao ser criada/editada.
        is_active: true,
      }
      // node_id só é aceito na criação — ExamUpdateRequest proíbe (não dá pra
      // mover a prova de módulo depois de criada).
      if (!examId.value) {
        payload.node_id = parseInt(nodeIdRef.value)
      }
      if (examId.value) {
        const response = await examService.update(examId.value, payload)
        pendingToastMessage.value = 'Prova atualizada!'
        emit('exam-saved', response.data || response)
      } else {
        const response = await examService.create(payload)
        const created = response.data || response
        examId.value = created.id
        pendingToastMessage.value = 'Prova criada!'
        emit('exam-saved', created)
      }
      return true
    } catch (e) {
      saveError.value = e.response?.data?.message || 'Erro ao salvar prova.'
      return false
    } finally {
      isSaving.value = false
    }
  }

  const loadQuestions = async () => {
    if (!examId.value) return
    try {
      const response = await examQuestionService.listByExam(examId.value)
      questions.value = response.data || []
    } catch {
      questions.value = []
    }
  }

  // ---------------------------------------------------------------------------
  // Navegação do wizard (Informações → Perguntas)
  // ---------------------------------------------------------------------------

  const goBack = () => {
    saveError.value = null
    if (step.value > 1) step.value -= 1
  }

  const goToQuestions = async () => {
    const ok = await saveExam()
    if (!ok) return
    step.value = 2
    await loadQuestions()
  }

  // Enunciado ou qualquer alternativa preenchida, mas o formulário de
  // pergunta ainda aberto (não clicou em Adicionar/Salvar) — fechar o modal
  // agora descartaria esse rascunho sem aviso.
  const _hasUnsavedQuestionDraft = () =>
    showQuestionForm.value &&
    (qForm.value.question.trim() !== '' || qForm.value.options.some((o) => o.trim() !== ''))

  const finish = () => {
    if (_hasUnsavedQuestionDraft() && !confirm('A pergunta atual ainda não foi salva. Deseja continuar mesmo assim?')) {
      return
    }
    if (pendingToastMessage.value) {
      toast.success(pendingToastMessage.value)
      pendingToastMessage.value = null
    }
    emit('close')
  }

  return {
    step,
    examId,
    isSaving,
    saveError,
    errors,
    examData,
    questions,
    showQuestionForm,
    questionStep,
    isCreatingQuestion,
    editingQuestionId,
    qErrors,
    qForm,
    questionTypeLabel,
    onTypeChange,
    selectQuestionType,
    goToQuestionDetails,
    goBackToQuestionType,
    startCreateQuestion,
    removeOption,
    isOptionCorrect,
    toggleCorrectOption,
    cancelQuestionForm,
    resetQForm,
    validateQForm,
    buildQPayload,
    startEditQuestion,
    createQuestion,
    updateQuestion,
    deleteQuestion,
    validateExam,
    saveExam,
    loadQuestions,
    goBack,
    goToQuestions,
    finish,
  }
}
