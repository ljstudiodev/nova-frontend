import api from '@/lib/axios'
import { isVisitor } from '@/lib/publicCatalog'

const entityService = {
  async list() {
    // Visitante: rota pública de entidades.
    if (isVisitor()) {
      const response = await api.get('/public/entities/list', { params: { perPage: 'all' } })
      return response.data
    }

    const response = await api.get('/entities/list', { params: { perPage: 'all' } })
    return response.data
  },

  async listPaginated(params = {}) {
    // Visitante: rota pública de entidades.
    if (isVisitor()) {
      const response = await api.get('/public/entities/list', { params })
      return response.data
    }

    const response = await api.get('/entities/list', { params })
    return response.data
  },

  async show(id) {
    const response = await api.get(`/entities/${id}`)
    return response.data
  },

  /**
   * Cria nova entidade (endpoint autenticado - admin/developer).
   * A logo é gerenciada pelo Azure Blob SAS — não deve ser incluída aqui.
   */
  async create(data) {
    const response = await api.post('/entities/create', data)
    return response.data
  },

  /**
   * Atualiza entidade (endpoint autenticado - admin/developer).
   * A logo é gerenciada pelo Azure Blob SAS — não deve ser incluída aqui.
   */
  async update(id, data) {
    const response = await api.post(`/entities/${id}`, data)
    return response.data
  },

  async delete(id) {
    const response = await api.delete(`/entities/${id}`)
    return response.data
  },
}

export default entityService
