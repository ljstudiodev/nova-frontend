import { setActivePinia, createPinia } from 'pinia'
import { useExamStore } from '@/stores/exam.store'

beforeEach(() => {
  localStorage.clear()
  setActivePinia(createPinia())
})

describe('exam.store — estado inicial', () => {
  it('começa sem exame ativo', () => {
    const store = useExamStore()
    expect(store.currentExam).toBeNull()
    expect(store.currentQuestionIndex).toBe(0)
    expect(store.userAnswers).toEqual({})
    expect(store.timeRemaining).toBeNull()
  })
})

describe('exam.store — getExam', () => {
  it('carrega exame simples existente e reseta o estado', () => {
    const store = useExamStore()
    const exam = store.getExam('simple', 1)

    expect(exam).not.toBeNull()
    expect(exam.type).toBe('simple')
    expect(store.currentExam).toBe(exam)
    expect(store.currentQuestionIndex).toBe(0)
    expect(store.userAnswers).toEqual({})
  })

  it('carrega exame final existente com timeLimit', () => {
    const store = useExamStore()
    const exam = store.getExam('final', 1)

    expect(exam.timeLimit).toBe(3600)
    expect(store.timeRemaining).toBe(3600)
  })

  it('cria exame final com fallback para id desconhecido', () => {
    const store = useExamStore()
    const exam = store.getExam('final', 99)

    expect(exam).not.toBeNull()
    expect(exam.id).toBe(99)
    expect(exam.courseId).toBe(99)
  })

  it('cria exame simples com fallback para id desconhecido', () => {
    const store = useExamStore()
    const exam = store.getExam('simple', 42)

    expect(exam.id).toBe(42)
    expect(exam.nodeId).toBe(42)
  })
})

describe('exam.store — saveAnswer', () => {
  it('armazena a resposta do usuário pelo id da questão', () => {
    const store = useExamStore()
    store.saveAnswer(1, 'a')
    store.saveAnswer(2, true)

    expect(store.userAnswers[1]).toBe('a')
    expect(store.userAnswers[2]).toBe(true)
  })

  it('sobrescreve resposta anterior', () => {
    const store = useExamStore()
    store.saveAnswer(1, 'a')
    store.saveAnswer(1, 'b')
    expect(store.userAnswers[1]).toBe('b')
  })
})

describe('exam.store — calculateScore', () => {
  it('retorna 0 sem exame ativo', () => {
    const store = useExamStore()
    expect(store.calculateScore()).toBe(0)
  })

  it('calcula 100% quando todas as respostas múltipla escolha estão corretas', () => {
    const store = useExamStore()
    store.getExam('simple', 1) // 3 questões: id 1 (multiple), id 2 (trueFalse), id 3 (multiple)

    store.saveAnswer(1, 'a')    // correto
    store.saveAnswer(2, false)  // correto
    store.saveAnswer(3, 'c')    // correto

    expect(store.calculateScore()).toBe(100)
  })

  it('calcula 0% quando todas as respostas estão erradas', () => {
    const store = useExamStore()
    store.getExam('simple', 1)

    store.saveAnswer(1, 'b')   // errado (correto é 'a')
    store.saveAnswer(2, true)  // errado (correto é false)
    store.saveAnswer(3, 'a')   // errado (correto é 'c')

    expect(store.calculateScore()).toBe(0)
  })

  it('calcula porcentagem parcial corretamente', () => {
    const store = useExamStore()
    store.getExam('simple', 1) // 3 questões

    store.saveAnswer(1, 'a')   // correto
    store.saveAnswer(2, false) // correto
    store.saveAnswer(3, 'a')   // errado

    // 2/3 = 66,67% → arredondado para 67
    expect(store.calculateScore()).toBe(67)
  })

  it('valida resposta do tipo dragdrop corretamente', () => {
    const store = useExamStore()
    // Exame de módulo tem questão dragdrop (id 3 — 4 itens com correctOrder 1,2,3,4)
    store.getExam('module', 1)

    store.saveAnswer(1, 'a')    // multiple — correto
    store.saveAnswer(2, true)   // trueFalse — correto
    store.saveAnswer(3, ['1', '2', '3', '4']) // dragdrop — ordem correta
    store.saveAnswer(4, 'b')    // multiple — correto
    store.saveAnswer(5, false)  // trueFalse — correto

    expect(store.calculateScore()).toBe(100)
  })
})

describe('exam.store — submitExam', () => {
  it('retorna resultado com passed=true quando score >= passingScore', () => {
    const store = useExamStore()
    store.getExam('simple', 1) // passingScore = 70

    store.saveAnswer(1, 'a')
    store.saveAnswer(2, false)
    store.saveAnswer(3, 'c')

    const result = store.submitExam()

    expect(result.score).toBe(100)
    expect(result.passed).toBe(true)
    expect(result.examId).toBe(1)
    expect(result.submittedAt).toBeDefined()
  })

  it('retorna passed=false quando score < passingScore', () => {
    const store = useExamStore()
    store.getExam('simple', 1)

    store.saveAnswer(1, 'b') // errado
    store.saveAnswer(2, true) // errado
    store.saveAnswer(3, 'a')  // errado

    const result = store.submitExam()
    expect(result.passed).toBe(false)
    expect(result.score).toBe(0)
  })

  it('salva resultado no localStorage', () => {
    const store = useExamStore()
    store.getExam('simple', 1)
    store.saveAnswer(1, 'a')
    store.saveAnswer(2, false)
    store.saveAnswer(3, 'c')
    store.submitExam()

    const saved = JSON.parse(localStorage.getItem('exam_results'))
    expect(saved['simple_1']).toBeDefined()
    expect(saved['simple_1'].passed).toBe(true)
  })
})

describe('exam.store — getExamResult', () => {
  it('retorna undefined para exame não realizado', () => {
    const store = useExamStore()
    expect(store.getExamResult('simple', 999)).toBeUndefined()
  })

  it('retorna o resultado após submitExam', () => {
    const store = useExamStore()
    store.getExam('simple', 1)
    store.saveAnswer(1, 'a')
    store.saveAnswer(2, false)
    store.saveAnswer(3, 'c')
    store.submitExam()

    const result = store.getExamResult('simple', 1)
    expect(result).toBeDefined()
    expect(result.score).toBe(100)
  })
})

describe('exam.store — resetExam', () => {
  it('limpa todo o estado do exame', () => {
    const store = useExamStore()
    store.getExam('final', 1)
    store.saveAnswer(1, 'a')

    store.resetExam()

    expect(store.currentExam).toBeNull()
    expect(store.currentQuestionIndex).toBe(0)
    expect(store.userAnswers).toEqual({})
    expect(store.timeRemaining).toBeNull()
  })
})

describe('exam.store — persistência', () => {
  it('carrega resultados salvos do localStorage na inicialização', () => {
    localStorage.setItem(
      'exam_results',
      JSON.stringify({ final_5: { score: 90, passed: true } }),
    )
    setActivePinia(createPinia())
    const store = useExamStore()

    expect(store.examResults['final_5']).toBeDefined()
    expect(store.examResults['final_5'].score).toBe(90)
  })
})
