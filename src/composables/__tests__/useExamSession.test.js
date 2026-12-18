import { describe, it, expect, vi, beforeEach } from 'vitest'

// ─── Mocks ────────────────────────────────────────────────────────────────────
vi.mock('@/services/exam.service', () => ({
  default: { show: vi.fn() },
}))
vi.mock('@/services/examQuestion.service', () => ({
  default: { listByExam: vi.fn() },
}))
vi.mock('@/services/examAttempt.service', () => ({
  default: { create: vi.fn() },
}))

import examService from '@/services/exam.service'
import examQuestionService from '@/services/examQuestion.service'
import examAttemptService from '@/services/examAttempt.service'
import { useExamSession } from '../useExamSession'
import { onAchievementTrigger } from '@/lib/achievementEvents'

// ─── Helpers ──────────────────────────────────────────────────────────────────
const makeExam = (overrides = {}) => ({
  id: 1,
  name: 'Prova de Teste',
  passing_score: 70,
  duration_minutes: 60,
  ...overrides,
})

const makeQuestion = (overrides = {}) => ({
  id: 1,
  question: 'Pergunta 1',
  question_type: 'simple_choice',
  options: JSON.stringify({ 0: 'A', 1: 'B' }),
  correct_answer: JSON.stringify(0),
  score: 1,
  ...overrides,
})

const makeAuthStore = () => ({ user: { id: 42 } })
const makeRouter = () => ({ push: vi.fn() })
const makeT = () => (key) => key

function makeSession(overrides = {}) {
  return useExamSession({
    isFinalExam: overrides.isFinalExam ?? false,
    authStore: overrides.authStore ?? makeAuthStore(),
    router: overrides.router ?? makeRouter(),
    t: overrides.t ?? makeT(),
  })
}

function setupApiMocks(exam = makeExam(), questions = [makeQuestion()]) {
  examService.show.mockResolvedValue({ data: exam })
  examQuestionService.listByExam.mockResolvedValue({ data: questions })
}

beforeEach(() => {
  vi.clearAllMocks()
  examAttemptService.create.mockResolvedValue({ data: { id: 1, score: 100, passed: true, attempt_number: 1 } })
})

// ─── Estado inicial ───────────────────────────────────────────────────────────
describe('useExamSession – estado inicial', () => {
  it('começa com isLoading true e sem prova', () => {
    const { isLoading, exam } = makeSession()
    expect(isLoading.value).toBe(true)
    expect(exam.value).toBeNull()
  })

  it('começa com respostas vazias e índice 0', () => {
    const { answers, currentQuestionIndex } = makeSession()
    expect(answers.value).toEqual({})
    expect(currentQuestionIndex.value).toBe(0)
  })

  it('começa com modal fechado', () => {
    const { showConfirmModal } = makeSession()
    expect(showConfirmModal.value).toBe(false)
  })
})

// ─── initExam ─────────────────────────────────────────────────────────────────
describe('initExam', () => {
  it('carrega prova e perguntas da API', async () => {
    setupApiMocks()
    const { initExam, exam, questions } = makeSession()
    await initExam(1)
    expect(examService.show).toHaveBeenCalledWith(1)
    expect(examQuestionService.listByExam).toHaveBeenCalledWith(1)
    expect(exam.value.id).toBe(1)
    expect(questions.value).toHaveLength(1)
  })

  it('inicializa answers com null para cada questão', async () => {
    setupApiMocks(makeExam(), [makeQuestion({ id: 1 }), makeQuestion({ id: 2 })])
    const { initExam, answers } = makeSession()
    await initExam(1)
    expect(answers.value).toEqual({ 1: null, 2: null })
  })

  it('converte opções JSON para array [{id, text}]', async () => {
    const q = makeQuestion({
      question_type: 'simple_choice',
      options: JSON.stringify({ 0: 'Opção A', 1: 'Opção B' }),
    })
    setupApiMocks(makeExam(), [q])
    const { initExam, questions } = makeSession()
    await initExam(1)
    expect(questions.value[0].options).toEqual([
      { id: 0, text: 'Opção A' },
      { id: 1, text: 'Opção B' },
    ])
  })

  it('define isLoading = false após carregar', async () => {
    setupApiMocks()
    const { initExam, isLoading } = makeSession()
    await initExam(1)
    expect(isLoading.value).toBe(false)
  })

  it('redireciona para home se examId for nulo', async () => {
    const router = makeRouter()
    const { initExam } = makeSession({ router })
    const result = await initExam(null)
    expect(result).toBe(false)
    expect(router.push).toHaveBeenCalledWith({ name: 'home' })
  })

  it('redireciona para home e retorna false em caso de erro', async () => {
    examService.show.mockRejectedValue(new Error('network'))
    const router = makeRouter()
    const { initExam } = makeSession({ router })
    const result = await initExam(99)
    expect(result).toBe(false)
    expect(router.push).toHaveBeenCalledWith({ name: 'home' })
  })

  it('retorna true em caso de sucesso', async () => {
    setupApiMocks()
    const { initExam } = makeSession()
    const result = await initExam(1)
    expect(result).toBe(true)
  })
})

// ─── Computeds de respostas ────────────────────────────────────────────────────
describe('computed de respostas', () => {
  it('answeredQuestions retorna índices (1-based) das perguntas respondidas', async () => {
    setupApiMocks(makeExam(), [makeQuestion({ id: 1 }), makeQuestion({ id: 2 })])
    const { initExam, answers, answeredQuestions } = makeSession()
    await initExam(1)
    expect(answeredQuestions.value).toEqual([])
    answers.value[1] = true
    expect(answeredQuestions.value).toEqual([1])
  })

  it('allQuestionsAnswered fica true quando todas têm resposta', async () => {
    setupApiMocks(makeExam(), [makeQuestion({ id: 1 })])
    const { initExam, answers, allQuestionsAnswered } = makeSession()
    await initExam(1)
    expect(allQuestionsAnswered.value).toBe(false)
    answers.value[1] = true
    expect(allQuestionsAnswered.value).toBe(true)
  })

  it('allQuestionsAnswered é false quando não há perguntas', () => {
    const { allQuestionsAnswered } = makeSession()
    expect(allQuestionsAnswered.value).toBe(false)
  })
})

// ─── confirmMessage ────────────────────────────────────────────────────────────
describe('confirmMessage', () => {
  it('retorna chave final quando isFinalExam = true', () => {
    const { confirmMessage } = makeSession({ isFinalExam: true })
    expect(confirmMessage.value).toBe('exam.confirm_final')
  })

  it('retorna chave regular quando isFinalExam = false', () => {
    const { confirmMessage } = makeSession({ isFinalExam: false })
    expect(confirmMessage.value).toBe('exam.confirm_regular')
  })
})

// ─── Navegação ────────────────────────────────────────────────────────────────
describe('nextQuestion / previousQuestion', () => {
  it('nextQuestion avança o índice', async () => {
    setupApiMocks(makeExam(), [makeQuestion({ id: 1 }), makeQuestion({ id: 2 })])
    const { initExam, nextQuestion, currentQuestionIndex } = makeSession()
    await initExam(1)
    nextQuestion()
    expect(currentQuestionIndex.value).toBe(1)
  })

  it('nextQuestion não passa do fim', async () => {
    setupApiMocks(makeExam(), [makeQuestion({ id: 1 })])
    const { initExam, nextQuestion, currentQuestionIndex } = makeSession()
    await initExam(1)
    nextQuestion(); nextQuestion()
    expect(currentQuestionIndex.value).toBe(0)
  })

  it('previousQuestion recua o índice', async () => {
    setupApiMocks(makeExam(), [makeQuestion({ id: 1 }), makeQuestion({ id: 2 })])
    const { initExam, nextQuestion, previousQuestion, currentQuestionIndex } = makeSession()
    await initExam(1)
    nextQuestion()
    previousQuestion()
    expect(currentQuestionIndex.value).toBe(0)
  })

  it('previousQuestion não vai abaixo de 0', async () => {
    setupApiMocks()
    const { initExam, previousQuestion, currentQuestionIndex } = makeSession()
    await initExam(1)
    previousQuestion()
    expect(currentQuestionIndex.value).toBe(0)
  })
})

// ─── submitExam ───────────────────────────────────────────────────────────────
describe('submitExam', () => {
  it('abre o modal de confirmação', () => {
    const { submitExam, showConfirmModal } = makeSession()
    submitExam()
    expect(showConfirmModal.value).toBe(true)
  })
})

// ─── calculateScore ───────────────────────────────────────────────────────────
describe('calculateScore', () => {
  it('retorna 100 quando simple_choice correto', async () => {
    const q = makeQuestion({
      question_type: 'simple_choice',
      options: JSON.stringify({ 0: 'A', 1: 'B' }),
      correct_answer: JSON.stringify(0),
    })
    setupApiMocks(makeExam(), [q])
    const { initExam, answers, calculateScore } = makeSession()
    await initExam(1)
    answers.value[1] = 0
    expect(calculateScore()).toBe(100)
  })

  it('retorna 100 quando multiple_choice correto (todos selecionados)', async () => {
    const q = makeQuestion({
      question_type: 'multiple_choice',
      options: JSON.stringify({ 0: 'A', 1: 'B', 2: 'C' }),
      correct_answer: JSON.stringify([0, 2]),
    })
    setupApiMocks(makeExam(), [q])
    const { initExam, answers, calculateScore } = makeSession()
    await initExam(1)
    answers.value[1] = [2, 0]
    expect(calculateScore()).toBe(100)
  })

  it('retorna 0 para essay (sem correção automática)', async () => {
    const q = makeQuestion({ question_type: 'essay', options: null, correct_answer: JSON.stringify('resposta') })
    setupApiMocks(makeExam(), [q])
    const { initExam, answers, calculateScore } = makeSession()
    await initExam(1)
    answers.value[1] = 'minha resposta'
    expect(calculateScore()).toBe(0)
  })

  it('calcula proporcionalmente com múltiplas questões', async () => {
    const q1 = makeQuestion({ id: 1, question_type: 'simple_choice', options: JSON.stringify({ 0: 'A', 1: 'B' }), correct_answer: JSON.stringify(0), score: 1 })
    const q2 = makeQuestion({ id: 2, question_type: 'simple_choice', options: JSON.stringify({ 0: 'A', 1: 'B' }), correct_answer: JSON.stringify(0), score: 1 })
    setupApiMocks(makeExam(), [q1, q2])
    const { initExam, answers, calculateScore } = makeSession()
    await initExam(1)
    answers.value[1] = 0   // correto
    answers.value[2] = 1   // errado
    expect(calculateScore()).toBe(50)
  })
})

// ─── confirmSubmit ────────────────────────────────────────────────────────────
describe('confirmSubmit', () => {
  it('fecha o modal', async () => {
    setupApiMocks()
    const { initExam, submitExam, confirmSubmit, showConfirmModal } = makeSession()
    await initExam(1)
    submitExam()
    await confirmSubmit(vi.fn())
    expect(showConfirmModal.value).toBe(false)
  })

  it('envia só as respostas e as datas — a nota é calculada pelo servidor', async () => {
    const q = makeQuestion({ question_type: 'simple_choice', options: JSON.stringify({ 0: 'A', 1: 'B' }), correct_answer: JSON.stringify(0) })
    setupApiMocks(makeExam({ passing_score: 70 }), [q])
    const authStore = { user: { id: 5 } }
    const { initExam, answers, confirmSubmit } = makeSession({ authStore })
    await initExam(1)
    answers.value[1] = 0
    await confirmSubmit(vi.fn())
    const payload = examAttemptService.create.mock.calls[0][0]
    expect(payload).toMatchObject({ exam_id: 1, answers: JSON.stringify({ 1: 0 }) })
    expect(payload.started_at).toEqual(expect.any(String))
    expect(payload.completed_at).toEqual(expect.any(String))
    expect(payload).not.toHaveProperty('score')
    expect(payload).not.toHaveProperty('passed')
    expect(payload).not.toHaveProperty('attempt_number')
  })

  it('avisa o aviso global de conquistas depois de registrar a tentativa, e só em sucesso', async () => {
    setupApiMocks()
    const handler = vi.fn()
    const stop = onAchievementTrigger(handler)
    const { initExam, confirmSubmit } = makeSession()
    await initExam(1)

    await confirmSubmit(vi.fn())
    expect(handler).toHaveBeenCalledTimes(1)

    examAttemptService.create.mockRejectedValueOnce(new Error('fail'))
    await confirmSubmit(vi.fn())
    expect(handler).toHaveBeenCalledTimes(1)
    stop()
  })

  it('chama onNavigate com resultado', async () => {
    setupApiMocks()
    const onNavigate = vi.fn()
    const { initExam, confirmSubmit } = makeSession()
    await initExam(1)
    await confirmSubmit(onNavigate)
    expect(onNavigate).toHaveBeenCalledWith(
      expect.objectContaining({ score: 100, passed: true, attemptId: 1, totalQuestions: 1, isNodeExam: false }),
    )
  })

  it('marca prova de módulo (node_id) e leva o nome do curso e as tentativas', async () => {
    examAttemptService.create.mockResolvedValue({ data: { id: 9, score: 50, passed: false, attempt_number: 2 } })
    setupApiMocks(makeExam({ node_id: 3, max_attempts: 3, course: { name: 'Curso X' } }))
    const onNavigate = vi.fn()
    const { initExam, confirmSubmit } = makeSession()
    await initExam(1)
    await confirmSubmit(onNavigate)
    expect(onNavigate).toHaveBeenCalledWith(
      expect.objectContaining({ isNodeExam: true, attemptNumber: 2, maxAttempts: 3, courseName: 'Curso X', passed: false }),
    )
  })

  it('se a API de tentativa falhar, não navega, devolve false e expõe submitError', async () => {
    examAttemptService.create.mockRejectedValue(new Error('server error'))
    setupApiMocks()
    const onNavigate = vi.fn()
    const { initExam, confirmSubmit, submitError, isSubmitting } = makeSession()
    await initExam(1)
    const ok = await confirmSubmit(onNavigate)
    expect(ok).toBe(false)
    expect(onNavigate).not.toHaveBeenCalled()
    expect(submitError.value).toBeTruthy()
    expect(isSubmitting.value).toBe(false)
  })

  it('chama timerRef.stopTimer se fornecido', async () => {
    setupApiMocks()
    const stopTimer = vi.fn()
    const timerRef = { value: { stopTimer } }
    const { initExam, confirmSubmit } = makeSession()
    await initExam(1)
    await confirmSubmit(vi.fn(), timerRef)
    expect(stopTimer).toHaveBeenCalled()
  })

  it('não lança erro quando timerRef é null', async () => {
    setupApiMocks()
    const { initExam, confirmSubmit } = makeSession()
    await initExam(1)
    await expect(confirmSubmit(vi.fn(), null)).resolves.not.toThrow()
  })

  it('inclui attemptId no resultado quando a criação da tentativa tem sucesso', async () => {
    examAttemptService.create.mockResolvedValue({ data: { id: 123 } })
    setupApiMocks()
    const onNavigate = vi.fn()
    const { initExam, confirmSubmit } = makeSession()
    await initExam(1)
    await confirmSubmit(onNavigate)
    expect(onNavigate).toHaveBeenCalledWith(expect.objectContaining({ attemptId: 123 }))
  })

})
