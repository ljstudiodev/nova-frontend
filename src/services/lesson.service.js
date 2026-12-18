import api from '@/lib/axios'
import { isVisitor } from '@/lib/publicCatalog'

const lessonService = {
  /**
   * Lista todas as lessons de um node
   * @param {number} nodeId - ID do node
   * @returns {Promise} - Promise com a resposta da API
   */
  async listByNode(nodeId) {
    // Visitante: o backend não expõe as aulas de um módulo sem login; só a contagem (`lessons_count`) vem no curso.
    if (isVisitor()) return { data: [] }

    const response = await api.get('/lessons/list', {
      params: { node_id: nodeId, perPage: 'all' },
    })
    return response.data
  },

  /**
   * Busca uma lesson específica
   * @param {number} id - ID da lesson
   * @returns {Promise} - Promise com a resposta da API
   */
  async show(id) {
    const response = await api.get(`/lessons/${id}`)
    return response.data
  },

  /**
   * Cria uma nova lesson
   * @param {Object} data - Dados da lesson
   * @returns {Promise} - Promise com a resposta da API
   */
  async create(data) {
    const response = await api.post('/lessons/create', data)
    return response.data
  },

  /**
   * Atualiza uma lesson
   * @param {number} id - ID da lesson
   * @param {Object} data - Dados da lesson (pode incluir is_completed)
   * @returns {Promise} - Promise com a resposta da API
   */
  async update(id, data) {
    const response = await api.post(`/lessons/${id}`, data)
    return response.data
  },

  /**
   * Deleta uma lesson
   * @param {number} id - ID da lesson
   * @returns {Promise} - Promise com a resposta da API
   */
  async delete(id) {
    const response = await api.delete(`/lessons/${id}`)
    return response.data
  },

  /**
   * Marca uma lesson como completa
   * @param {number} id - ID da lesson
   * @returns {Promise} - Promise com a resposta da API
   */
  async markAsCompleted(id) {
    const response = await api.post(`/lessons/${id}`, {
      is_completed: true,
    })
    return response.data
  },
}

export default lessonService
