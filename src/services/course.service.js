import api from '@/lib/axios'
import { isVisitor, toPublicCourseParams, normalizePublicCourseResponse } from '@/lib/publicCatalog'

const courseService = {
  async list(filters = {}) {
    // Visitante: rota pública, só cursos ativos.
    if (isVisitor()) {
      const response = await api.get('/public/courses/list', { params: toPublicCourseParams(filters) })
      return normalizePublicCourseResponse(response.data)
    }

    const params = {}

    if (filters.name) params.name = filters.name
    if (filters.training_id) params.training_id = filters.training_id
    if (filters.course_dependency_id) params.course_dependency_id = filters.course_dependency_id
    if (filters.instructor_id) params.instructor_id = filters.instructor_id
    if (filters.supervisor_id) params.supervisor_id = filters.supervisor_id
    if (filters.is_published !== undefined) params.is_published = filters.is_published
    if (filters.page) params.page = filters.page
    // O backend só lê `perPage`; `per_page` seria ignorado e a lista voltaria com 10 itens.
    const perPage = filters.perPage ?? filters.per_page
    if (perPage) params.perPage = perPage
    if (filters.orderColumn) params.orderColumn = filters.orderColumn
    if (filters.orderDirection) params.orderDirection = filters.orderDirection
    if (filters.price !== undefined && filters.price !== null && filters.price !== '') params.price = filters.price

    const response = await api.get('/courses/list', { params })
    return response.data
  },

  async show(id) {
    // Visitante: rota pública; curso inativo responde 404.
    if (isVisitor()) {
      const response = await api.get(`/public/courses/${id}`)
      return normalizePublicCourseResponse(response.data)
    }

    const response = await api.get(`/courses/${id}`)
    return response.data
  },

  async create(data) {
    const payload = {
      name: data.name,
      training_id: data.training_id,
      price: data.price || 0,
    }

    if (data.instructor_id) {
      payload.instructor_id = data.instructor_id
    }
    if (data.supervisor_id) {
      payload.supervisor_id = data.supervisor_id
    }
    if (data.course_dependency_id) {
      payload.course_dependency_id = data.course_dependency_id
    }

    const response = await api.post('/courses/create', payload)
    return response.data
  },

  async update(id, data) {
    const payload = {
      name: data.name,
      training_id: data.training_id,
    }

    // price só entra no payload quando explicitamente enviado — do contrário
    // um reenvio da etapa de informações (sem tocar no preço) zeraria o valor
    // já definido na etapa de preço.
    if (data.price !== undefined) {
      payload.price = data.price
    }

    if (data.instructor_id) {
      payload.instructor_id = data.instructor_id
    }
    if (data.supervisor_id) {
      payload.supervisor_id = data.supervisor_id
    }
    if (data.course_dependency_id) {
      payload.course_dependency_id = data.course_dependency_id
    }
    // só no update (o create recusa `is_active`) e só quando informado,
    // para um reenvio de outra etapa não ativar/desativar o curso sem querer.
    if (typeof data.is_active === 'boolean') {
      payload.is_active = data.is_active
    }

    const response = await api.patch(`/courses/${id}`, payload)
    return response.data
  },

  async delete(id) {
    const response = await api.delete(`/courses/${id}`)
    return response.data
  },

  async getByUserPreferences(userId, params = {}) {
    const response = await api.get('/courses/by-user-preferences', {
      params: {
        user_id: userId,
        perPage: params.perPage || 20,
        orderColumn: params.orderColumn || 'name',
        orderDirection: params.orderDirection || 'ASC',
      },
    })
    return response.data
  },
}

export default courseService
