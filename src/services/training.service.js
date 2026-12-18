import api from '@/lib/axios'
import { withAllItemsByDefault } from '@/lib/pagination'

const trainingService = {
  async list(filters = {}) {
    const params = {}

    if (filters.page) params.page = filters.page

    if (filters.name) params.name = filters.name
    if (filters.entity_id) params.entity_id = filters.entity_id
    if (filters.entity) params.entity_id = filters.entity
    if (filters.training_dependency_id)
      params.training_dependency_id = filters.training_dependency_id
    if (filters.training_type) params.training_type = filters.training_type

    const response = await api.get('/trainings/list', { params: withAllItemsByDefault(params) })
    return response.data
  },

  async show(id) {
    const response = await api.get(`/trainings/${id}`)
    return response.data
  },

  async create(data) {
    const response = await api.post('/trainings/create', data)
    return response.data
  },

  async update(id, data) {
    const response = await api.patch(`/trainings/${id}`, data)
    return response.data
  },

  async delete(id) {
    const response = await api.delete(`/trainings/${id}`)
    return response.data
  },
}

export default trainingService
