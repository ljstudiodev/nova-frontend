import api from '@/lib/axios'

const groupService = {
  async list() {
    const response = await api.get('/groups/list', { params: { perPage: 'all' } })
    return response.data
  },

  async listPaginated(params = {}) {
    const response = await api.get('/groups/list', { params })
    return response.data
  },

  async show(id) {
    const response = await api.get(`/groups/${id}`)
    return response.data
  },

  async create(data) {
    const response = await api.post('/groups/create', data)
    return response.data
  },

  async update(id, data) {
    const response = await api.put(`/groups/${id}`, data)
    return response.data
  },

  async delete(id) {
    const response = await api.delete(`/groups/${id}`)
    return response.data
  },
}

export default groupService
