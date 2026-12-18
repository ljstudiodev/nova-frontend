import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/lib/axios', () => ({
  default: { get: vi.fn() },
}))

import api from '@/lib/axios'
import dashboardService from '@/services/dashboard.service'

beforeEach(() => vi.clearAllMocks())

describe('getStats', () => {
  it('chama GET /dashboard/stats', async () => {
    api.get.mockResolvedValue({ data: { data: {} } })
    await dashboardService.getStats()
    expect(api.get).toHaveBeenCalledWith('/dashboard/stats')
  })

  it('desembrulha o wrapper "data" do JsonResource do Laravel', async () => {
    api.get.mockResolvedValue({ data: { data: { total_users: 42 } } })
    const result = await dashboardService.getStats()
    expect(result).toEqual({ total_users: 42 })
  })
})

describe('getEnrollmentsByMonth', () => {
  it('chama GET /dashboard/enrollments-by-month', async () => {
    api.get.mockResolvedValue({ data: { data: [] } })
    await dashboardService.getEnrollmentsByMonth()
    expect(api.get).toHaveBeenCalledWith('/dashboard/enrollments-by-month')
  })

  it('desembrulha o wrapper "data" da AnonymousResourceCollection', async () => {
    api.get.mockResolvedValue({ data: { data: [{ month: '2024-01', total: 5 }] } })
    const result = await dashboardService.getEnrollmentsByMonth()
    expect(result).toEqual([{ month: '2024-01', total: 5 }])
  })
})

describe('getMostAcquiredCourses', () => {
  it('usa defaults month e 10', async () => {
    api.get.mockResolvedValue({ data: [] })
    await dashboardService.getMostAcquiredCourses()
    expect(api.get).toHaveBeenCalledWith('/courses/most-acquired-courses', {
      params: { time_range: 'month', perPage: 10 },
    })
  })

  it('sobrescreve params quando fornecidos', async () => {
    api.get.mockResolvedValue({ data: [] })
    await dashboardService.getMostAcquiredCourses('week', 5)
    expect(api.get).toHaveBeenCalledWith('/courses/most-acquired-courses', {
      params: { time_range: 'week', perPage: 5 },
    })
  })
})

describe('getMostCompletedCourses', () => {
  it('chama GET /dashboard/most-completed-courses', async () => {
    api.get.mockResolvedValue({ data: { data: [] } })
    await dashboardService.getMostCompletedCourses()
    expect(api.get).toHaveBeenCalledWith('/dashboard/most-completed-courses')
  })

  it('desembrulha o wrapper "data" da AnonymousResourceCollection', async () => {
    api.get.mockResolvedValue({ data: { data: [{ id: 1, name: 'Curso', completions: 3 }] } })
    const result = await dashboardService.getMostCompletedCourses()
    expect(result).toEqual([{ id: 1, name: 'Curso', completions: 3 }])
  })
})

describe('getUserActivityByMonth', () => {
  it('chama GET /dashboard/user-activity-by-month', async () => {
    api.get.mockResolvedValue({ data: { data: [] } })
    await dashboardService.getUserActivityByMonth()
    expect(api.get).toHaveBeenCalledWith('/dashboard/user-activity-by-month')
  })

  it('desembrulha o wrapper "data" da AnonymousResourceCollection', async () => {
    api.get.mockResolvedValue({ data: { data: [{ month: '2024-01', active_users: 7 }] } })
    const result = await dashboardService.getUserActivityByMonth()
    expect(result).toEqual([{ month: '2024-01', active_users: 7 }])
  })
})

describe('granularidade dos gráficos de linha', () => {
  it('getEnrollmentsByMonth envia granularity quando informada', async () => {
    api.get.mockResolvedValue({ data: { data: [{ month: '2026-10-29', total: 2 }] } })

    const result = await dashboardService.getEnrollmentsByMonth('day')

    expect(api.get).toHaveBeenCalledWith('/dashboard/enrollments-by-month', { params: { granularity: 'day' } })
    expect(result).toEqual([{ month: '2026-10-29', total: 2 }])
  })

  it('getUserActivityByMonth envia granularity quando informada', async () => {
    api.get.mockResolvedValue({ data: { data: [{ month: '2026-10-26', active_users: 4 }] } })

    const result = await dashboardService.getUserActivityByMonth('week')

    expect(api.get).toHaveBeenCalledWith('/dashboard/user-activity-by-month', { params: { granularity: 'week' } })
    expect(result).toEqual([{ month: '2026-10-26', active_users: 4 }])
  })
})
