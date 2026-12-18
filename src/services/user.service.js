import api from '@/lib/axios'

const userService = {
  listInstructors() {
    return api.get('/users/list', { params: { perPage: 'all' } })
  },

  /**
   * Lista usuários com filtros (ex.: `{ groups: [groupId] }` para achar os
   * membros atuais de um Group — GET /users/list?groups[]=<id>).
   */
  list(params = {}) {
    return api.get('/users/list', { params })
  },

  create(data) {
    return api.post('/users/create', data)
  },

  update(userId, data) {
    return api.patch(`/users/${userId}`, data)
  },

  getUser(userId) {
    return api.get(`/users/${userId}`)
  },

  delete(userId) {
    return api.delete(`/users/${userId}`)
  },
}

export default userService
