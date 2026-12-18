import { setActivePinia, createPinia } from 'pinia'
import { useUserCoursesStore } from '@/stores/userCourses.store'
import paymentService from '@/services/payment.service'

vi.mock('@/services/payment.service', () => ({
  default: { enrollInFreeCourse: vi.fn() },
}))

const makeCourse = (overrides = {}) => ({
  id: 1,
  title: 'Curso A',
  lessons_count: 10,
  ...overrides,
})

beforeEach(() => {
  vi.clearAllMocks()
  localStorage.clear()
  setActivePinia(createPinia())
})

describe('userCourses.store — estado inicial', () => {
  it('começa com lista vazia', () => {
    const store = useUserCoursesStore()
    expect(store.enrolledCourses).toEqual([])
    expect(store.coursesCount).toBe(0)
  })
})

describe('userCourses.store — enrollFreeCourse', () => {
  it('chama a API e, em caso de sucesso, espelha a matrícula localmente', async () => {
    const payment = { data: { transaction_id: 'free_1', status: 'pending' } }
    paymentService.enrollInFreeCourse.mockResolvedValue(payment)
    const store = useUserCoursesStore()

    const result = await store.enrollFreeCourse(makeCourse({ id: 9 }), 7)

    expect(paymentService.enrollInFreeCourse).toHaveBeenCalledWith({ userId: 7, courseId: 9 })
    expect(result).toBe(payment)
    expect(store.isCourseEnrolled(9)).toBe(true)
    expect(store.getCourse(9).status).toBe('in-progress')
  })

  it('quando a API recusa, propaga o erro e NÃO matricula localmente', async () => {
    const error = { response: { status: 422, data: { message: 'FREE must have value 0' } } }
    paymentService.enrollInFreeCourse.mockRejectedValue(error)
    const store = useUserCoursesStore()

    await expect(store.enrollFreeCourse(makeCourse({ id: 9 }), 7)).rejects.toBe(error)

    expect(store.isCourseEnrolled(9)).toBe(false)
    expect(store.enrolledCourses).toHaveLength(0)
  })
})

describe('userCourses.store — setEnrolledCourses (lista vinda do servidor)', () => {
  it('substitui a lista local pela do servidor', () => {
    const store = useUserCoursesStore()
    store.enrollCourse(makeCourse({ id: 1 }))

    store.setEnrolledCourses([makeCourse({ id: 2 })])

    expect(store.enrolledCourses.map((c) => c.id)).toEqual([2])
    expect(store.isCourseEnrolled(1)).toBe(false)
  })

  it('atualiza o cache do navegador com o snapshot do servidor', () => {
    const store = useUserCoursesStore()
    store.enrollCourse(makeCourse({ id: 1 }))

    store.setEnrolledCourses([makeCourse({ id: 2 })])

    expect(JSON.parse(localStorage.getItem('enrolled-courses')).map((c) => c.id)).toEqual([2])
  })

  it('um cache lido depois não ressuscita cursos que o servidor não informa mais', () => {
    const store = useUserCoursesStore()
    store.enrollCourse(makeCourse({ id: 1 }))
    store.setEnrolledCourses([makeCourse({ id: 2 })])

    store.loadFromLocalStorage()

    expect(store.enrolledCourses.map((c) => c.id)).toEqual([2])
  })

  it('lista vazia do servidor limpa o cache', () => {
    const store = useUserCoursesStore()
    store.enrollCourse(makeCourse({ id: 1 }))

    store.setEnrolledCourses([])

    expect(JSON.parse(localStorage.getItem('enrolled-courses'))).toEqual([])
    expect(store.coursesCount).toBe(0)
  })
})

describe('userCourses.store — enrollCourse', () => {
  it('matricula um novo curso com valores padrão', () => {
    const store = useUserCoursesStore()
    store.enrollCourse(makeCourse())

    expect(store.enrolledCourses).toHaveLength(1)
    expect(store.enrolledCourses[0].progress).toBe(0)
    expect(store.enrolledCourses[0].status).toBe('in-progress')
    expect(store.enrolledCourses[0].enrolledAt).toBeDefined()
  })

  it('ignora matrícula duplicada', () => {
    const store = useUserCoursesStore()
    store.enrollCourse(makeCourse({ id: 1 }))
    store.enrollCourse(makeCourse({ id: 1 }))
    expect(store.enrolledCourses).toHaveLength(1)
  })

  it('matricula múltiplos cursos diferentes', () => {
    const store = useUserCoursesStore()
    store.enrollCourse(makeCourse({ id: 1 }))
    store.enrollCourse(makeCourse({ id: 2 }))
    expect(store.enrolledCourses).toHaveLength(2)
  })

  it('persiste no localStorage', () => {
    const store = useUserCoursesStore()
    store.enrollCourse(makeCourse())
    const saved = JSON.parse(localStorage.getItem('enrolled-courses'))
    expect(saved).toHaveLength(1)
  })
})

describe('userCourses.store — enrollMultipleCourses', () => {
  it('matricula todos os cursos do array', () => {
    const store = useUserCoursesStore()
    store.enrollMultipleCourses([makeCourse({ id: 1 }), makeCourse({ id: 2 }), makeCourse({ id: 3 })])
    expect(store.enrolledCourses).toHaveLength(3)
  })
})

describe('userCourses.store — updateProgress', () => {
  it('atualiza o progresso do curso', () => {
    const store = useUserCoursesStore()
    store.enrollCourse(makeCourse({ id: 1 }))
    store.updateProgress(1, 50)
    expect(store.enrolledCourses[0].progress).toBe(50)
    expect(store.enrolledCourses[0].status).toBe('in-progress')
  })

  it('muda status para completed quando progresso chega a 100', () => {
    const store = useUserCoursesStore()
    store.enrollCourse(makeCourse({ id: 1 }))
    store.updateProgress(1, 100)
    expect(store.enrolledCourses[0].status).toBe('completed')
  })

  it('limita progresso ao máximo de 100', () => {
    const store = useUserCoursesStore()
    store.enrollCourse(makeCourse({ id: 1 }))
    store.updateProgress(1, 150)
    expect(store.enrolledCourses[0].progress).toBe(100)
  })

  it('limita progresso ao mínimo de 0', () => {
    const store = useUserCoursesStore()
    store.enrollCourse(makeCourse({ id: 1 }))
    store.updateProgress(1, -10)
    expect(store.enrolledCourses[0].progress).toBe(0)
  })

  it('não faz nada para id inexistente', () => {
    const store = useUserCoursesStore()
    store.enrollCourse(makeCourse({ id: 1 }))
    store.updateProgress(999, 50) // não deve lançar erro
    expect(store.enrolledCourses[0].progress).toBe(0)
  })
})

describe('userCourses.store — updateStatus', () => {
  it('atualiza o status manualmente', () => {
    const store = useUserCoursesStore()
    store.enrollCourse(makeCourse({ id: 1 }))
    store.updateStatus(1, 'saved')
    expect(store.enrolledCourses[0].status).toBe('saved')
  })
})

describe('userCourses.store — isCourseEnrolled / getCourse', () => {
  it('isCourseEnrolled retorna true para curso matriculado', () => {
    const store = useUserCoursesStore()
    store.enrollCourse(makeCourse({ id: 5 }))
    expect(store.isCourseEnrolled(5)).toBe(true)
  })

  it('isCourseEnrolled retorna false para curso não matriculado', () => {
    const store = useUserCoursesStore()
    expect(store.isCourseEnrolled(99)).toBe(false)
  })

  it('getCourse retorna o curso correto', () => {
    const store = useUserCoursesStore()
    store.enrollCourse(makeCourse({ id: 7, title: 'Curso G' }))
    expect(store.getCourse(7).title).toBe('Curso G')
  })

  it('getCourse retorna undefined para id inexistente', () => {
    const store = useUserCoursesStore()
    expect(store.getCourse(99)).toBeUndefined()
  })
})

describe('userCourses.store — markLessonCompleted / isLessonCompleted', () => {
  it('marca uma aula como concluída', () => {
    const store = useUserCoursesStore()
    store.enrollCourse(makeCourse({ id: 1 }))
    const result = store.markLessonCompleted(1, 'lesson-1')
    expect(result).toBe(true)
    expect(store.isLessonCompleted(1, 'lesson-1')).toBe(true)
  })

  it('não marca a mesma aula duas vezes', () => {
    const store = useUserCoursesStore()
    store.enrollCourse(makeCourse({ id: 1 }))
    store.markLessonCompleted(1, 'lesson-1')
    const result = store.markLessonCompleted(1, 'lesson-1')
    expect(result).toBe(false)
  })

  it('isLessonCompleted retorna false para aula não concluída', () => {
    const store = useUserCoursesStore()
    expect(store.isLessonCompleted(1, 'lesson-nao-feita')).toBe(false)
  })
})

describe('userCourses.store — computed getters', () => {
  it('inProgressCourses filtra apenas cursos em progresso', () => {
    const store = useUserCoursesStore()
    store.enrollCourse(makeCourse({ id: 1 })) // in-progress por padrão
    store.enrollCourse(makeCourse({ id: 2 }))
    store.updateStatus(2, 'completed')
    expect(store.inProgressCourses).toHaveLength(1)
    expect(store.inProgressCourses[0].id).toBe(1)
  })

  it('completedCourses filtra apenas cursos concluídos', () => {
    const store = useUserCoursesStore()
    store.enrollCourse(makeCourse({ id: 1 }))
    store.updateProgress(1, 100)
    store.enrollCourse(makeCourse({ id: 2 }))
    expect(store.completedCourses).toHaveLength(1)
  })

  it('coursesCount retorna total de cursos matriculados', () => {
    const store = useUserCoursesStore()
    store.enrollCourse(makeCourse({ id: 1 }))
    store.enrollCourse(makeCourse({ id: 2 }))
    expect(store.coursesCount).toBe(2)
  })
})

describe('userCourses.store — savedCourses', () => {
  it('filtra cursos com status "saved"', () => {
    const store = useUserCoursesStore()
    store.enrollCourse(makeCourse({ id: 1 }))
    store.updateStatus(1, 'saved')
    expect(store.savedCourses).toHaveLength(1)
    expect(store.savedCourses[0].id).toBe(1)
  })
})

describe('userCourses.store — enrollMultipleCourses', () => {
  it('matricula vários cursos de uma vez', () => {
    const store = useUserCoursesStore()
    store.enrollMultipleCourses([makeCourse({ id: 1 }), makeCourse({ id: 2 })])
    expect(store.enrolledCourses).toHaveLength(2)
  })
})

describe('userCourses.store — calculateCourseProgress / getCompletedLessonsCount', () => {
  it('retorna 0 para curso não matriculado', () => {
    const store = useUserCoursesStore()
    expect(store.calculateCourseProgress(99)).toBe(0)
  })

  it('retorna 0 quando não há aulas concluídas', () => {
    const store = useUserCoursesStore()
    store.enrollCourse(makeCourse({ id: 1, lessons_count: 10 }))
    expect(store.calculateCourseProgress(1)).toBe(0)
  })

  it('getCompletedLessonsCount retorna 0 para chave inexistente', () => {
    const store = useUserCoursesStore()
    expect(store.getCompletedLessonsCount(99)).toBe(0)
  })

  it('getCompletedLessonsCount lê do localStorage corretamente', () => {
    localStorage.setItem('course_1_completed_lessons', JSON.stringify(['l1', 'l2']))
    setActivePinia(createPinia())
    const store = useUserCoursesStore()
    expect(store.getCompletedLessonsCount(1)).toBe(2)
  })

  it('getCompletedLessonsCount retorna 0 para JSON inválido', () => {
    localStorage.setItem('course_1_completed_lessons', 'invalido{')
    setActivePinia(createPinia())
    const store = useUserCoursesStore()
    expect(store.getCompletedLessonsCount(1)).toBe(0)
  })
})

describe('userCourses.store — markLessonCompleted catch', () => {
  it('retorna false quando isLessonCompleted falha (JSON inválido)', () => {
    localStorage.setItem('course_1_completed_lessons', 'broken{')
    setActivePinia(createPinia())
    const store = useUserCoursesStore()
    // JSON.parse vai lançar, o catch retorna false
    const result = store.markLessonCompleted(1, 'l1')
    expect(result).toBe(false)
  })
})

describe('userCourses.store — isLessonCompleted catch', () => {
  it('retorna false quando localStorage tem JSON inválido', () => {
    localStorage.setItem('course_1_completed_lessons', 'broken{')
    setActivePinia(createPinia())
    const store = useUserCoursesStore()
    expect(store.isLessonCompleted(1, 'l1')).toBe(false)
  })
})

describe('userCourses.store — loadFromLocalStorage catch', () => {
  it('restaura lista vazia quando localStorage tem JSON inválido', () => {
    localStorage.setItem('enrolled-courses', 'broken{')
    setActivePinia(createPinia())
    const store = useUserCoursesStore()
    expect(store.enrolledCourses).toEqual([])
  })
})

describe('userCourses.store — persistência', () => {
  it('carrega cursos salvos do localStorage na inicialização', () => {
    localStorage.setItem(
      'enrolled-courses',
      JSON.stringify([{ id: 9, title: 'Salvo', status: 'in-progress', progress: 30, lessons_count: 10 }]),
    )
    setActivePinia(createPinia())
    const store = useUserCoursesStore()
    expect(store.enrolledCourses).toHaveLength(1)
    expect(store.enrolledCourses[0].title).toBe('Salvo')
  })
})
