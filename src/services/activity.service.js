import api from '@/lib/axios'

const activityService = {
  /**
   * Lista o log de atividades (GET /activities/list).
   *
   * Filtros aceitos pelo backend: `activity_type` (CREATE, UPDATE, DELETE —
   * string ou array), `ip_address`, `user_id`,
   * `page` e `perPage` (número ou 'all').
   *
   * O backend só ordena por `activity_type`, `exam_attempt_id`,
   * `user_progress_id` e `ip_address`, então a ordem padrão é a de criação
   * (mais antiga primeiro).
   *
   * @param {Object} [params]
   * @returns {Promise<{ data: Array, meta: Object }>}
   */
  async list(params = {}) {
    const response = await api.get('/activities/list', { params })
    return response.data
  },
}

export default activityService
