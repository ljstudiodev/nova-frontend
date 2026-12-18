import api from '@/lib/axios'
import { isVisitor } from '@/lib/publicCatalog'

const nodeService = {
  /**
   * Lista todos os nodes de um curso
   * @param {number} courseId - ID do curso
   * @returns {Promise} - Promise com a resposta da API
   */
  async listByCourse(courseId) {
    // Visitante: `nodes/list` exige login; os módulos vêm dentro do curso público.
    if (isVisitor()) {
      const response = await api.get(`/public/courses/${courseId}`)
      return { data: response.data?.data?.nodes ?? [] }
    }

    // sem perPage o backend pagina em 10 e os módulos além do 10º sumiam do curso.
    const response = await api.get('/nodes/list', {
      params: { course_id: courseId, perPage: 'all' },
    })
    return response.data
  },

  /**
   * Busca um node específico
   * @param {number} id - ID do node
   * @returns {Promise} - Promise com a resposta da API
   */
  async show(id) {
    const response = await api.get(`/nodes/${id}`)
    return response.data
  },

  /**
   * Cria um novo node
   * @param {Object} data - Dados do node
   * @returns {Promise} - Promise com a resposta da API
   */
  async create(data) {
    const response = await api.post('/nodes/create', data)
    return response.data
  },

  /**
   * Atualiza um node
   * @param {number} id - ID do node
   * @param {Object} data - Dados do node
   * @returns {Promise} - Promise com a resposta da API
   */
  async update(id, data) {
    const response = await api.patch(`/nodes/${id}`, data)
    return response.data
  },

  /**
   * Deleta um node
   * @param {number} id - ID do node
   * @returns {Promise} - Promise com a resposta da API
   */
  async delete(id) {
    const response = await api.delete(`/nodes/${id}`)
    return response.data
  },
}

export default nodeService
