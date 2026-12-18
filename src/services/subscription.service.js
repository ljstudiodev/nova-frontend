import api from '@/lib/axios'

const subscriptionService = {
  async list(params = {}) {
    const response = await api.get('/subscriptions/list', { params })
    return response.data
  },

  async create(payload) {
    const response = await api.post('/subscriptions/create', payload)
    return response.data
  },

  async delete(id) {
    const response = await api.delete(`/subscriptions/${id}`)
    return response.data
  },
}

export default subscriptionService
