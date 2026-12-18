import api from '@/lib/axios'

const userProgressService = {
  async list(params) {
    const response = await api.get('/users-progress/list', { params })
    return response.data
  },

  async create(data) {
    const response = await api.post('/users-progress/create', data)
    return response.data
  },

  async update(id, data) {
    const response = await api.patch(`/users-progress/${id}`, data)
    return response.data
  },
}

export default userProgressService
