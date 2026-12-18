import api from '@/lib/axios'

const examQuestionService = {
  async listByExam(examId) {
    const response = await api.get('/exam-questions/list', {
      params: { exam_id: examId, perPage: 'all' },
    })
    return response.data
  },

  async show(id) {
    const response = await api.get(`/exam-questions/${id}`)
    return response.data
  },

  async create(data) {
    const response = await api.post('/exam-questions/create', data)
    return response.data
  },

  async update(id, data) {
    const response = await api.patch(`/exam-questions/${id}`, data)
    return response.data
  },

  async delete(id) {
    const response = await api.delete(`/exam-questions/${id}`)
    return response.data
  },
}

export default examQuestionService
