import api from '@/lib/axios'
import { withAllItemsByDefault } from '@/lib/pagination'

const newsletterService = {
  async list(filters = {}) {
    const params = {}

    if (filters.title) params.title = filters.title
    if (filters.perPage) params.perPage = filters.perPage
    if (filters.orderColumn) params.orderColumn = filters.orderColumn
    if (filters.orderDirection) params.orderDirection = filters.orderDirection

    const response = await api.get('/newsletters/list', { params: withAllItemsByDefault(params) })
    return response.data
  },

  async show(id) {
    const response = await api.get(`/newsletters/${id}`)
    return response.data
  },

  async create(payload) {
    const response = await api.post('/newsletters/create', payload)
    return response.data
  },

  async update(id, payload) {
    const response = await api.patch(`/newsletters/${id}`, payload)
    return response.data
  },

  async delete(id) {
    const response = await api.delete(`/newsletters/${id}`)
    return response.data
  },
}

export default newsletterService
