import { setActivePinia, createPinia } from 'pinia'
import { useCourseStore } from '@/stores/course.store'

vi.mock('@/services/course.service', () => ({
  default: { list: vi.fn(), show: vi.fn(), create: vi.fn(), update: vi.fn(), delete: vi.fn() },
}))
vi.mock('@/services/training.service', () => ({
  default: { list: vi.fn() },
}))
vi.mock('@/services/user.service', () => ({
  default: { listInstructors: vi.fn() },
}))

import courseService from '@/services/course.service'
import trainingService from '@/services/training.service'
import userService from '@/services/user.service'

const makeCourse = (overrides = {}) => ({ id: 1, title: 'Curso A', price: 100, ...overrides })

beforeEach(() => {
  vi.clearAllMocks()
  setActivePinia(createPinia())
})

describe('course.store — estado inicial', () => {
  it('começa com listas vazias', () => {
    const store = useCourseStore()
    expect(store.courses).toEqual([])
    expect(store.currentCourse).toBeNull()
    expect(store.loading).toBe(false)
    expect(store.error).toBeNull()
  })

  it('computed aliases expõem os valores reativos', () => {
    const store = useCourseStore()
    expect(store.coursesList).toEqual([])
    expect(store.trainingsList).toEqual([])
    expect(store.instructorsList).toEqual([])
    expect(store.isLoading).toBe(false)
    expect(store.hasError).toBeNull()
  })
})

describe('course.store — fetchCourses', () => {
  it('preenche courses e paginação', async () => {
    courseService.list.mockResolvedValue({
      data: [makeCourse({ id: 1 }), makeCourse({ id: 2 })],
      meta: { current_page: 1, last_page: 3, per_page: 15, total: 45 },
    })
    const store = useCourseStore()
    await store.fetchCourses()

    expect(store.courses).toHaveLength(2)
    expect(store.pagination.total).toBe(45)
    expect(store.pagination.last_page).toBe(3)
  })

  it('controla loading corretamente', async () => {
    courseService.list.mockResolvedValue({ data: [] })
    const store = useCourseStore()

    const promise = store.fetchCourses()
    expect(store.loading).toBe(true)
    await promise
    expect(store.loading).toBe(false)
  })

  it('armazena erro quando falha', async () => {
    courseService.list.mockRejectedValue({ response: { data: { message: 'Falha na API' } } })
    const store = useCourseStore()

    await expect(store.fetchCourses()).rejects.toBeTruthy()
    expect(store.error).toBe('Falha na API')
  })
})

describe('course.store — fetchCourse', () => {
  it('define currentCourse com a resposta', async () => {
    courseService.show.mockResolvedValue({ data: makeCourse({ id: 7, title: 'Detalhado' }) })
    const store = useCourseStore()
    await store.fetchCourse(7)

    expect(store.currentCourse.title).toBe('Detalhado')
  })
})

describe('course.store — createCourse', () => {
  it('insere o novo curso no início da lista', async () => {
    courseService.list.mockResolvedValue({ data: [makeCourse({ id: 1 })] })
    courseService.create.mockResolvedValue({ data: makeCourse({ id: 2, title: 'Novo Curso' }) })

    const store = useCourseStore()
    await store.fetchCourses()
    await store.createCourse({ title: 'Novo Curso' })

    expect(store.courses[0].title).toBe('Novo Curso')
    expect(store.courses).toHaveLength(2)
  })
})

describe('course.store — updateCourse', () => {
  it('substitui o curso atualizado na lista', async () => {
    courseService.list.mockResolvedValue({ data: [makeCourse({ id: 1, title: 'Antes' })] })
    courseService.update.mockResolvedValue({ data: makeCourse({ id: 1, title: 'Depois' }) })

    const store = useCourseStore()
    await store.fetchCourses()
    await store.updateCourse(1, { title: 'Depois' })

    expect(store.courses[0].title).toBe('Depois')
  })
})

describe('course.store — deleteCourse', () => {
  it('remove o curso deletado da lista', async () => {
    courseService.list.mockResolvedValue({
      data: [makeCourse({ id: 1 }), makeCourse({ id: 2 })],
    })
    courseService.delete.mockResolvedValue()

    const store = useCourseStore()
    await store.fetchCourses()
    await store.deleteCourse(1)

    expect(store.courses).toHaveLength(1)
    expect(store.courses[0].id).toBe(2)
  })
})

describe('course.store — fetchAllCourses', () => {
  it('preenche allCourses quando resposta tem data', async () => {
    courseService.list.mockResolvedValue({ data: [makeCourse({ id: 1 }), makeCourse({ id: 2 })] })
    const store = useCourseStore()
    await store.fetchAllCourses()
    expect(store.allCourses).toHaveLength(2)
  })

  it('não atualiza allCourses quando resposta não tem data', async () => {
    courseService.list.mockResolvedValue({})
    const store = useCourseStore()
    await store.fetchAllCourses()
    expect(store.allCourses).toEqual([])
  })

  it('propaga erro quando fetchAllCourses falha', async () => {
    courseService.list.mockRejectedValue(new Error('Network'))
    const store = useCourseStore()
    await expect(store.fetchAllCourses()).rejects.toThrow('Network')
  })
})

describe('course.store — fetchCourse com response sem .data', () => {
  it('usa response diretamente quando response.data é falsy', async () => {
    courseService.show.mockResolvedValue(makeCourse({ id: 3, title: 'Direto' }))
    const store = useCourseStore()
    await store.fetchCourse(3)
    expect(store.currentCourse.title).toBe('Direto')
  })
})

describe('course.store — createCourse sem data', () => {
  it('não adiciona à lista quando response.data é falsy', async () => {
    courseService.create.mockResolvedValue({})
    const store = useCourseStore()
    await store.createCourse({ title: 'X' })
    expect(store.courses).toHaveLength(0)
  })
})

describe('course.store — updateCourse sem index', () => {
  it('não atualiza lista quando id não encontrado', async () => {
    courseService.update.mockResolvedValue({ data: makeCourse({ id: 99, title: 'Atualizado' }) })
    const store = useCourseStore()
    // courses está vazio, portanto findIndex retorna -1
    await store.updateCourse(99, { title: 'Atualizado' })
    expect(store.courses).toHaveLength(0)
  })
})

describe('course.store — fetchCourse error branch', () => {
  it('armazena erro quando fetchCourse falha', async () => {
    courseService.show.mockRejectedValue({ response: { data: { message: 'Não encontrado' } } })
    const store = useCourseStore()
    await expect(store.fetchCourse(99)).rejects.toBeTruthy()
    expect(store.error).toBe('Não encontrado')
  })
})

describe('course.store — createCourse error branch', () => {
  it('armazena erro quando createCourse falha', async () => {
    courseService.create.mockRejectedValue({ response: { data: { message: 'Dados inválidos' } } })
    const store = useCourseStore()
    await expect(store.createCourse({})).rejects.toBeTruthy()
    expect(store.error).toBe('Dados inválidos')
  })
})

describe('course.store — updateCourse error branch', () => {
  it('armazena erro quando updateCourse falha', async () => {
    courseService.update.mockRejectedValue({ response: { data: { message: 'Erro ao atualizar' } } })
    const store = useCourseStore()
    await expect(store.updateCourse(1, {})).rejects.toBeTruthy()
    expect(store.error).toBe('Erro ao atualizar')
  })
})

describe('course.store — deleteCourse error branch', () => {
  it('armazena erro quando deleteCourse falha', async () => {
    courseService.delete.mockRejectedValue({ response: { data: { message: 'Sem permissão' } } })
    const store = useCourseStore()
    await expect(store.deleteCourse(1)).rejects.toBeTruthy()
    expect(store.error).toBe('Sem permissão')
  })
})

describe('course.store — fetchTrainings', () => {
  it('preenche trainings com response.data quando disponível', async () => {
    trainingService.list.mockResolvedValue({ data: [{ id: 1, title: 'T1' }] })
    const store = useCourseStore()
    await store.fetchTrainings()
    expect(store.trainings).toHaveLength(1)
  })

  it('usa response diretamente quando não tem .data', async () => {
    trainingService.list.mockResolvedValue([{ id: 1, title: 'T1' }])
    const store = useCourseStore()
    await store.fetchTrainings()
    expect(store.trainings).toHaveLength(1)
  })

  it('propaga erro quando fetchTrainings falha', async () => {
    trainingService.list.mockRejectedValue(new Error('Network'))
    const store = useCourseStore()
    await expect(store.fetchTrainings()).rejects.toThrow('Network')
  })
})

describe('course.store — fetchInstructors', () => {
  it('preenche instrutores com response.data.data', async () => {
    userService.listInstructors.mockResolvedValue({ data: { data: [{ id: 1, name: 'Prof A' }] } })
    const store = useCourseStore()
    await store.fetchInstructors()
    expect(store.instructors).toHaveLength(1)
  })

  it('usa response.data quando não há data.data', async () => {
    userService.listInstructors.mockResolvedValue({ data: [{ id: 1, name: 'Prof B' }] })
    const store = useCourseStore()
    await store.fetchInstructors()
    expect(store.instructors).toHaveLength(1)
  })

  it('propaga erro quando fetchInstructors falha', async () => {
    userService.listInstructors.mockRejectedValue(new Error('Network'))
    const store = useCourseStore()
    await expect(store.fetchInstructors()).rejects.toThrow('Network')
  })
})

describe('course.store — utilitários', () => {
  it('clearError limpa o erro', async () => {
    courseService.list.mockRejectedValue(new Error('X'))
    const store = useCourseStore()
    await expect(store.fetchCourses()).rejects.toBeTruthy()
    store.clearError()
    expect(store.error).toBeNull()
  })

  it('resetCurrentCourse limpa currentCourse', async () => {
    courseService.show.mockResolvedValue({ data: makeCourse() })
    const store = useCourseStore()
    await store.fetchCourse(1)
    store.resetCurrentCourse()
    expect(store.currentCourse).toBeNull()
  })
})
