import api from '@/lib/axios'

const preferenceService = {
  async getTrainingTypes() {
    const response = await api.get('/preferences/training-types')
    return response.data.data || response.data
  },

  async getEntities() {
    const response = await api.get('/entities/list', { params: { perPage: 'all' } })
    return response.data.data || response.data
  },

  async createBatch(userId, trainingTypes = [], entityIds = []) {
    const payload = { user_id: userId }
    if (trainingTypes.length > 0) payload.training_types = trainingTypes
    if (entityIds.length > 0) payload.entity_ids = entityIds
    const response = await api.post('/preferences/batch', payload)
    return response.data.data || response.data
  },

  async delete(id) {
    const response = await api.delete(`/preferences/${id}`)
    return response.data
  },

  async listByUser(userId) {
    const response = await api.get('/preferences/list', {
      params: { user_id: userId, perPage: 'all' },
    })
    const data = response.data?.data || response.data
    return Array.isArray(data) ? data : data?.data || []
  },
}

export default preferenceService
