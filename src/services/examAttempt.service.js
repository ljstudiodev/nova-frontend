import api from '@/lib/axios'

const examAttemptService = {
  async create(data) {
    const response = await api.post('/exam-attempts/create', data)
    return response.data
  },

  async listByExam(examId) {
    const response = await api.get('/exam-attempts/list', {
      params: { exam_id: examId, perPage: 'all' },
    })
    return response.data
  },

  async listByUser(userId, params = {}) {
    const response = await api.get('/exam-attempts/list', {
      params: { user_id: userId, ...params },
    })
    return response.data
  },

  async show(id) {
    const response = await api.get(`/exam-attempts/${id}`)
    return response.data
  },
}

export default examAttemptService
