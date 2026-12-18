import { ref, nextTick } from 'vue'
import { setActivePinia, createPinia } from 'pinia'
import { useNodeExamModal } from '@/composables/useNodeExamModal'

vi.mock('@/services/exam.service', () => ({
  default: { create: vi.fn(), update: vi.fn() },
}))

vi.mock('@/services/examQuestion.service', () => ({
  default: { create: vi.fn(), update: vi.fn(), delete: vi.fn(), listByExam: vi.fn() },
}))

vi.mock('@/composables/useToast', () => ({
  useToast: vi.fn(() => ({
    success: vi.fn(),
    error: vi.fn(),
    clear: vi.fn(),
  })),
}))

// auth.store lê authService no setup — precisa ser mockado antes do createPinia
vi.mock('@/services/auth.service', () => ({
  default: {
    getUser: vi.fn(() => ({ id: 42 })),
    getToken: vi.fn(() => 'token'),
    isTokenExpired: vi.fn(() => false),
    getTimeUntilExpiry: vi.fn(() => 600_000),
    clearAuthData: vi.fn(),
    hasPreferences: vi.fn(() => false),
  },
}))

vi.mock('@/services/tenant.service', () => ({
  default: {
    getDefault: vi.fn().mockResolvedValue({ id: 1, name: 'T', theme: {} }),
    getMyTenant: vi.fn().mockResolvedValue({ id: 1, name: 'T', theme: {} }),
  },
}))

import examService from '@/services/exam.service'
import examQuestionService from '@/services/examQuestion.service'
import { useToast } from '@/composables/useToast'

/** Pega a instância de toast usada pela última chamada de useNodeExamModal(). */
const lastToast = () => useToast.mock.results.at(-1).value

const makeExam = (overrides = {}) => ({
  id: 10,
  name: 'Prova 1',
  description: 'Descrição',
  duration_minutes: 60,
  passing_score: 70,
  max_attempts: 3,
  is_active: true,
  ...overrides,
})

/** Instancia o composable com configuração padrão. */
const makeModal = (existingExam = null) => {
  const nodeId = ref(5)
  const existingExamRef = ref(existingExam)
  const emit = vi.fn()
  return { ...useNodeExamModal(nodeId, existingExamRef, emit), emit }
}

beforeEach(() => {
  vi.useFakeTimers()
  vi.clearAllMocks()
  setActivePinia(createPinia())
})

afterEach(() => {
  vi.useRealTimers()
})

// ---------------------------------------------------------------------------
// Estado inicial
// ---------------------------------------------------------------------------

describe('useNodeExamModal — estado inicial', () => {
  it('começa com examId null quando não há prova existente', () => {
    const { examId } = makeModal()
    expect(examId.value).toBeNull()
  })

  it('carrega dados da prova existente', () => {
    const { examId, examData } = makeModal(makeExam({ id: 10 }))
    expect(examId.value).toBe(10)
    expect(examData.value.name).toBe('Prova 1')
    expect(examData.value.duration_minutes).toBe(60)
  })

  it('começa na sub-etapa 1 do formulário de pergunta (escolher o tipo)', () => {
    const { questionStep } = makeModal()
    expect(questionStep.value).toBe(1)
  })
})

// ---------------------------------------------------------------------------
// questionTypeLabel
// ---------------------------------------------------------------------------

describe('useNodeExamModal — questionTypeLabel', () => {
  it.each([
    // Nomes escolhidos pra não confundir com o uso comum de "múltipla escolha"
    // (que na prática já significa "escolher 1 entre várias opções").
    ['simple_choice', 'Escolha Única'],
    ['multiple_choice', 'Múltiplas Respostas'],
    ['desconhecido', 'desconhecido'],
  ])('mapeia "%s" para "%s"', (type, label) => {
    const { questionTypeLabel } = makeModal()
    expect(questionTypeLabel(type)).toBe(label)
  })
})

// ---------------------------------------------------------------------------
// onTypeChange
// ---------------------------------------------------------------------------

describe('useNodeExamModal — onTypeChange', () => {
  it('limpa todos os campos de resposta ao trocar o tipo', () => {
    const { qForm, onTypeChange } = makeModal()
    qForm.value.question_type = 'multiple_choice'
    qForm.value.correct_answer_multiple = [0, 1]
    qForm.value.correct_answer_simple = 0
    onTypeChange()
    expect(qForm.value.correct_answer_multiple).toEqual([])
    expect(qForm.value.correct_answer_simple).toBeNull()
  })

  it('garante ao menos 1 opção ao trocar o tipo (a próxima aparece sozinha ao preencher)', () => {
    const { qForm, onTypeChange } = makeModal()
    qForm.value.question_type = 'simple_choice'
    qForm.value.options = []
    onTypeChange()
    expect(qForm.value.options).toHaveLength(1)
  })

  it('limpa qErrors ao trocar o tipo', () => {
    const { qForm, qErrors, onTypeChange } = makeModal()
    qErrors.value.question = 'Obrigatório.'
    qForm.value.question_type = 'multiple_choice'
    onTypeChange()
    expect(qErrors.value).toEqual({})
  })
})

// ---------------------------------------------------------------------------
// removeOption
// ---------------------------------------------------------------------------

describe('useNodeExamModal — removeOption', () => {
  it('não remove quando há apenas 1 opção', () => {
    const { qForm, removeOption } = makeModal()
    qForm.value.options = ['A']
    removeOption(0)
    expect(qForm.value.options).toHaveLength(1)
  })

  it('remove a opção e ajusta índices de correct_answer_multiple', () => {
    const { qForm, removeOption } = makeModal()
    qForm.value.options = ['A', 'B', 'C']
    qForm.value.correct_answer_multiple = [1, 2]
    removeOption(0) // remove A → ['B', 'C']
    expect(qForm.value.options).toEqual(['B', 'C'])
    expect(qForm.value.correct_answer_multiple).toEqual([0, 1])
  })

  it('anula correct_answer_simple quando a opção selecionada é removida', () => {
    const { qForm, removeOption } = makeModal()
    qForm.value.options = ['A', 'B', 'C']
    qForm.value.correct_answer_simple = 0
    removeOption(0)
    expect(qForm.value.correct_answer_simple).toBeNull()
  })

  it('decrementa correct_answer_simple quando um índice anterior é removido', () => {
    const { qForm, removeOption } = makeModal()
    qForm.value.options = ['A', 'B', 'C']
    qForm.value.correct_answer_simple = 2
    removeOption(0)
    expect(qForm.value.correct_answer_simple).toBe(1)
  })
})

// ---------------------------------------------------------------------------
// isOptionCorrect / toggleCorrectOption
// ---------------------------------------------------------------------------

describe('useNodeExamModal — isOptionCorrect / toggleCorrectOption', () => {
  it('simple_choice: toggleCorrectOption define correct_answer_simple', () => {
    const { qForm, toggleCorrectOption, isOptionCorrect } = makeModal()
    qForm.value.question_type = 'simple_choice'
    qForm.value.options = ['A', 'B']
    toggleCorrectOption(1)
    expect(qForm.value.correct_answer_simple).toBe(1)
    expect(isOptionCorrect(1)).toBe(true)
    expect(isOptionCorrect(0)).toBe(false)
  })

  it('simple_choice: marcar outra opção substitui a anterior (só 1 pode ser correta)', () => {
    const { qForm, toggleCorrectOption } = makeModal()
    qForm.value.question_type = 'simple_choice'
    qForm.value.options = ['A', 'B']
    toggleCorrectOption(0)
    toggleCorrectOption(1)
    expect(qForm.value.correct_answer_simple).toBe(1)
  })

  it('multiple_choice: toggleCorrectOption adiciona e remove do array', () => {
    const { qForm, toggleCorrectOption, isOptionCorrect } = makeModal()
    qForm.value.question_type = 'multiple_choice'
    qForm.value.options = ['A', 'B']
    toggleCorrectOption(0)
    toggleCorrectOption(1)
    expect(qForm.value.correct_answer_multiple).toEqual([0, 1])
    expect(isOptionCorrect(0)).toBe(true)
    toggleCorrectOption(0)
    expect(qForm.value.correct_answer_multiple).toEqual([1])
    expect(isOptionCorrect(0)).toBe(false)
  })
})

// ---------------------------------------------------------------------------
// Revelação incremental das opções (uma por vez, ao preencher a última)
// ---------------------------------------------------------------------------

describe('useNodeExamModal — revelação incremental de opções', () => {
  it('começa com apenas 1 opção em branco', () => {
    const { qForm } = makeModal()
    expect(qForm.value.options).toEqual([''])
  })

  it('revela a próxima opção em branco assim que a última é preenchida', async () => {
    const { qForm } = makeModal()
    qForm.value.options[0] = 'Primeira'
    await nextTick()
    expect(qForm.value.options).toEqual(['Primeira', ''])
  })

  it('continua revelando uma nova a cada preenchimento sucessivo', async () => {
    const { qForm } = makeModal()
    qForm.value.options[0] = 'A'
    await nextTick()
    qForm.value.options[1] = 'B'
    await nextTick()
    expect(qForm.value.options).toEqual(['A', 'B', ''])
  })

  it('não revela uma nova enquanto a última opção estiver vazia', async () => {
    const { qForm } = makeModal()
    qForm.value.options = ['A', '']
    await nextTick()
    expect(qForm.value.options).toEqual(['A', ''])
  })
})

// ---------------------------------------------------------------------------
// validateQForm
// ---------------------------------------------------------------------------

describe('useNodeExamModal — validateQForm', () => {
  it('retorna false e define errors.question quando enunciado está vazio', () => {
    const { qForm, validateQForm, qErrors } = makeModal()
    qForm.value.question = ''
    qForm.value.question_type = 'simple_choice'
    qForm.value.score = 10
    qForm.value.options = ['A', 'B']
    qForm.value.correct_answer_simple = 0
    expect(validateQForm()).toBe(false)
    expect(qErrors.value.question).toBeTruthy()
  })

  it('retorna false quando o tipo não está selecionado', () => {
    const { qForm, validateQForm, qErrors } = makeModal()
    qForm.value.question = 'Pergunta'
    qForm.value.question_type = ''
    qForm.value.score = 10
    expect(validateQForm()).toBe(false)
    expect(qErrors.value.question_type).toBeTruthy()
  })

  it('retorna false quando a pontuação está vazia', () => {
    const { qForm, validateQForm, qErrors } = makeModal()
    qForm.value.question = 'P'
    qForm.value.question_type = 'simple_choice'
    qForm.value.score = null
    qForm.value.options = ['A', 'B']
    qForm.value.correct_answer_simple = 0
    expect(validateQForm()).toBe(false)
    expect(qErrors.value.score).toBeTruthy()
  })

  it('aceita pontuação zero como válida', () => {
    const { qForm, validateQForm, qErrors } = makeModal()
    qForm.value.question = 'P'
    qForm.value.question_type = 'simple_choice'
    qForm.value.score = 0
    qForm.value.options = ['A', 'B']
    qForm.value.correct_answer_simple = 0
    validateQForm()
    expect(qErrors.value.score).toBeUndefined()
  })

  it('valida multiple_choice: exige mínimo 2 opções preenchidas', () => {
    const { qForm, validateQForm, qErrors } = makeModal()
    qForm.value.question = 'P'
    qForm.value.question_type = 'multiple_choice'
    qForm.value.score = 5
    qForm.value.options = ['A', ''] // só 1 preenchida
    qForm.value.correct_answer_multiple = [0]
    expect(validateQForm()).toBe(false)
    expect(qErrors.value.options).toBeTruthy()
  })

  it('valida multiple_choice: exige ao menos uma resposta selecionada', () => {
    const { qForm, validateQForm, qErrors } = makeModal()
    qForm.value.question = 'P'
    qForm.value.question_type = 'multiple_choice'
    qForm.value.score = 5
    qForm.value.options = ['A', 'B']
    qForm.value.correct_answer_multiple = []
    expect(validateQForm()).toBe(false)
    expect(qErrors.value.correct_answer).toBeTruthy()
  })

  it('valida simple_choice: exige uma opção selecionada', () => {
    const { qForm, validateQForm, qErrors } = makeModal()
    qForm.value.question = 'P'
    qForm.value.question_type = 'simple_choice'
    qForm.value.score = 5
    qForm.value.options = ['A', 'B']
    qForm.value.correct_answer_simple = null
    expect(validateQForm()).toBe(false)
    expect(qErrors.value.correct_answer).toBeTruthy()
  })

  it('retorna true para simple_choice completamente preenchida', () => {
    const { qForm, validateQForm } = makeModal()
    qForm.value.question = 'Explique'
    qForm.value.question_type = 'simple_choice'
    qForm.value.score = 10
    qForm.value.options = ['A', 'B']
    qForm.value.correct_answer_simple = 0
    expect(validateQForm()).toBe(true)
  })
})

// ---------------------------------------------------------------------------
// buildQPayload
// ---------------------------------------------------------------------------

describe('useNodeExamModal — buildQPayload', () => {
  it('gera payload para multiple_choice com options e correct_answer como array/objeto de verdade (não string)', () => {
    const { qForm, buildQPayload } = makeModal(makeExam({ id: 10 }))
    qForm.value.question = 'Quais?'
    qForm.value.question_type = 'multiple_choice'
    qForm.value.score = 10
    qForm.value.options = ['A', 'B', 'C']
    qForm.value.correct_answer_multiple = [0, 2]
    const payload = buildQPayload()
    expect(typeof payload.options).toBe('object')
    expect(payload.options).toEqual({ '0': 'A', '1': 'B', '2': 'C' })
    expect(Array.isArray(payload.correct_answer)).toBe(true)
    expect(payload.correct_answer).toEqual([0, 2])
  })

  it('gera payload para simple_choice com índice único (número, não string)', () => {
    const { qForm, buildQPayload } = makeModal(makeExam({ id: 10 }))
    qForm.value.question = 'Qual?'
    qForm.value.question_type = 'simple_choice'
    qForm.value.score = 5
    qForm.value.options = ['A', 'B']
    qForm.value.correct_answer_simple = 1
    const payload = buildQPayload()
    expect(payload.correct_answer).toBe(1)
  })

  it('remove a opção em branco do final antes de montar o payload (revelação incremental)', () => {
    const { qForm, buildQPayload } = makeModal(makeExam({ id: 10 }))
    qForm.value.question = 'Quais?'
    qForm.value.question_type = 'simple_choice'
    qForm.value.score = 5
    qForm.value.options = ['A', 'B', ''] // '' é o próximo slot revelado, ainda vazio
    qForm.value.correct_answer_simple = 1
    const payload = buildQPayload()
    expect(payload.options).toEqual({ '0': 'A', '1': 'B' })
  })
})

// ---------------------------------------------------------------------------
// validateExam
// ---------------------------------------------------------------------------

describe('useNodeExamModal — validateExam', () => {
  it('retorna false e lista 5 erros quando todos os campos estão vazios', () => {
    const { validateExam, errors } = makeModal()
    expect(validateExam()).toBe(false)
    expect(Object.keys(errors.value)).toHaveLength(5)
  })

  it('retorna true quando todos os campos da prova estão preenchidos', () => {
    const { examData, validateExam } = makeModal()
    examData.value = {
      name: 'Prova',
      description: 'Desc',
      duration_minutes: 60,
      passing_score: 70,
      max_attempts: 3,
      is_active: true,
    }
    expect(validateExam()).toBe(true)
  })

  it('retorna false quando passing_score é null', () => {
    const { examData, validateExam, errors } = makeModal()
    examData.value = {
      name: 'Prova',
      description: 'Desc',
      duration_minutes: 60,
      passing_score: null,
      max_attempts: 3,
      is_active: false,
    }
    expect(validateExam()).toBe(false)
    expect(errors.value.passing_score).toBeTruthy()
  })
})

// ---------------------------------------------------------------------------
// saveExam
// ---------------------------------------------------------------------------

describe('useNodeExamModal — saveExam', () => {
  it('não salva quando validateExam falha, e retorna false', async () => {
    const { saveExam } = makeModal()
    expect(await saveExam()).toBe(false)
    expect(examService.create).not.toHaveBeenCalled()
    expect(examService.update).not.toHaveBeenCalled()
  })

  it('cria uma nova prova, define examId, emite exam-saved e retorna true (sem fechar o modal)', async () => {
    const created = makeExam({ id: 99 })
    examService.create.mockResolvedValue({ data: created })
    const { examData, examId, saveExam, emit } = makeModal()
    examData.value = {
      name: 'Prova Nova',
      description: 'Desc',
      duration_minutes: 60,
      passing_score: 70,
      max_attempts: 3,
    }
    expect(await saveExam()).toBe(true)
    expect(examId.value).toBe(99)
    expect(emit).toHaveBeenCalledWith('exam-saved', created)
    expect(emit).not.toHaveBeenCalledWith('close')
    expect(examService.create).toHaveBeenCalledWith(expect.objectContaining({ is_active: true, node_id: 5 }))
  })

  it('não envia node_id no update — ExamUpdateRequest proíbe (não dá pra mover a prova de módulo)', async () => {
    examService.update.mockResolvedValue({})
    const { examData, saveExam } = makeModal(makeExam({ id: 10 }))
    examData.value.name = 'Prova'
    examData.value.description = 'Desc'
    examData.value.duration_minutes = 60
    examData.value.passing_score = 70
    examData.value.max_attempts = 3
    await saveExam()
    const payload = examService.update.mock.calls[0][1]
    expect(payload).not.toHaveProperty('node_id')
  })

  it('sempre envia is_active=true, sem toggle na UI pra configurar isso', async () => {
    examService.update.mockResolvedValue({})
    const { examData, saveExam } = makeModal(makeExam({ id: 10 }))
    examData.value.name = 'Prova'
    examData.value.description = 'Desc'
    examData.value.duration_minutes = 60
    examData.value.passing_score = 70
    examData.value.max_attempts = 3
    await saveExam()
    expect(examService.update).toHaveBeenCalledWith(10, expect.objectContaining({ is_active: true }))
  })

  it('atualiza prova existente, também emite exam-saved e retorna true (sem fechar o modal)', async () => {
    const updated = makeExam({ id: 10, name: 'Prova Editada' })
    examService.update.mockResolvedValue({ data: updated })
    const { saveExam, emit } = makeModal(makeExam({ id: 10 }))
    // examData já foi pré-preenchido pelo makeExam via existingExam
    expect(await saveExam()).toBe(true)
    expect(examService.update).toHaveBeenCalledWith(10, expect.any(Object))
    expect(emit).toHaveBeenCalledWith('exam-saved', updated)
    expect(emit).not.toHaveBeenCalledWith('close')
  })

  it('define saveError e retorna false quando o serviço lança exceção', async () => {
    examService.create.mockRejectedValue({ response: { data: { message: 'Erro interno' } } })
    const { examData, saveExam, saveError } = makeModal()
    examData.value = {
      name: 'Prova',
      description: 'Desc',
      duration_minutes: 60,
      passing_score: 70,
      max_attempts: 3,
    }
    expect(await saveExam()).toBe(false)
    expect(saveError.value).toBe('Erro interno')
  })

  it('restaura isSaving=false após sucesso ou falha', async () => {
    examService.create.mockRejectedValue(new Error('fail'))
    const { examData, isSaving, saveExam } = makeModal()
    examData.value = {
      name: 'P',
      description: 'D',
      duration_minutes: 30,
      passing_score: 60,
      max_attempts: 2,
    }
    await saveExam()
    expect(isSaving.value).toBe(false)
  })
})

// ---------------------------------------------------------------------------
// Navegação do wizard (step / goBack / goToQuestions / finish)
// ---------------------------------------------------------------------------

describe('useNodeExamModal — navegação do wizard', () => {
  it('começa na etapa 1', () => {
    const { step } = makeModal()
    expect(step.value).toBe(1)
  })

  it('goToQuestions salva a prova, avança pra etapa 2 e carrega perguntas', async () => {
    examService.create.mockResolvedValue({ data: makeExam({ id: 99 }) })
    examQuestionService.listByExam.mockResolvedValue({ data: [] })
    const { examData, step, goToQuestions } = makeModal()
    examData.value = {
      name: 'Prova',
      description: 'Desc',
      duration_minutes: 60,
      passing_score: 70,
      max_attempts: 3,
    }
    await goToQuestions()
    expect(step.value).toBe(2)
    expect(examQuestionService.listByExam).toHaveBeenCalledWith(99)
  })

  it('goToQuestions não avança quando saveExam falha', async () => {
    const { step, goToQuestions } = makeModal()
    // examData vazio → validateExam falha
    await goToQuestions()
    expect(step.value).toBe(1)
    expect(examQuestionService.listByExam).not.toHaveBeenCalled()
  })

  it('goBack volta pra etapa 1', async () => {
    examService.create.mockResolvedValue({ data: makeExam({ id: 99 }) })
    examQuestionService.listByExam.mockResolvedValue({ data: [] })
    const { examData, step, goToQuestions, goBack } = makeModal()
    examData.value = {
      name: 'Prova',
      description: 'Desc',
      duration_minutes: 60,
      passing_score: 70,
      max_attempts: 3,
    }
    await goToQuestions()
    goBack()
    expect(step.value).toBe(1)
  })

  it('finish emite close', () => {
    const { finish, emit } = makeModal()
    finish()
    expect(emit).toHaveBeenCalledWith('close')
  })

  it('goToQuestions NÃO exibe toast — só ao fechar o modal', async () => {
    examService.create.mockResolvedValue({ data: makeExam({ id: 99 }) })
    examQuestionService.listByExam.mockResolvedValue({ data: [] })
    const { examData, goToQuestions } = makeModal()
    examData.value = {
      name: 'Prova',
      description: 'Desc',
      duration_minutes: 60,
      passing_score: 70,
      max_attempts: 3,
    }
    await goToQuestions()
    expect(lastToast().success).not.toHaveBeenCalled()
  })

  it('finish exibe o toast de "Prova criada!" depois de avançar da etapa 1', async () => {
    examService.create.mockResolvedValue({ data: makeExam({ id: 99 }) })
    examQuestionService.listByExam.mockResolvedValue({ data: [] })
    const { examData, goToQuestions, finish } = makeModal()
    examData.value = {
      name: 'Prova',
      description: 'Desc',
      duration_minutes: 60,
      passing_score: 70,
      max_attempts: 3,
    }
    await goToQuestions()
    finish()
    expect(lastToast().success).toHaveBeenCalledWith('Prova criada!')
  })

  it('finish não exibe toast quando nada foi salvo (cancelou na etapa 1)', () => {
    const { finish } = makeModal()
    finish()
    expect(lastToast().success).not.toHaveBeenCalled()
  })

  it('finish pede confirmação quando o formulário de pergunta tem enunciado preenchido sem salvar', () => {
    vi.stubGlobal('confirm', vi.fn(() => false))
    const { showQuestionForm, qForm, finish, emit } = makeModal()
    showQuestionForm.value = true
    qForm.value.question = 'Rascunho não salvo'
    finish()
    expect(confirm).toHaveBeenCalledWith('A pergunta atual ainda não foi salva. Deseja continuar mesmo assim?')
    expect(emit).not.toHaveBeenCalledWith('close')
    vi.unstubAllGlobals()
  })

  it('finish pede confirmação quando há alguma alternativa preenchida sem salvar', () => {
    vi.stubGlobal('confirm', vi.fn(() => false))
    const { showQuestionForm, qForm, finish, emit } = makeModal()
    showQuestionForm.value = true
    qForm.value.options = ['Rascunho']
    finish()
    expect(confirm).toHaveBeenCalled()
    expect(emit).not.toHaveBeenCalledWith('close')
    vi.unstubAllGlobals()
  })

  it('finish fecha mesmo com rascunho se o usuário confirmar', () => {
    vi.stubGlobal('confirm', vi.fn(() => true))
    const { showQuestionForm, qForm, finish, emit } = makeModal()
    showQuestionForm.value = true
    qForm.value.question = 'Rascunho não salvo'
    finish()
    expect(emit).toHaveBeenCalledWith('close')
    vi.unstubAllGlobals()
  })

  it('finish NÃO pede confirmação quando o formulário de pergunta está vazio', () => {
    vi.stubGlobal('confirm', vi.fn(() => false))
    const { showQuestionForm, finish, emit } = makeModal()
    showQuestionForm.value = true
    finish()
    expect(confirm).not.toHaveBeenCalled()
    expect(emit).toHaveBeenCalledWith('close')
    vi.unstubAllGlobals()
  })

  it('finish NÃO pede confirmação quando o formulário de pergunta nem está aberto', () => {
    vi.stubGlobal('confirm', vi.fn(() => false))
    const { qForm, finish, emit } = makeModal()
    qForm.value.question = 'Isso nem deveria importar — o formulário está fechado'
    finish()
    expect(confirm).not.toHaveBeenCalled()
    expect(emit).toHaveBeenCalledWith('close')
    vi.unstubAllGlobals()
  })
})

// ---------------------------------------------------------------------------
// deleteQuestion
// ---------------------------------------------------------------------------

describe('useNodeExamModal — deleteQuestion', () => {
  it('não remove quando o usuário cancela', async () => {
    vi.stubGlobal('confirm', vi.fn(() => false))
    const { deleteQuestion, questions } = makeModal()
    questions.value = [{ id: 1, question: 'P', question_type: 'simple_choice', score: 10 }]
    await deleteQuestion(1)
    expect(examQuestionService.delete).not.toHaveBeenCalled()
    expect(questions.value).toHaveLength(1)
    vi.unstubAllGlobals()
  })

  it('remove a pergunta da lista quando confirmado', async () => {
    vi.stubGlobal('confirm', vi.fn(() => true))
    examQuestionService.delete.mockResolvedValue()
    const { deleteQuestion, questions } = makeModal()
    questions.value = [{ id: 1 }, { id: 2 }]
    await deleteQuestion(1)
    expect(questions.value).toHaveLength(1)
    expect(questions.value[0].id).toBe(2)
    vi.unstubAllGlobals()
  })
})

// ---------------------------------------------------------------------------
// cancelQuestionForm / resetQForm
// ---------------------------------------------------------------------------

// ---------------------------------------------------------------------------
// createQuestion
// ---------------------------------------------------------------------------

describe('useNodeExamModal — createQuestion', () => {
  it('não cria quando validateQForm retorna false (qForm inválido)', async () => {
    const { createQuestion } = makeModal()
    // qForm vazio → inválido
    await createQuestion()
    expect(examQuestionService.create).not.toHaveBeenCalled()
  })

  it('adiciona pergunta à lista após criação com sucesso', async () => {
    const newQuestion = { id: 99, question: 'Q?', question_type: 'simple_choice', score: 5 }
    examQuestionService.create.mockResolvedValue({ data: newQuestion })
    const { qForm, createQuestion, questions } = makeModal()
    qForm.value.question = 'Explique'
    qForm.value.question_type = 'simple_choice'
    qForm.value.score = 5
    qForm.value.options = ['A', 'B']
    qForm.value.correct_answer_simple = 0
    await createQuestion()
    expect(questions.value).toHaveLength(1)
    expect(questions.value[0].id).toBe(99)
  })

  it('não lança erro quando createQuestion falha', async () => {
    examQuestionService.create.mockRejectedValue({ response: { data: { message: 'Erro' } } })
    const { qForm, createQuestion } = makeModal()
    qForm.value.question = 'Explique'
    qForm.value.question_type = 'simple_choice'
    qForm.value.score = 5
    qForm.value.options = ['A', 'B']
    qForm.value.correct_answer_simple = 0
    await expect(createQuestion()).resolves.not.toThrow()
  })
})

// ---------------------------------------------------------------------------
// loadQuestions
// ---------------------------------------------------------------------------

describe('useNodeExamModal — loadQuestions', () => {
  it('preenche questions com dados do serviço', async () => {
    const qs = [{ id: 1, question: 'Q?', question_type: 'simple_choice', score: 5 }]
    examQuestionService.listByExam.mockResolvedValue({ data: qs })
    const { loadQuestions, questions } = makeModal(makeExam({ id: 5 }))
    await loadQuestions()
    expect(questions.value).toHaveLength(1)
  })

  it('define questions como [] quando falha', async () => {
    examQuestionService.listByExam.mockRejectedValue(new Error('Network'))
    const { loadQuestions, questions } = makeModal(makeExam({ id: 5 }))
    await loadQuestions()
    expect(questions.value).toEqual([])
  })

  it('não chama serviço quando examId é null', async () => {
    const { loadQuestions } = makeModal()
    await loadQuestions()
    expect(examQuestionService.listByExam).not.toHaveBeenCalled()
  })
})

// ---------------------------------------------------------------------------
// deleteQuestion error
// ---------------------------------------------------------------------------

describe('useNodeExamModal — deleteQuestion error', () => {
  it('não lança erro quando deleteQuestion falha', async () => {
    vi.stubGlobal('confirm', vi.fn(() => true))
    examQuestionService.delete.mockRejectedValue(new Error('Network'))
    const { deleteQuestion, questions } = makeModal()
    questions.value = [{ id: 1 }]
    await expect(deleteQuestion(1)).resolves.not.toThrow()
    vi.unstubAllGlobals()
  })
})

describe('useNodeExamModal — cancelQuestionForm', () => {
  it('fecha o formulário, reseta qForm, limpa editingQuestionId e volta a sub-etapa 1', () => {
    const { showQuestionForm, qForm, qErrors, editingQuestionId, questionStep, cancelQuestionForm } = makeModal()
    showQuestionForm.value = true
    editingQuestionId.value = 7
    questionStep.value = 2
    qForm.value.question = 'Algo'
    qErrors.value.question = 'Obrigatório.'
    cancelQuestionForm()
    expect(showQuestionForm.value).toBe(false)
    expect(editingQuestionId.value).toBeNull()
    expect(questionStep.value).toBe(1)
    expect(qForm.value.question).toBe('')
    expect(qErrors.value).toEqual({})
  })
})

// ---------------------------------------------------------------------------
// Mini-wizard de criação de pergunta (tipo → detalhes)
// ---------------------------------------------------------------------------

describe('useNodeExamModal — mini-wizard de criação de pergunta', () => {
  it('selectQuestionType só marca o tipo — não avança sozinho', () => {
    const { qForm, questionStep, selectQuestionType } = makeModal()
    selectQuestionType('simple_choice')
    expect(qForm.value.question_type).toBe('simple_choice')
    expect(questionStep.value).toBe(1)
  })

  it('selectQuestionType limpa as respostas ao trocar de tipo', () => {
    const { qForm, selectQuestionType } = makeModal()
    qForm.value.question_type = 'simple_choice'
    qForm.value.correct_answer_simple = 1
    selectQuestionType('multiple_choice')
    expect(qForm.value.correct_answer_simple).toBeNull()
  })

  it('selectQuestionType com o mesmo tipo não reseta as respostas já dadas', () => {
    const { qForm, selectQuestionType } = makeModal()
    qForm.value.question_type = 'simple_choice'
    qForm.value.correct_answer_simple = 1
    selectQuestionType('simple_choice')
    expect(qForm.value.correct_answer_simple).toBe(1)
  })

  it('goToQuestionDetails não avança sem um tipo escolhido', () => {
    const { questionStep, goToQuestionDetails } = makeModal()
    goToQuestionDetails()
    expect(questionStep.value).toBe(1)
  })

  it('goToQuestionDetails avança pra etapa 2 quando um tipo foi escolhido', () => {
    const { qForm, questionStep, goToQuestionDetails } = makeModal()
    qForm.value.question_type = 'multiple_choice'
    goToQuestionDetails()
    expect(questionStep.value).toBe(2)
  })

  it('goBackToQuestionType volta pra etapa 1', () => {
    const { questionStep, goBackToQuestionType } = makeModal()
    questionStep.value = 2
    goBackToQuestionType()
    expect(questionStep.value).toBe(1)
  })

  it('startCreateQuestion abre o formulário limpo na etapa 1', () => {
    const { qForm, showQuestionForm, questionStep, editingQuestionId, startCreateQuestion } = makeModal()
    editingQuestionId.value = 9
    qForm.value.question = 'Rascunho antigo'
    questionStep.value = 2
    startCreateQuestion()
    expect(showQuestionForm.value).toBe(true)
    expect(questionStep.value).toBe(1)
    expect(editingQuestionId.value).toBeNull()
    expect(qForm.value.question).toBe('')
  })
})

// ---------------------------------------------------------------------------
// startEditQuestion
// ---------------------------------------------------------------------------

describe('useNodeExamModal — startEditQuestion', () => {
  it('abre o formulário com editingQuestionId preenchido, direto na etapa de detalhes', () => {
    const { startEditQuestion, showQuestionForm, editingQuestionId, questionStep } = makeModal()
    const q = {
      id: 3, question: 'Q?', question_type: 'simple_choice', score: 10,
      options: JSON.stringify({ 0: 'A', 1: 'B' }), correct_answer: JSON.stringify(0),
    }
    startEditQuestion(q)
    expect(showQuestionForm.value).toBe(true)
    expect(editingQuestionId.value).toBe(3)
    expect(questionStep.value).toBe(2)
  })

  it('popula qForm com dados de multiple_choice — options como string JSON de objeto', () => {
    const { startEditQuestion, qForm } = makeModal()
    const q = {
      id: 2, question: 'Quais?', question_type: 'multiple_choice', score: 10,
      options: JSON.stringify({ 0: 'A', 1: 'B', 2: 'C' }),
      correct_answer: JSON.stringify([0, 2]),
    }
    startEditQuestion(q)
    expect(qForm.value.options).toEqual(['A', 'B', 'C'])
    expect(qForm.value.correct_answer_multiple).toEqual([0, 2])
  })

  it('popula qForm com dados de multiple_choice — options já parseado como objeto', () => {
    const { startEditQuestion, qForm } = makeModal()
    const q = {
      id: 2, question: 'Quais?', question_type: 'multiple_choice', score: 10,
      options: { 0: 'A', 1: 'B', 2: 'C' }, // já parseado pela API
      correct_answer: [0, 2],               // já parseado pela API
    }
    startEditQuestion(q)
    expect(qForm.value.options).toEqual(['A', 'B', 'C'])
    expect(qForm.value.correct_answer_multiple).toEqual([0, 2])
  })

  it('popula qForm com dados de multiple_choice — options já parseado como array', () => {
    const { startEditQuestion, qForm } = makeModal()
    const q = {
      id: 2, question: 'Quais?', question_type: 'multiple_choice', score: 10,
      options: ['A', 'B', 'C'], // já parseado como array pela API
      correct_answer: [0, 2],
    }
    startEditQuestion(q)
    expect(qForm.value.options).toEqual(['A', 'B', 'C'])
  })

  it('popula qForm com dados de simple_choice', () => {
    const { startEditQuestion, qForm } = makeModal()
    const q = {
      id: 3, question: 'Qual?', question_type: 'simple_choice', score: 5,
      options: JSON.stringify({ 0: 'X', 1: 'Y' }),
      correct_answer: JSON.stringify(1),
    }
    startEditQuestion(q)
    expect(qForm.value.options).toEqual(['X', 'Y'])
    expect(qForm.value.correct_answer_simple).toBe(1)
  })

  it('usa opção padrão [""] quando options não pode ser parseado como coleção', () => {
    const { startEditQuestion, qForm } = makeModal()
    // string JSON inválida: JSON.parse falha → _parseOptions retorna [] → fallback ['']
    const q = { id: 4, question: 'Q?', question_type: 'simple_choice', score: 5, options: 'invalido{', correct_answer: null }
    startEditQuestion(q)
    expect(qForm.value.options).toEqual([''])
  })

  it('não executa Object.values sobre string — sem bug de "cada letra como opção"', () => {
    const { startEditQuestion, qForm } = makeModal()
    // Se q.options fosse tratado como string e passado direto ao Object.values,
    // "ABC" viraria ['A','B','C']. O _parseOptions deve devolver [] neste caso.
    const q = {
      id: 5, question: 'Q?', question_type: 'simple_choice', score: 5,
      options: '"ABC"', // JSON.parse → string "ABC" → não é objeto nem array → []
      correct_answer: null,
    }
    startEditQuestion(q)
    // como opts.length < 1, usa fallback
    expect(qForm.value.options).toEqual([''])
  })

  it('carrega opções corretamente quando o backend double-encoda o JSON (string dentro de string)', () => {
    const { startEditQuestion, qForm } = makeModal()
    // Simula o que o backend devolve quando há duplo json_encode:
    // JSON.stringify('{"0":"A","1":"B"}') → '"{\\"0\\":\\"A\\",\\"1\\":\\"B\\"}"'
    const doubleEncoded = JSON.stringify(JSON.stringify({ 0: 'A', 1: 'B' }))
    const q = {
      id: 5, question: 'Q?', question_type: 'multiple_choice', score: 5,
      options: doubleEncoded,
      correct_answer: JSON.stringify([0]),
    }
    startEditQuestion(q)
    expect(qForm.value.options).toEqual(['A', 'B'])
  })
})

// ---------------------------------------------------------------------------
// updateQuestion
// ---------------------------------------------------------------------------

describe('useNodeExamModal — updateQuestion', () => {
  const makeValidChoiceForm = (qForm) => {
    qForm.value.question = 'Explique'
    qForm.value.question_type = 'simple_choice'
    qForm.value.score = 5
    qForm.value.options = ['A', 'B']
    qForm.value.correct_answer_simple = 0
  }

  it('não chama update quando validateQForm falha', async () => {
    const { updateQuestion } = makeModal(makeExam({ id: 10 }))
    await updateQuestion()
    expect(examQuestionService.update).not.toHaveBeenCalled()
  })

  it('chama examQuestionService.update com o id correto', async () => {
    const updated = { id: 7, question: 'Explique', question_type: 'simple_choice', score: 5 }
    examQuestionService.update.mockResolvedValue({ data: updated })
    const { qForm, editingQuestionId, updateQuestion } = makeModal(makeExam({ id: 10 }))
    editingQuestionId.value = 7
    makeValidChoiceForm(qForm)
    await updateQuestion()
    expect(examQuestionService.update).toHaveBeenCalledWith(7, expect.any(Object))
  })

  it('substitui a pergunta na lista após update com sucesso', async () => {
    const updated = { id: 7, question: 'Atualizada', question_type: 'simple_choice', score: 5 }
    examQuestionService.update.mockResolvedValue({ data: updated })
    const { qForm, questions, editingQuestionId, updateQuestion } = makeModal(makeExam({ id: 10 }))
    questions.value = [{ id: 7, question: 'Original' }, { id: 8, question: 'Outra' }]
    editingQuestionId.value = 7
    makeValidChoiceForm(qForm)
    await updateQuestion()
    expect(questions.value[0]).toEqual(updated)
    expect(questions.value[1].id).toBe(8)
  })

  it('fecha o formulário e limpa editingQuestionId após sucesso', async () => {
    examQuestionService.update.mockResolvedValue({ data: { id: 7 } })
    const { qForm, questions, showQuestionForm, editingQuestionId, updateQuestion } = makeModal(makeExam({ id: 10 }))
    questions.value = [{ id: 7 }]
    editingQuestionId.value = 7
    makeValidChoiceForm(qForm)
    await updateQuestion()
    expect(showQuestionForm.value).toBe(false)
    expect(editingQuestionId.value).toBeNull()
  })

  it('não lança erro quando updateQuestion falha', async () => {
    examQuestionService.update.mockRejectedValue({ response: { data: { message: 'Erro' } } })
    const { qForm, editingQuestionId, updateQuestion } = makeModal(makeExam({ id: 10 }))
    editingQuestionId.value = 7
    makeValidChoiceForm(qForm)
    await expect(updateQuestion()).resolves.not.toThrow()
  })
})
