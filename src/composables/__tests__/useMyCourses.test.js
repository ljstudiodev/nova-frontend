import { describe, it, expect, vi, beforeEach } from 'vitest'
import { useMyCourses } from '../useMyCourses'

vi.mock('@/lib/axios', () => ({
  default: { get: vi.fn() },
}))
import api from '@/lib/axios'

const makeUserCoursesStore = () => ({ setEnrolledCourses: vi.fn() })
const makeAuthStore = (userId = 7) => ({ user: userId === null ? null : { id: userId } })
const t = (key) => key

function make(overrides = {}) {
  const userCoursesStore = overrides.userCoursesStore ?? makeUserCoursesStore()
  const authStore = overrides.authStore ?? makeAuthStore()
  return { ...useMyCourses({ userCoursesStore, authStore, t }), userCoursesStore, authStore }
}

/** Item de /users-progress/list: carrega o curso inteiro em lesson.node.course. */
const progressItem = (courseId, { completed = false, lessons = 10, name = 'Curso A', entity } = {}) => ({
  is_completed: completed,
  lesson: {
    id: Math.floor(Math.random() * 1e6),
    node: {
      course: {
        id: courseId,
        name,
        description: 'Descrição',
        duration: '5h',
        lessons_count: lessons,
        training: {
          name: 'Trilha X',
          entity: entity ?? { name: 'Acme', logo: 'logo.png', dominant_color: '#ff0000' },
        },
      },
    },
  },
})

const enrolled = (courseId, extra = {}) => ({ course_id: courseId, course_name: `Curso ${courseId}`, ...extra })

/** Primeira chamada: matrículas. Segunda: progresso. */
const mockApi = ({ enrolledList = [], progress = [] } = {}) => {
  api.get
    .mockResolvedValueOnce({ data: { data: enrolledList } })
    .mockResolvedValueOnce({ data: { data: progress } })
}

beforeEach(() => vi.clearAllMocks())

describe('useMyCourses — estado inicial', () => {
  it('começa carregando e sem erro', () => {
    const { isLoading, hasError } = make()
    expect(isLoading.value).toBe(true)
    expect(hasError.value).toBeNull()
  })
})

describe('useMyCourses — sem usuário ou sem matrículas', () => {
  it('sem usuário: limpa a lista, não chama a API e para de carregar', async () => {
    const { loadCourses, userCoursesStore, isLoading } = make({ authStore: makeAuthStore(null) })
    await loadCourses()
    expect(api.get).not.toHaveBeenCalled()
    expect(userCoursesStore.setEnrolledCourses).toHaveBeenCalledWith([])
    expect(isLoading.value).toBe(false)
  })

  it('sem matrículas: limpa a lista e não busca progresso', async () => {
    api.get.mockResolvedValueOnce({ data: { data: [] } })
    const { loadCourses, userCoursesStore, isLoading } = make()
    await loadCourses()
    expect(api.get).toHaveBeenCalledTimes(1)
    expect(userCoursesStore.setEnrolledCourses).toHaveBeenCalledWith([])
    expect(isLoading.value).toBe(false)
  })

  it('resposta de matrículas sem data é tratada como vazia', async () => {
    api.get.mockResolvedValueOnce({ data: {} })
    const { loadCourses, userCoursesStore } = make()
    await loadCourses()
    expect(userCoursesStore.setEnrolledCourses).toHaveBeenCalledWith([])
  })
})

describe('useMyCourses — chamadas à API', () => {
  it('busca as matrículas do usuário e o progresso filtrado pelos cursos matriculados', async () => {
    mockApi({ enrolledList: [enrolled(1), enrolled(2)], progress: [] })
    const { loadCourses } = make()
    await loadCourses()

    expect(api.get).toHaveBeenNthCalledWith(1, '/users/7/courses', { params: { perPage: 500 } })
    expect(api.get).toHaveBeenNthCalledWith(2, '/users-progress/list', {
      params: {
        user_id: 7,
        course_id: [1, 2],
        orderColumn: 'updated_at',
        orderDirection: 'DESC',
      },
    })
  })
})

describe('useMyCourses — montagem dos cursos', () => {
  it('monta o curso com progresso, entidade e trilha a partir do progresso das aulas', async () => {
    mockApi({
      enrolledList: [enrolled(1)],
      progress: [
        progressItem(1, { completed: true, lessons: 4 }),
        progressItem(1, { completed: false, lessons: 4 }),
      ],
    })
    const { loadCourses, userCoursesStore } = make()
    await loadCourses()

    const [courses] = userCoursesStore.setEnrolledCourses.mock.calls[0]
    expect(courses).toHaveLength(1)
    expect(courses[0]).toMatchObject({
      id: 1,
      name: 'Curso A',
      lessons_count: 4,
      completedLessons: 1,
      progress: 25,
      status: 'in-progress',
      entityLogo: 'logo.png',
      entityColor: '#ff0000',
      entityName: 'Acme',
      trainingName: 'Trilha X',
    })
  })

  it('todas as aulas concluídas marcam o curso como concluído (100%)', async () => {
    mockApi({
      enrolledList: [enrolled(1)],
      progress: [progressItem(1, { completed: true, lessons: 2 }), progressItem(1, { completed: true, lessons: 2 })],
    })
    const { loadCourses, userCoursesStore } = make()
    await loadCourses()
    expect(userCoursesStore.setEnrolledCourses.mock.calls[0][0][0]).toMatchObject({ progress: 100, status: 'completed' })
  })

  it('vínculo marcado como concluído (is_completed) vale como concluído mesmo com progresso parcial', async () => {
    mockApi({
      enrolledList: [enrolled(1, { is_completed: true })],
      progress: [progressItem(1, { completed: false, lessons: 10 })],
    })
    const { loadCourses, userCoursesStore } = make()
    await loadCourses()
    expect(userCoursesStore.setEnrolledCourses.mock.calls[0][0][0].status).toBe('completed')
  })

  it('matriculado sem nenhum registro de progresso entra com 0% e em andamento', async () => {
    mockApi({ enrolledList: [enrolled(5)], progress: [] })
    const { loadCourses, userCoursesStore } = make()
    await loadCourses()
    expect(userCoursesStore.setEnrolledCourses.mock.calls[0][0][0]).toMatchObject({
      id: 5,
      name: 'Curso 5',
      progress: 0,
      completedLessons: 0,
      lessons_count: 0,
      status: 'in-progress',
      entityLogo: null,
      trainingName: null,
    })
  })

  it('matriculado sem nome no vínculo usa string vazia', async () => {
    mockApi({ enrolledList: [{ course_id: 9 }], progress: [] })
    const { loadCourses, userCoursesStore } = make()
    await loadCourses()
    expect(userCoursesStore.setEnrolledCourses.mock.calls[0][0][0].name).toBe('')
  })

  it('curso sem aulas cadastradas (lessons_count 0) fica com 0% de progresso', async () => {
    mockApi({
      enrolledList: [enrolled(1)],
      progress: [progressItem(1, { completed: true, lessons: 0 })],
    })
    const { loadCourses, userCoursesStore } = make()
    await loadCourses()
    expect(userCoursesStore.setEnrolledCourses.mock.calls[0][0][0]).toMatchObject({ progress: 0, status: 'in-progress' })
  })

  it('agrupa vários registros do mesmo curso e mantém os cursos distintos separados', async () => {
    mockApi({
      enrolledList: [enrolled(1), enrolled(2)],
      progress: [
        progressItem(1, { lessons: 2 }),
        progressItem(2, { lessons: 2, name: 'Curso B' }),
        progressItem(1, { lessons: 2, completed: true }),
      ],
    })
    const { loadCourses, userCoursesStore } = make()
    await loadCourses()
    const courses = userCoursesStore.setEnrolledCourses.mock.calls[0][0]
    expect(courses.map((c) => c.id)).toEqual([1, 2])
    expect(courses[0].completedLessons).toBe(1)
    expect(courses[1].name).toBe('Curso B')
  })

  it('ignora registro de progresso sem curso associado', async () => {
    mockApi({
      enrolledList: [enrolled(1)],
      progress: [{ is_completed: true, lesson: { id: 1 } }, progressItem(1, { lessons: 2 })],
    })
    const { loadCourses, userCoursesStore } = make()
    await loadCourses()
    expect(userCoursesStore.setEnrolledCourses.mock.calls[0][0]).toHaveLength(1)
  })

  it('curso sem treinamento ou entidade fica com os campos nulos', async () => {
    const item = progressItem(1, { lessons: 2 })
    item.lesson.node.course.training = null
    delete item.lesson.node.course.description
    delete item.lesson.node.course.duration
    mockApi({ enrolledList: [enrolled(1)], progress: [item] })
    const { loadCourses, userCoursesStore } = make()
    await loadCourses()
    expect(userCoursesStore.setEnrolledCourses.mock.calls[0][0][0]).toMatchObject({
      description: null,
      duration: null,
      entityLogo: null,
      entityColor: null,
      entityName: null,
      trainingName: null,
    })
  })

  it('resposta de progresso sem data é tratada como vazia', async () => {
    api.get
      .mockResolvedValueOnce({ data: { data: [enrolled(1)] } })
      .mockResolvedValueOnce({ data: {} })
    const { loadCourses, userCoursesStore } = make()
    await loadCourses()
    expect(userCoursesStore.setEnrolledCourses.mock.calls[0][0][0].progress).toBe(0)
  })
})

describe('useMyCourses — erros', () => {
  it('falha na API: expõe a mensagem de erro e para de carregar', async () => {
    api.get.mockRejectedValueOnce(new Error('network'))
    const { loadCourses, hasError, isLoading, userCoursesStore } = make()
    await loadCourses()
    expect(hasError.value).toBe('my_courses.error_load')
    expect(isLoading.value).toBe(false)
    expect(userCoursesStore.setEnrolledCourses).not.toHaveBeenCalled()
  })

  it('falha só no progresso também vira erro', async () => {
    api.get
      .mockResolvedValueOnce({ data: { data: [enrolled(1)] } })
      .mockRejectedValueOnce(new Error('boom'))
    const { loadCourses, hasError } = make()
    await loadCourses()
    expect(hasError.value).toBe('my_courses.error_load')
  })

  it('uma nova carga com sucesso limpa o erro anterior', async () => {
    api.get.mockRejectedValueOnce(new Error('x'))
    const { loadCourses, hasError } = make()
    await loadCourses()
    expect(hasError.value).toBe('my_courses.error_load')

    mockApi({ enrolledList: [enrolled(1)], progress: [] })
    await loadCourses()
    expect(hasError.value).toBeNull()
  })
})

describe('useMyCourses — capa do curso', () => {
  it('matrícula sem progresso carrega o thumbnail_path da matrícula', async () => {
    mockApi({ enrolledList: [enrolled(1, { thumbnail_path: 'https://pub/capa.png' })], progress: [] })
    const { loadCourses, userCoursesStore } = make()
    await loadCourses()

    expect(userCoursesStore.setEnrolledCourses.mock.calls[0][0][0].thumbnail_path).toBe('https://pub/capa.png')
  })

  it('sem capa em nenhuma fonte, thumbnail_path fica nulo', async () => {
    mockApi({ enrolledList: [enrolled(1)], progress: [] })
    const { loadCourses, userCoursesStore } = make()
    await loadCourses()

    expect(userCoursesStore.setEnrolledCourses.mock.calls[0][0][0].thumbnail_path).toBeNull()
  })
})
