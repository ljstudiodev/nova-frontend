import api from '@/lib/axios'

const dashboardService = {
  async getStats() {
    const response = await api.get('/dashboard/stats')
    return response.data.data
  },

  /**
   * Matrículas por período. Sem `granularity` o backend devolve os últimos 6 meses por mês;
   * com ela devolve um ponto por dia (30 dias), semana (12 semanas, pela segunda-feira) ou mês.
   * @param {'day'|'week'|'month'} [granularity]
   */
  async getEnrollmentsByMonth(granularity) {
    const response = granularity
      ? await api.get('/dashboard/enrollments-by-month', { params: { granularity } })
      : await api.get('/dashboard/enrollments-by-month')
    return response.data.data
  },

  async getMostAcquiredCourses(timeRange = 'month', perPage = 10) {
    const response = await api.get('/courses/most-acquired-courses', {
      params: {
        time_range: timeRange,
        perPage: perPage,
      },
    })
    return response.data
  },

  async getMostCompletedCourses() {
    const response = await api.get('/dashboard/most-completed-courses')
    return response.data.data
  },

  /**
   * Usuários ativos por período (mesma regra de `granularity` de getEnrollmentsByMonth).
   * @param {'day'|'week'|'month'} [granularity]
   */
  async getUserActivityByMonth(granularity) {
    const response = granularity
      ? await api.get('/dashboard/user-activity-by-month', { params: { granularity } })
      : await api.get('/dashboard/user-activity-by-month')
    return response.data.data
  },
}

export default dashboardService
