import api from '@/lib/axios'

const examService = {
  async listByCourse(courseId) {
    const response = await api.get('/exams/list', {
      params: { course_id: courseId, perPage: 'all' },
    })
    return response.data
  },

  async listByNode(nodeId) {
    const response = await api.get('/exams/list', {
      params: { node_id: nodeId, perPage: 'all' },
    })
    return response.data
  },

  async listByNodes(nodeIds) {
    const response = await api.get('/exams/list', {
      params: { node_id: nodeIds, perPage: 'all' },
    })
    return response.data
  },

  async show(id) {
    const response = await api.get(`/exams/${id}`)
    return response.data
  },

  async create(data) {
    const response = await api.post('/exams/create', data)
    return response.data
  },

  async update(id, data) {
    const response = await api.patch(`/exams/${id}`, data)
    return response.data
  },

  async delete(id) {
    const response = await api.delete(`/exams/${id}`)
    return response.data
  },
}

export default examService
