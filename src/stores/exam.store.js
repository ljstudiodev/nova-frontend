import { defineStore } from 'pinia'
import { ref, computed } from 'vue'

export const useExamStore = defineStore('exam', () => {
  const mockExams = ref({
    simple: {
      1: {
        id: 1,
        nodeId: 1,
        title: 'Prova de exemplo 1',
        type: 'simple',
        passingScore: 70,
        timeLimit: null,
        questions: [
          {
            id: 1,
            type: 'multiple',
            question: 'Pergunta de exemplo 1',
            options: [
              { id: 'a', text: 'Alternativa A' },
              { id: 'b', text: 'Alternativa B' },
              { id: 'c', text: 'Alternativa C' },
              { id: 'd', text: 'Alternativa D' },
            ],
            correctAnswer: 'a',
          },
          {
            id: 2,
            type: 'trueFalse',
            question: 'Pergunta de exemplo 2',
            correctAnswer: false,
          },
          {
            id: 3,
            type: 'multiple',
            question: 'Pergunta de exemplo 3',
            options: [
              { id: 'a', text: 'Alternativa A' },
              { id: 'b', text: 'Alternativa B' },
              { id: 'c', text: 'Alternativa C' },
              { id: 'd', text: 'Alternativa D' },
            ],
            correctAnswer: 'c',
          },
        ],
      },
    },
    module: {
      1: {
        id: 1,
        nodeId: 1,
        title: 'Prova de exemplo 2',
        type: 'module',
        passingScore: 70,
        timeLimit: null,
        questions: [
          {
            id: 1,
            type: 'multiple',
            question: 'Pergunta de exemplo 4',
            options: [
              { id: 'a', text: 'Alternativa A' },
              { id: 'b', text: 'Alternativa B' },
              { id: 'c', text: 'Alternativa C' },
              { id: 'd', text: 'Alternativa D' },
            ],
            correctAnswer: 'a',
          },
          {
            id: 2,
            type: 'trueFalse',
            question: 'Pergunta de exemplo 5',
            correctAnswer: true,
          },
          {
            id: 3,
            type: 'dragdrop',
            question: 'Pergunta de exemplo 6',
            items: [
              { id: '1', text: 'Item 1', correctOrder: 1 },
              { id: '2', text: 'Item 2', correctOrder: 2 },
              { id: '3', text: 'Item 3', correctOrder: 3 },
              { id: '4', text: 'Item 4', correctOrder: 4 },
            ],
          },
          {
            id: 4,
            type: 'multiple',
            question: 'Pergunta de exemplo 7',
            options: [
              { id: 'a', text: 'Alternativa A' },
              { id: 'b', text: 'Alternativa B' },
              { id: 'c', text: 'Alternativa C' },
              { id: 'd', text: 'Alternativa D' },
            ],
            correctAnswer: 'b',
          },
          {
            id: 5,
            type: 'trueFalse',
            question: 'Pergunta de exemplo 8',
            correctAnswer: false,
          },
        ],
      },
    },
    final: {
      1: {
        id: 1,
        courseId: 1,
        title: 'Prova de exemplo 3',
        type: 'final',
        passingScore: 70,
        timeLimit: 3600,
        questions: [
          {
            id: 1,
            type: 'multiple',
            question: 'Pergunta de exemplo 9',
            options: [
              { id: 'a', text: 'Alternativa A' },
              { id: 'b', text: 'Alternativa B' },
              { id: 'c', text: 'Alternativa C' },
              { id: 'd', text: 'Alternativa D' },
            ],
            correctAnswer: 'c',
          },
          {
            id: 2,
            type: 'trueFalse',
            question: 'Pergunta de exemplo 10',
            correctAnswer: true,
          },
          {
            id: 3,
            type: 'dragdrop',
            question: 'Pergunta de exemplo 11',
            items: [
              { id: '1', text: 'Item 1', correctOrder: 1 },
              { id: '2', text: 'Item 2', correctOrder: 2 },
              { id: '3', text: 'Item 3', correctOrder: 3 },
              { id: '4', text: 'Item 4', correctOrder: 4 },
            ],
          },
          {
            id: 4,
            type: 'multiple',
            question: 'Pergunta de exemplo 12',
            options: [
              { id: 'a', text: 'Alternativa A' },
              { id: 'b', text: 'Alternativa B' },
              { id: 'c', text: 'Alternativa C' },
              { id: 'd', text: 'Alternativa D' },
            ],
            correctAnswer: 'a',
          },
          {
            id: 5,
            type: 'trueFalse',
            question: 'Pergunta de exemplo 13',
            correctAnswer: true,
          },
          {
            id: 6,
            type: 'multiple',
            question: 'Pergunta de exemplo 14',
            options: [
              { id: 'a', text: 'Alternativa A' },
              { id: 'b', text: 'Alternativa B' },
              { id: 'c', text: 'Alternativa C' },
              { id: 'd', text: 'Alternativa D' },
            ],
            correctAnswer: 'a',
          },
          {
            id: 7,
            type: 'dragdrop',
            question: 'Pergunta de exemplo 15',
            items: [
              { id: '1', text: 'Item 1', correctOrder: 1 },
              { id: '2', text: 'Item 2', correctOrder: 2 },
              { id: '3', text: 'Item 3', correctOrder: 3 },
            ],
          },
          {
            id: 8,
            type: 'trueFalse',
            question: 'Pergunta de exemplo 16',
            correctAnswer: true,
          },
          {
            id: 9,
            type: 'multiple',
            question: 'Pergunta de exemplo 17',
            options: [
              { id: 'a', text: 'Alternativa A' },
              { id: 'b', text: 'Alternativa B' },
              { id: 'c', text: 'Alternativa C' },
              { id: 'd', text: 'Alternativa D' },
            ],
            correctAnswer: 'a',
          },
          {
            id: 10,
            type: 'trueFalse',
            question: 'Pergunta de exemplo 18',
            correctAnswer: true,
          },
        ],
      },
    },
  })

  const userAnswers = ref({})
  const examResults = ref({})
  const currentExam = ref(null)
  const currentQuestionIndex = ref(0)
  const timeRemaining = ref(null)

  const getExam = (type, id) => {
    let exam = mockExams.value[type]?.[id]

    if (!exam && type === 'final') {
      exam = JSON.parse(JSON.stringify(mockExams.value.final[1]))
      exam.id = id
      exam.courseId = id
    }

    if (!exam && type === 'simple') {
      exam = JSON.parse(JSON.stringify(mockExams.value.simple[1]))
      exam.id = id
      exam.nodeId = id
    }

    if (exam) {
      currentExam.value = exam
      currentQuestionIndex.value = 0
      userAnswers.value = {}

      if (exam.timeLimit) {
        timeRemaining.value = exam.timeLimit
      }
    }

    return exam
  }

  const saveAnswer = (questionId, answer) => {
    userAnswers.value[questionId] = answer
  }

  const calculateScore = () => {
    if (!currentExam.value) return 0

    let correct = 0
    const total = currentExam.value.questions.length

    currentExam.value.questions.forEach((question) => {
      const userAnswer = userAnswers.value[question.id]

      if (question.type === 'multiple' || question.type === 'trueFalse') {
        if (userAnswer === question.correctAnswer) {
          correct++
        }
      } else if (question.type === 'dragdrop') {
        const isCorrect = question.items.every((item, index) => {
          const userOrder = userAnswer?.findIndex((id) => id === item.id)
          return userOrder === item.correctOrder - 1
        })
        if (isCorrect) correct++
      }
    })

    return Math.round((correct / total) * 100)
  }

  const submitExam = () => {
    const score = calculateScore()
    const passed = score >= currentExam.value.passingScore

    const result = {
      examId: currentExam.value.id,
      examType: currentExam.value.type,
      score,
      passed,
      answers: { ...userAnswers.value },
      submittedAt: new Date().toISOString(),
    }

    const key = `${currentExam.value.type}_${currentExam.value.id}`
    examResults.value[key] = result

    saveResultsToLocalStorage()

    return result
  }

  const getExamResult = (type, id) => {
    const key = `${type}_${id}`
    return examResults.value[key]
  }

  const canTakeFinalExam = (courseId) => {
    const result = getExamResult('final', courseId)
    return !result || currentExam.value?.type === 'final'
  }

  const saveResultsToLocalStorage = () => {
    try {
      localStorage.setItem('exam_results', JSON.stringify(examResults.value))
    } catch {
      // localStorage unavailable — results exist only in memory
    }
  }

  const loadResultsFromLocalStorage = () => {
    try {
      const saved = localStorage.getItem('exam_results')
      if (saved) {
        examResults.value = JSON.parse(saved)
      }
    } catch {
      // localStorage unreadable — start with empty results
    }
  }

  const resetExam = () => {
    currentExam.value = null
    currentQuestionIndex.value = 0
    userAnswers.value = {}
    timeRemaining.value = null
  }

  loadResultsFromLocalStorage()

  return {
    currentExam,
    currentQuestionIndex,
    userAnswers,
    examResults,
    timeRemaining,
    getExam,
    saveAnswer,
    calculateScore,
    submitExam,
    getExamResult,
    canTakeFinalExam,
    resetExam,
  }
})
