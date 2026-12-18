import api from '@/lib/axios'

const trailService = {
  /**
   * `is_public` é obrigatório na API (0 ou 1: o validador de boolean do Laravel não aceita "false").
   * Quem não é Admin/Developer só enxerga as próprias trilhas.
   */
  async list(params = {}) {
    const response = await api.get('/trails/list', { params })
    return response.data
  },

  async show(id) {
    const response = await api.get(`/trails/${id}`)
    return response.data
  },

  async create(data) {
    const response = await api.post('/trails/create', data)
    return response.data
  },

  async update(id, data) {
    const response = await api.patch(`/trails/${id}`, data)
    return response.data
  },

  async delete(id) {
    const response = await api.delete(`/trails/${id}`)
    return response.data
  },
}

export default trailService
