import api from '@/lib/axios'

const wishlistService = {
  async list(params = {}) {
    const response = await api.get('/user-wish-lists/list', { params })
    return response.data
  },

  async show(id) {
    const response = await api.get(`/user-wish-lists/${id}`)
    return response.data
  },

  async create(data) {
    const response = await api.post('/user-wish-lists/create', data)
    return response.data
  },

  async delete(id) {
    const response = await api.delete(`/user-wish-lists/${id}`)
    return response.data
  },
}

export default wishlistService
