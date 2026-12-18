import { describe, it, expect, vi, beforeEach } from 'vitest'
import { useTrainerHome } from '@/composables/useTrainerHome'
import courseService from '@/services/course.service'
import dashboardService from '@/services/dashboard.service'

vi.mock('@/services/course.service', () => ({ default: { list: vi.fn() } }))
vi.mock('@/services/dashboard.service', () => ({ default: { getStats: vi.fn() } }))

function make(user = { id: 7 }) {
  return useTrainerHome({ authStore: { user } })
}

beforeEach(() => {
  vi.clearAllMocks()
})

describe('useTrainerHome — estado inicial', () => {
  it('inicia vazio e sem loading', () => {
    const { myCourses, metrics, loadingCourses, loadingMetrics } = make()
    expect(myCourses.value).toEqual([])
    expect(metrics.value.totalCourses).toBe(0)
    expect(loadingCourses.value).toBe(false)
    expect(loadingMetrics.value).toBe(false)
  })
})

describe('useTrainerHome — loadTrainerHome', () => {
  it('não faz nada sem usuário', async () => {
    const { loadTrainerHome } = make(null)
    await loadTrainerHome()
    expect(courseService.list).not.toHaveBeenCalled()
    expect(dashboardService.getStats).not.toHaveBeenCalled()
  })

  it('filtra os cursos por instructor_id e mapeia o resultado', async () => {
    courseService.list.mockResolvedValue({
      data: [
        {
          id: 1,
          name: 'Vue',
          is_published: true,
          training: { name: 'Front', entity: { name: 'Nova', logo: 'logo.png' } },
        },
        { id: 2, name: 'Sem treinamento' },
      ],
    })
    dashboardService.getStats.mockResolvedValue({})
    const { loadTrainerHome, myCourses } = make()
    await loadTrainerHome()

    expect(courseService.list).toHaveBeenCalledWith({ instructor_id: 7, perPage: 6 })
    expect(myCourses.value[0]).toEqual({
      id: 1,
      name: 'Vue',
      trainingName: 'Front',
      thumbnail_path: null,
      entityName: 'Nova',
      entityLogo: 'logo.png',
      isPublished: true,
    })
    expect(myCourses.value[1].trainingName).toBeNull()
    expect(myCourses.value[1].isPublished).toBeNull()
  })

  it('preenche as métricas a partir do dashboard', async () => {
    courseService.list.mockResolvedValue({ data: [] })
    dashboardService.getStats.mockResolvedValue({
      total_courses: 3,
      total_students: 40,
      total_enrollments: 55,
      completion_rate: 62,
    })
    const { loadTrainerHome, metrics } = make()
    await loadTrainerHome()

    expect(metrics.value).toEqual({
      totalCourses: 3,
      totalStudents: 40,
      totalEnrollments: 55,
      completionRate: 62,
    })
  })

  it('erro nos cursos: lista vazia e loading encerrado', async () => {
    courseService.list.mockRejectedValue(new Error('fail'))
    dashboardService.getStats.mockResolvedValue({ total_courses: 1 })
    const { loadTrainerHome, myCourses, loadingCourses } = make()
    await loadTrainerHome()

    expect(myCourses.value).toEqual([])
    expect(loadingCourses.value).toBe(false)
  })

  it('erro nas métricas: mantém zeros e encerra loading', async () => {
    courseService.list.mockResolvedValue({ data: [] })
    dashboardService.getStats.mockRejectedValue(new Error('fail'))
    const { loadTrainerHome, metrics, loadingMetrics } = make()
    await loadTrainerHome()

    expect(metrics.value.totalStudents).toBe(0)
    expect(loadingMetrics.value).toBe(false)
  })

  it('resposta sem data resulta em lista vazia', async () => {
    courseService.list.mockResolvedValue({})
    dashboardService.getStats.mockResolvedValue(undefined)
    const { loadTrainerHome, myCourses } = make()
    await loadTrainerHome()

    expect(myCourses.value).toEqual([])
  })
})
