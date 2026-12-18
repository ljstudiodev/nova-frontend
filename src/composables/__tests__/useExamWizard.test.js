import { describe, it, expect, vi, beforeEach } from 'vitest'
import { nextTick } from 'vue'
import { setActivePinia, createPinia } from 'pinia'
import { useExamWizard } from '../useExamWizard'
import { useAuthStore } from '@/stores/auth.store'

vi.mock('@/stores/auth.store', () => ({
  useAuthStore: vi.fn(() => ({ user: { id: 1 } })),
}))

vi.mock('@/services/exam.service', () => ({
  default: { create: vi.fn(), update: vi.fn(), show: vi.fn() },
}))

vi.mock('@/services/examQuestion.service', () => ({
  default: { create: vi.fn(), update: vi.fn(), delete: vi.fn(), listByExam: vi.fn() },
}))

import examService from '@/services/exam.service'
import examQuestionService from '@/services/examQuestion.service'

// ── Helpers ──────────────────────────────────────────────────────────────────
const makeToast = () => ({ success: vi.fn(), error: vi.fn(), warning: vi.fn() })
const makeRouter = () => ({ push: vi.fn(), replace: vi.fn() })

function makeWizard({ courseIdValue = '10', query = {} } = {}) {
  const courseId = { value: courseIdValue }
  const router = makeRouter()
  const toast = makeToast()
  const route = { query }
  const wizard = useExamWizard({ courseId, router, route, toast })
  return { ...wizard, router, toast, route }
}

const fillInfo = (wizard) => {
  wizard.form.value.name = 'Prova Final'
  wizard.form.value.description = 'Descrição'
}

const fillConfig = (wizard) => {
  wizard.form.value.duration_minutes = 60
  wizard.form.value.passing_score = 70
  wizard.form.value.max_attempts = 3
}

// ─────────────────────────────────────────────────────────────────────────────

describe('useExamWizard', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
    useAuthStore.mockReturnValue({ user: { id: 1 } })
  })

  describe('estado inicial', () => {
    it('começa na etapa 1 sem examId', () => {
      const wizard = makeWizard()
      expect(wizard.currentStep.value).toBe(1)
      expect(wizard.examId.value).toBeNull()
    })

    it('resolve examId a partir da query, se presente', () => {
      const wizard = makeWizard({ query: { examId: '42' } })
      expect(wizard.examId.value).toBe('42')
    })
  })

  describe('loadExistingExam — retoma depois de um refresh', () => {
    it('não faz nada quando não há examId', async () => {
      const wizard = makeWizard()
      await wizard.loadExistingExam()
      expect(examService.show).not.toHaveBeenCalled()
    })

    it('popula form, perguntas e retoma a etapa salva na query', async () => {
      examService.show.mockResolvedValue({
        data: {
          name: 'Prova X',
          description: 'Desc',
          duration_minutes: 60,
          passing_score: 70,
          max_attempts: 3,
          is_active: false,
        },
      })
      examQuestionService.listByExam.mockResolvedValue({ data: [{ id: 1 }] })

      const wizard = makeWizard({ query: { examId: '42', step: '4' } })
      await wizard.loadExistingExam()

      expect(wizard.form.value.name).toBe('Prova X')
      expect(wizard.questions.value).toHaveLength(1)
      expect(wizard.currentStep.value).toBe(4)
    })

    it('cai na etapa 3 quando a query não traz step', async () => {
      examService.show.mockResolvedValue({ data: { name: 'Prova X' } })
      examQuestionService.listByExam.mockResolvedValue({ data: [] })

      const wizard = makeWizard({ query: { examId: '42' } })
      await wizard.loadExistingExam()

      expect(wizard.currentStep.value).toBe(3)
    })

    it('marca loadError e mantém o examId quando o fetch falha (não finge que é uma prova nova)', async () => {
      examService.show.mockRejectedValue(new Error('network'))
      const wizard = makeWizard({ query: { examId: '42', step: '3' } })

      await wizard.loadExistingExam()

      expect(wizard.loadError.value).toBe(true)
      expect(wizard.examId.value).toBe('42')
    })
  })

  describe('goNext — validação da etapa 1', () => {
    it('bloqueia quando o nome está vazio', () => {
      const wizard = makeWizard()
      wizard.form.value.description = 'Desc'
      wizard.goNext()
      expect(wizard.currentStep.value).toBe(1)
      expect(wizard.errors.value.name).toBeTruthy()
    })

    it('bloqueia quando a descrição está vazia', () => {
      const wizard = makeWizard()
      wizard.form.value.name = 'Prova'
      wizard.goNext()
      expect(wizard.currentStep.value).toBe(1)
      expect(wizard.errors.value.description).toBeTruthy()
    })

    it('avança pra etapa 2 quando nome e descrição estão preenchidos', () => {
      const wizard = makeWizard()
      fillInfo(wizard)
      wizard.goNext()
      expect(wizard.currentStep.value).toBe(2)
    })
  })

  describe('goNext — etapa 3 → 4', () => {
    it('avança livremente pra etapa 4 (perguntas são opcionais) quando a prova já foi salva', () => {
      const wizard = makeWizard()
      wizard.examId.value = 55
      wizard.currentStep.value = 3
      wizard.goNext()
      expect(wizard.currentStep.value).toBe(4)
    })

    it('sem a prova salva (sem examId), não passa da etapa 2 mesmo estando na 3', () => {
      const wizard = makeWizard()
      wizard.currentStep.value = 3
      wizard.goNext()
      expect(wizard.currentStep.value).toBe(3)
    })
  })

  describe('goBack', () => {
    it('volta pra etapa 1 e limpa os erros', () => {
      const wizard = makeWizard()
      fillInfo(wizard)
      wizard.goNext()
      wizard.errors.value = { duration_minutes: 'erro' }

      wizard.goBack()

      expect(wizard.currentStep.value).toBe(1)
      expect(wizard.errors.value).toEqual({})
    })

    it('não volta além da etapa 1', () => {
      const wizard = makeWizard()
      wizard.goBack()
      expect(wizard.currentStep.value).toBe(1)
    })
  })

  describe('goToQuestions — validação da etapa 2', () => {
    it('bloqueia quando a duração está vazia', async () => {
      const wizard = makeWizard()
      wizard.form.value.passing_score = 70
      wizard.form.value.max_attempts = 3

      const ok = await wizard.goToQuestions()

      expect(ok).toBe(false)
      expect(wizard.errors.value.duration_minutes).toBeTruthy()
      expect(examService.create).not.toHaveBeenCalled()
      expect(wizard.currentStep.value).toBe(1)
    })

    it('aceita passing_score igual a 0', async () => {
      examService.create.mockResolvedValue({ data: { id: 1 } })
      const wizard = makeWizard()
      fillConfig(wizard)
      wizard.form.value.passing_score = 0

      await wizard.goToQuestions()

      expect(wizard.errors.value.passing_score).toBeUndefined()
    })
  })

  describe('goToQuestions — cria a prova e avança pra etapa 3', () => {
    it('cria a prova, guarda o examId e avança', async () => {
      examService.create.mockResolvedValue({ data: { id: 42 } })
      const wizard = makeWizard({ courseIdValue: '10' })
      fillInfo(wizard)
      fillConfig(wizard)

      const ok = await wizard.goToQuestions()

      expect(ok).toBe(true)
      expect(examService.create).toHaveBeenCalledWith(
        expect.objectContaining({ name: 'Prova Final', course_id: 10, created_by: 1, is_active: false }),
      )
      expect(wizard.examId.value).toBe(42)
      expect(wizard.currentStep.value).toBe(3)
      expect(wizard.toast.success).toHaveBeenCalled()
      expect(wizard.router.push).not.toHaveBeenCalled()
    })

    it('na segunda vez (voltou e mexeu nos campos), atualiza em vez de criar de novo', async () => {
      examService.create.mockResolvedValue({ data: { id: 42 } })
      examService.update.mockResolvedValue({ data: { id: 42 } })
      const wizard = makeWizard()
      fillInfo(wizard)
      fillConfig(wizard)
      await wizard.goToQuestions()
      wizard.goBack()
      wizard.form.value.duration_minutes = 90

      await wizard.goToQuestions()

      expect(examService.create).toHaveBeenCalledTimes(1)
      expect(examService.update).toHaveBeenCalledWith(
        42,
        expect.objectContaining({ duration_minutes: 90 }),
      )
      // ExamUpdateRequest proíbe course_id — só pode ir na criação.
      expect(examService.update.mock.calls[0][1]).not.toHaveProperty('course_id')
      expect(wizard.currentStep.value).toBe(3)
    })

    it('chama toast.error em caso de falha na API', async () => {
      examService.create.mockRejectedValue({ response: { data: { message: 'Erro X' } } })
      const wizard = makeWizard()
      fillInfo(wizard)
      fillConfig(wizard)

      const ok = await wizard.goToQuestions()

      expect(ok).toBe(false)
      expect(wizard.toast.error).toHaveBeenCalledWith('Erro X')
      expect(wizard.currentStep.value).toBe(1)
    })
  })

  describe('perguntas — createQuestion', () => {
    it('não chama o service quando a validação falha', async () => {
      const wizard = makeWizard()
      await wizard.createQuestion()
      expect(examQuestionService.create).not.toHaveBeenCalled()
    })

    it('adiciona a pergunta à lista em caso de sucesso', async () => {
      examService.create.mockResolvedValue({ data: { id: 42 } })
      const newQ = { id: 99, question: 'Q?', question_type: 'simple_choice', score: 10 }
      examQuestionService.create.mockResolvedValue({ data: newQ })

      const wizard = makeWizard()
      fillInfo(wizard)
      fillConfig(wizard)
      await wizard.goToQuestions()

      wizard.questionForm.value = {
        question: 'Q?',
        question_type: 'simple_choice',
        score: 10,
        options: ['A', 'B'],
        correct_answer_multiple: [],
        correct_answer_simple: 0,
      }
      await wizard.createQuestion()

      expect(examQuestionService.create).toHaveBeenCalledWith(
        expect.objectContaining({ exam_id: 42 }),
      )
      expect(wizard.questions.value).toHaveLength(1)
      expect(wizard.toast.success).toHaveBeenCalled()
    })
  })

  describe('mini-wizard de criação de pergunta (tipo → detalhes)', () => {
    it('começa na sub-etapa 1 (escolher o tipo) com 1 opção em branco', () => {
      const wizard = makeWizard()
      expect(wizard.questionStep.value).toBe(1)
      expect(wizard.questionForm.value.options).toEqual([''])
    })

    it('selectQuestionType só marca o tipo — não avança sozinho', () => {
      const wizard = makeWizard()
      wizard.selectQuestionType('simple_choice')
      expect(wizard.questionForm.value.question_type).toBe('simple_choice')
      expect(wizard.questionStep.value).toBe(1)
    })

    it('selectQuestionType limpa as respostas ao trocar de tipo', () => {
      const wizard = makeWizard()
      wizard.questionForm.value.question_type = 'simple_choice'
      wizard.questionForm.value.correct_answer_simple = 1
      wizard.selectQuestionType('multiple_choice')
      expect(wizard.questionForm.value.correct_answer_simple).toBeNull()
    })

    it('selectQuestionType com o mesmo tipo não reseta as respostas já dadas', () => {
      const wizard = makeWizard()
      wizard.questionForm.value.question_type = 'simple_choice'
      wizard.questionForm.value.correct_answer_simple = 1
      wizard.selectQuestionType('simple_choice')
      expect(wizard.questionForm.value.correct_answer_simple).toBe(1)
    })

    it('goToQuestionDetails não avança sem um tipo escolhido', () => {
      const wizard = makeWizard()
      wizard.goToQuestionDetails()
      expect(wizard.questionStep.value).toBe(1)
    })

    it('goToQuestionDetails avança pra sub-etapa 2 quando um tipo foi escolhido', () => {
      const wizard = makeWizard()
      wizard.questionForm.value.question_type = 'multiple_choice'
      wizard.goToQuestionDetails()
      expect(wizard.questionStep.value).toBe(2)
    })

    it('goBackToQuestionType volta pra sub-etapa 1', () => {
      const wizard = makeWizard()
      wizard.questionStep.value = 2
      wizard.goBackToQuestionType()
      expect(wizard.questionStep.value).toBe(1)
    })

    it('startCreateQuestion abre o formulário limpo na sub-etapa 1', () => {
      const wizard = makeWizard()
      wizard.editingQuestionId.value = 9
      wizard.questionForm.value.question = 'Rascunho antigo'
      wizard.questionStep.value = 2
      wizard.startCreateQuestion()
      expect(wizard.showQuestionForm.value).toBe(true)
      expect(wizard.questionStep.value).toBe(1)
      expect(wizard.editingQuestionId.value).toBeNull()
      expect(wizard.questionForm.value.question).toBe('')
    })
  })

  describe('revelação incremental de opções', () => {
    it('revela a próxima opção em branco assim que a última é preenchida', async () => {
      const wizard = makeWizard()
      wizard.questionForm.value.options[0] = 'Primeira'
      await nextTick()
      expect(wizard.questionForm.value.options).toEqual(['Primeira', ''])
    })

    it('não revela uma nova enquanto a última opção estiver vazia', async () => {
      const wizard = makeWizard()
      wizard.questionForm.value.options = ['A', '']
      await nextTick()
      expect(wizard.questionForm.value.options).toEqual(['A', ''])
    })
  })

  describe('isOptionCorrect / toggleCorrectOption', () => {
    it('simple_choice: marcar outra opção substitui a anterior', () => {
      const wizard = makeWizard()
      wizard.questionForm.value.question_type = 'simple_choice'
      wizard.questionForm.value.options = ['A', 'B']
      wizard.toggleCorrectOption(0)
      wizard.toggleCorrectOption(1)
      expect(wizard.questionForm.value.correct_answer_simple).toBe(1)
      expect(wizard.isOptionCorrect(1)).toBe(true)
      expect(wizard.isOptionCorrect(0)).toBe(false)
    })

    it('multiple_choice: toggleCorrectOption adiciona e remove do array', () => {
      const wizard = makeWizard()
      wizard.questionForm.value.question_type = 'multiple_choice'
      wizard.questionForm.value.options = ['A', 'B']
      wizard.toggleCorrectOption(0)
      wizard.toggleCorrectOption(1)
      expect(wizard.questionForm.value.correct_answer_multiple).toEqual([0, 1])
      wizard.toggleCorrectOption(0)
      expect(wizard.questionForm.value.correct_answer_multiple).toEqual([1])
    })
  })

  describe('removeOption', () => {
    it('não remove quando há apenas 1 opção', () => {
      const wizard = makeWizard()
      wizard.questionForm.value.options = ['A']
      wizard.removeOption(0)
      expect(wizard.questionForm.value.options).toHaveLength(1)
    })

    it('remove a opção e ajusta índices de correct_answer_multiple', () => {
      const wizard = makeWizard()
      wizard.questionForm.value.options = ['A', 'B', 'C']
      wizard.questionForm.value.correct_answer_multiple = [1, 2]
      wizard.removeOption(0)
      expect(wizard.questionForm.value.options).toEqual(['B', 'C'])
      expect(wizard.questionForm.value.correct_answer_multiple).toEqual([0, 1])
    })
  })

  describe('startEditQuestion', () => {
    it('abre o formulário com editingQuestionId preenchido, direto na sub-etapa de detalhes', () => {
      const wizard = makeWizard()
      const q = {
        id: 3,
        question: 'Q?',
        question_type: 'simple_choice',
        score: 10,
        options: JSON.stringify({ 0: 'A', 1: 'B' }),
        correct_answer: JSON.stringify(0),
      }
      wizard.startEditQuestion(q)
      expect(wizard.showQuestionForm.value).toBe(true)
      expect(wizard.editingQuestionId.value).toBe(3)
      expect(wizard.questionStep.value).toBe(2)
      expect(wizard.questionForm.value.options).toEqual(['A', 'B'])
      expect(wizard.questionForm.value.correct_answer_simple).toBe(0)
    })

    it('popula multiple_choice com options já parseado como array', () => {
      const wizard = makeWizard()
      const q = {
        id: 2,
        question: 'Quais?',
        question_type: 'multiple_choice',
        score: 10,
        options: ['A', 'B', 'C'],
        correct_answer: [0, 2],
      }
      wizard.startEditQuestion(q)
      expect(wizard.questionForm.value.options).toEqual(['A', 'B', 'C'])
      expect(wizard.questionForm.value.correct_answer_multiple).toEqual([0, 2])
    })

    it('usa opção padrão [""] quando options não pode ser parseado', () => {
      const wizard = makeWizard()
      const q = { id: 4, question: 'Q?', question_type: 'simple_choice', score: 5, options: 'invalido{', correct_answer: null }
      wizard.startEditQuestion(q)
      expect(wizard.questionForm.value.options).toEqual([''])
    })
  })

  describe('perguntas — updateQuestion', () => {
    it('não chama o service quando a validação falha', async () => {
      const wizard = makeWizard()
      await wizard.updateQuestion()
      expect(examQuestionService.update).not.toHaveBeenCalled()
    })

    it('substitui a pergunta na lista após sucesso', async () => {
      const updated = { id: 7, question: 'Atualizada', question_type: 'simple_choice', score: 5 }
      examQuestionService.update.mockResolvedValue({ data: updated })

      const wizard = makeWizard()
      wizard.questions.value = [{ id: 7, question: 'Original' }, { id: 8 }]
      wizard.editingQuestionId.value = 7
      wizard.questionForm.value = {
        question: 'Explique',
        question_type: 'simple_choice',
        score: 5,
        options: ['A', 'B'],
        correct_answer_multiple: [],
        correct_answer_simple: 0,
      }

      await wizard.updateQuestion()

      expect(examQuestionService.update).toHaveBeenCalledWith(7, expect.any(Object))
      expect(wizard.questions.value[0]).toEqual(updated)
      expect(wizard.questions.value[1].id).toBe(8)
      expect(wizard.showQuestionForm.value).toBe(false)
      expect(wizard.editingQuestionId.value).toBeNull()
    })
  })

  describe('perguntas — deleteQuestion', () => {
    beforeEach(() => {
      vi.stubGlobal('confirm', vi.fn(() => true))
    })

    it('remove a pergunta da lista em caso de sucesso', async () => {
      examQuestionService.delete.mockResolvedValue({})
      const wizard = makeWizard()
      wizard.questions.value = [{ id: 1 }, { id: 2 }]

      await wizard.deleteQuestion(1)

      expect(wizard.questions.value).toHaveLength(1)
      expect(wizard.questions.value[0].id).toBe(2)
    })
  })

  describe('finish', () => {
    it('navega pra tela de edição da prova sem publicar (is_active continua false)', async () => {
      const wizard = makeWizard()
      wizard.examId.value = 42

      await wizard.finish()

      expect(examService.update).not.toHaveBeenCalled()
      expect(wizard.router.push).toHaveBeenCalledWith({
        name: 'exam-edit',
        params: { courseId: '10', examId: 42 },
      })
    })

    it('publica a prova (PUT is_active: true) quando o toggle da etapa 4 está ligado', async () => {
      examService.update.mockResolvedValue({})
      const wizard = makeWizard()
      wizard.examId.value = 42
      fillInfo(wizard)
      fillConfig(wizard)
      wizard.form.value.is_active = true

      await wizard.finish()

      expect(examService.update).toHaveBeenCalledWith(42, expect.objectContaining({ is_active: true }))
      expect(examService.update.mock.calls[0][1]).not.toHaveProperty('course_id')
      expect(wizard.toast.success).toHaveBeenCalled()
      expect(wizard.router.push).toHaveBeenCalledWith({
        name: 'exam-edit',
        params: { courseId: '10', examId: 42 },
      })
    })

    it('não navega quando falha ao publicar', async () => {
      examService.update.mockRejectedValue({ response: { data: { message: 'Erro ao publicar' } } })
      const wizard = makeWizard()
      wizard.examId.value = 42
      wizard.form.value.is_active = true

      await wizard.finish()

      expect(wizard.toast.error).toHaveBeenCalledWith('Erro ao publicar')
      expect(wizard.router.push).not.toHaveBeenCalled()
    })

    it('pede confirmação quando há um rascunho de pergunta não salvo', async () => {
      vi.stubGlobal('confirm', vi.fn(() => false))
      const wizard = makeWizard()
      wizard.examId.value = 42
      wizard.showQuestionForm.value = true
      wizard.questionForm.value.question = 'Rascunho'

      await wizard.finish()

      expect(wizard.router.push).not.toHaveBeenCalled()
    })

    it('segue em frente quando o usuário confirma o descarte do rascunho', async () => {
      vi.stubGlobal('confirm', vi.fn(() => true))
      const wizard = makeWizard()
      wizard.examId.value = 42
      wizard.showQuestionForm.value = true
      wizard.questionForm.value.question = 'Rascunho'

      await wizard.finish()

      expect(wizard.router.push).toHaveBeenCalled()
    })
  })
})
