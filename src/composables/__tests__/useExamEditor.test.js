import { describe, it, expect, vi, beforeEach } from 'vitest'
import { ref, computed } from 'vue'
import { useExamEditor } from '../useExamEditor'

// ── Service mocks ────────────────────────────────────────────────────────────
vi.mock('@/services/exam.service', () => ({
  default: {
    show: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
  },
}))

vi.mock('@/services/examQuestion.service', () => ({
  default: {
    listByExam: vi.fn(),
    create: vi.fn(),
    delete: vi.fn(),
  },
}))

import examService from '@/services/exam.service'
import examQuestionService from '@/services/examQuestion.service'

// ── Factory ──────────────────────────────────────────────────────────────────
const makeToast = () => ({
  success: vi.fn(),
  error: vi.fn(),
  warning: vi.fn(),
})

const makeAuthStore = (userId = 1) => ({
  user: { id: userId },
})

function makeEditor({ examIdValue = 7 } = {}) {
  const courseId = computed(() => '10')
  const examId = ref(examIdValue)
  const toast = makeToast()
  const authStore = makeAuthStore()

  const editor = useExamEditor({ courseId, examId, authStore, toast })
  return { ...editor, examId, toast, authStore }
}

// ─────────────────────────────────────────────────────────────────────────────

describe('useExamEditor', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.stubGlobal('confirm', vi.fn(() => true))
  })

  // ── questionTypeLabel ──────────────────────────────────────────────────────
  describe('questionTypeLabel', () => {
    it('returns the correct label for known types', () => {
      const { questionTypeLabel } = makeEditor()
      expect(questionTypeLabel('multiple_choice')).toBe('Múltipla escolha')
      expect(questionTypeLabel('simple_choice')).toBe('Escolha simples')
    })

    it('returns the raw type string for unknown types', () => {
      const { questionTypeLabel } = makeEditor()
      expect(questionTypeLabel('unknown_type')).toBe('unknown_type')
    })
  })

  // ── onQuestionTypeChange ───────────────────────────────────────────────────
  describe('onQuestionTypeChange', () => {
    it('resets all answer fields and clears qErrors', () => {
      const { questionForm, qErrors, onQuestionTypeChange } = makeEditor()
      questionForm.value.correct_answer_multiple = [0, 1]
      questionForm.value.correct_answer_simple = 0
      qErrors.value = { question: 'erro' }
      questionForm.value.question_type = 'simple_choice'

      onQuestionTypeChange()

      expect(questionForm.value.correct_answer_multiple).toEqual([])
      expect(questionForm.value.correct_answer_simple).toBeNull()
      expect(qErrors.value).toEqual({})
    })

    it('restores minimum 2 options when they were emptied', () => {
      const { questionForm, onQuestionTypeChange } = makeEditor()
      questionForm.value.options = []
      questionForm.value.question_type = 'simple_choice'
      onQuestionTypeChange()
      expect(questionForm.value.options.length).toBeGreaterThanOrEqual(2)
    })
  })

  // ── addOption / removeOption ───────────────────────────────────────────────
  describe('addOption', () => {
    it('appends an empty string to options', () => {
      const { questionForm, addOption } = makeEditor()
      const before = questionForm.value.options.length
      addOption()
      expect(questionForm.value.options.length).toBe(before + 1)
      expect(questionForm.value.options.at(-1)).toBe('')
    })
  })

  describe('removeOption', () => {
    it('does nothing when there are only 2 options', () => {
      const { questionForm, removeOption } = makeEditor()
      questionForm.value.options = ['A', 'B']
      removeOption(0)
      expect(questionForm.value.options).toEqual(['A', 'B'])
    })

    it('removes the option at the given index', () => {
      const { questionForm, removeOption } = makeEditor()
      questionForm.value.options = ['A', 'B', 'C']
      removeOption(1)
      expect(questionForm.value.options).toEqual(['A', 'C'])
    })

    it('adjusts correct_answer_multiple indices after removal', () => {
      const { questionForm, removeOption } = makeEditor()
      questionForm.value.options = ['A', 'B', 'C']
      questionForm.value.correct_answer_multiple = [0, 2]
      removeOption(1) // remove 'B'; index 2 → 1
      expect(questionForm.value.correct_answer_multiple).toEqual([0, 1])
    })

    it('nullifies correct_answer_simple when its option is removed', () => {
      const { questionForm, removeOption } = makeEditor()
      questionForm.value.options = ['A', 'B', 'C']
      questionForm.value.correct_answer_simple = 1
      removeOption(1)
      expect(questionForm.value.correct_answer_simple).toBeNull()
    })

    it('decrements correct_answer_simple when a prior option is removed', () => {
      const { questionForm, removeOption } = makeEditor()
      questionForm.value.options = ['A', 'B', 'C']
      questionForm.value.correct_answer_simple = 2
      removeOption(0) // remove 'A'; index 2 → 1
      expect(questionForm.value.correct_answer_simple).toBe(1)
    })
  })

  // ── cancelQuestionForm ─────────────────────────────────────────────────────
  describe('cancelQuestionForm', () => {
    it('hides the form and resets questionForm/qErrors', () => {
      const { showQuestionForm, questionForm, qErrors, cancelQuestionForm } = makeEditor()
      showQuestionForm.value = true
      questionForm.value.question = 'some text'
      qErrors.value = { question: 'erro' }

      cancelQuestionForm()

      expect(showQuestionForm.value).toBe(false)
      expect(questionForm.value.question).toBe('')
      expect(qErrors.value).toEqual({})
    })
  })

  // ── buildQuestionPayload ───────────────────────────────────────────────────
  describe('buildQuestionPayload', () => {
    it('builds multiple_choice payload with options/correct_answer as real array/object (not string)', () => {
      const { questionForm, buildQuestionPayload } = makeEditor({ examIdValue: 5 })
      questionForm.value.question_type = 'multiple_choice'
      questionForm.value.question = 'Quais?'
      questionForm.value.score = 10
      questionForm.value.options = ['A', 'B', 'C']
      questionForm.value.correct_answer_multiple = [0, 2]

      const payload = buildQuestionPayload()

      expect(payload.exam_id).toBe(5)
      expect(payload.options).toEqual({ 0: 'A', 1: 'B', 2: 'C' })
      expect(Array.isArray(payload.correct_answer)).toBe(true)
      expect(payload.correct_answer).toEqual([0, 2])
    })

    it('builds simple_choice payload with correct_answer as a number', () => {
      const { questionForm, buildQuestionPayload } = makeEditor({ examIdValue: 5 })
      questionForm.value.question_type = 'simple_choice'
      questionForm.value.question = 'Qual?'
      questionForm.value.score = 5
      questionForm.value.options = ['A', 'B']
      questionForm.value.correct_answer_simple = 1

      const payload = buildQuestionPayload()

      expect(payload.correct_answer).toBe(1)
    })

    it('remove opções em branco do final antes de montar o payload', () => {
      const { questionForm, buildQuestionPayload } = makeEditor({ examIdValue: 5 })
      questionForm.value.question_type = 'simple_choice'
      questionForm.value.question = 'Qual?'
      questionForm.value.score = 5
      questionForm.value.options = ['A', 'B', '']
      questionForm.value.correct_answer_simple = 1

      const payload = buildQuestionPayload()

      expect(payload.options).toEqual({ 0: 'A', 1: 'B' })
    })
  })

  // ── validateExamForm ───────────────────────────────────────────────────────
  describe('validateExamForm', () => {
    it('returns true when all required fields are filled', () => {
      const { examData, validateExamForm } = makeEditor()
      examData.value = { name: 'Prova', description: 'Desc', duration_minutes: 60, passing_score: 70, max_attempts: 3, is_active: true }
      expect(validateExamForm()).toBe(true)
    })

    it('returns false and populates errors for empty fields', () => {
      const { examData, errors, validateExamForm } = makeEditor()
      examData.value = { name: '', description: '', duration_minutes: null, passing_score: null, max_attempts: null, is_active: false }
      const result = validateExamForm()
      expect(result).toBe(false)
      expect(errors.value.name).toBeTruthy()
      expect(errors.value.description).toBeTruthy()
      expect(errors.value.duration_minutes).toBeTruthy()
      expect(errors.value.passing_score).toBeTruthy()
      expect(errors.value.max_attempts).toBeTruthy()
    })

    it('allows passing_score of 0', () => {
      const { examData, errors, validateExamForm } = makeEditor()
      examData.value = { name: 'P', description: 'D', duration_minutes: 60, passing_score: 0, max_attempts: 3, is_active: false }
      validateExamForm()
      expect(errors.value.passing_score).toBeUndefined()
    })
  })

  // ── validateQuestionForm ───────────────────────────────────────────────────
  describe('validateQuestionForm', () => {
    it('returns true for a fully filled simple_choice question', () => {
      const { questionForm, validateQuestionForm } = makeEditor()
      questionForm.value = {
        question: 'Pergunta?',
        question_type: 'simple_choice',
        score: 10,
        options: ['A', 'B'],
        correct_answer_multiple: [],
        correct_answer_simple: 0,
      }
      expect(validateQuestionForm()).toBe(true)
    })

    it('errors when question text is empty', () => {
      const { questionForm, qErrors, validateQuestionForm } = makeEditor()
      questionForm.value.question = ''
      questionForm.value.question_type = 'simple_choice'
      questionForm.value.score = 10
      questionForm.value.options = ['A', 'B']
      questionForm.value.correct_answer_simple = 0
      validateQuestionForm()
      expect(qErrors.value.question).toBeTruthy()
    })

    it('errors when less than 2 non-empty options', () => {
      const { questionForm, qErrors, validateQuestionForm } = makeEditor()
      questionForm.value = {
        question: 'Q',
        question_type: 'multiple_choice',
        score: 5,
        options: ['A', ''],
        correct_answer_multiple: [0],
        correct_answer_simple: null,
      }
      validateQuestionForm()
      expect(qErrors.value.options).toBeTruthy()
    })

    it('errors when no correct answer selected for multiple_choice', () => {
      const { questionForm, qErrors, validateQuestionForm } = makeEditor()
      questionForm.value = {
        question: 'Q',
        question_type: 'multiple_choice',
        score: 5,
        options: ['A', 'B'],
        correct_answer_multiple: [],
        correct_answer_simple: null,
      }
      validateQuestionForm()
      expect(qErrors.value.correct_answer).toBeTruthy()
    })

    it('errors when no correct answer selected for simple_choice', () => {
      const { questionForm, qErrors, validateQuestionForm } = makeEditor()
      questionForm.value = {
        question: 'Q',
        question_type: 'simple_choice',
        score: 10,
        options: ['A', 'B'],
        correct_answer_multiple: [],
        correct_answer_simple: null,
      }
      validateQuestionForm()
      expect(qErrors.value.correct_answer).toBeTruthy()
    })
  })

  // ── loadExam ───────────────────────────────────────────────────────────────
  describe('loadExam', () => {
    it('populates examData from service response', async () => {
      const fakeExam = {
        name: 'Prova Final',
        description: 'Desc',
        duration_minutes: 90,
        passing_score: 75,
        max_attempts: 2,
        is_active: true,
      }
      examService.show.mockResolvedValue({ data: fakeExam })
      examQuestionService.listByExam.mockResolvedValue({ data: [] })

      const { loadExam, examData, isLoading } = makeEditor({ examIdValue: 3 })
      expect(isLoading.value).toBe(false)
      await loadExam()
      expect(isLoading.value).toBe(false)
      expect(examData.value.name).toBe('Prova Final')
      expect(examData.value.is_active).toBe(true)
    })

    it('sets loadError on failure', async () => {
      examService.show.mockRejectedValue(new Error('network'))
      const { loadExam, loadError } = makeEditor({ examIdValue: 3 })
      await loadExam()
      expect(loadError.value).toBeTruthy()
    })
  })

  // ── saveExam ───────────────────────────────────────────────────────────────
  describe('saveExam', () => {
    it('shows warning and returns early when validation fails', async () => {
      const { saveExam, toast } = makeEditor()
      // examData starts with empty fields → invalid
      await saveExam()
      expect(toast.warning).toHaveBeenCalled()
      expect(examService.update).not.toHaveBeenCalled()
    })

    it('calls examService.update with the exam id', async () => {
      examService.update.mockResolvedValue({})
      const { examData, saveExam, toast } = makeEditor({ examIdValue: 7 })
      examData.value = { name: 'P', description: 'D', duration_minutes: 60, passing_score: 70, max_attempts: 3, is_active: true }
      await saveExam()
      expect(examService.update).toHaveBeenCalledWith(7, expect.objectContaining({ name: 'P' }))
      expect(toast.success).toHaveBeenCalled()
    })

    it('o PATCH da prova não leva course_id (o backend o proíbe)', async () => {
      examService.update.mockResolvedValue({})
      const { examData, saveExam } = makeEditor({ examIdValue: 7 })
      examData.value = { name: 'P', description: 'D', duration_minutes: 60, passing_score: 70, max_attempts: 3, is_active: true }
      await saveExam()
      const payload = examService.update.mock.calls[0][1]
      expect(payload).not.toHaveProperty('course_id')
      expect(payload).not.toHaveProperty('node_id')
      expect(payload).toMatchObject({ name: 'P', description: 'D', duration_minutes: 60, max_attempts: 3 })
    })

    it('calls toast.error on API failure', async () => {
      examService.update.mockRejectedValue({ response: { data: { message: 'Erro X' } } })
      const { examData, saveExam, toast } = makeEditor({ examIdValue: 7 })
      examData.value = { name: 'P', description: 'D', duration_minutes: 60, passing_score: 70, max_attempts: 3, is_active: true }
      await saveExam()
      expect(toast.error).toHaveBeenCalledWith('Erro X')
    })
  })

  // ── createQuestion ─────────────────────────────────────────────────────────
  describe('createQuestion', () => {
    it('does not call service when validation fails', async () => {
      const { createQuestion } = makeEditor({ examIdValue: 5 })
      // questionForm starts with empty required fields
      await createQuestion()
      expect(examQuestionService.create).not.toHaveBeenCalled()
    })

    it('adds the new question to the list on success', async () => {
      const newQ = { id: 99, question: 'Q?', question_type: 'simple_choice', score: 10 }
      examQuestionService.create.mockResolvedValue({ data: newQ })

      const { questionForm, questions, createQuestion, toast } = makeEditor({ examIdValue: 5 })
      questionForm.value = {
        question: 'Q?',
        question_type: 'simple_choice',
        score: 10,
        options: ['A', 'B'],
        correct_answer_multiple: [],
        correct_answer_simple: 0,
      }

      await createQuestion()

      expect(questions.value).toHaveLength(1)
      expect(questions.value[0].id).toBe(99)
      expect(toast.success).toHaveBeenCalled()
    })

    it('calls toast.error on API failure', async () => {
      examQuestionService.create.mockRejectedValue({ response: { data: { message: 'Falhou' } } })

      const { questionForm, createQuestion, toast } = makeEditor({ examIdValue: 5 })
      questionForm.value = {
        question: 'Q?',
        question_type: 'simple_choice',
        score: 10,
        options: ['A', 'B'],
        correct_answer_multiple: [],
        correct_answer_simple: 0,
      }

      await createQuestion()
      expect(toast.error).toHaveBeenCalledWith('Falhou')
    })
  })

  // ── deleteQuestion ─────────────────────────────────────────────────────────
  describe('deleteQuestion', () => {
    it('removes the question from the list on success', async () => {
      examQuestionService.delete.mockResolvedValue({})

      const { questions, deleteQuestion, toast } = makeEditor({ examIdValue: 5 })
      questions.value = [{ id: 1 }, { id: 2 }]

      await deleteQuestion(1)

      expect(questions.value).toHaveLength(1)
      expect(questions.value[0].id).toBe(2)
      expect(toast.success).toHaveBeenCalled()
    })

    it('does not delete when user cancels the confirm dialog', async () => {
      vi.stubGlobal('confirm', vi.fn(() => false))

      const { questions, deleteQuestion } = makeEditor({ examIdValue: 5 })
      questions.value = [{ id: 1 }]

      await deleteQuestion(1)

      expect(examQuestionService.delete).not.toHaveBeenCalled()
      expect(questions.value).toHaveLength(1)
    })

    it('calls toast.error on API failure', async () => {
      examQuestionService.delete.mockRejectedValue(new Error('network'))

      const { questions, deleteQuestion, toast } = makeEditor({ examIdValue: 5 })
      questions.value = [{ id: 1 }]

      await deleteQuestion(1)
      expect(toast.error).toHaveBeenCalled()
    })
  })
})
