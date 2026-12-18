import api from '@/lib/axios'

const userCourseService = {
  /**
   * Lista os cursos em que um usuário está matriculado
   * (GET /users/{id}/courses): `course_id`, `course_name`, `value_paid`,
   * `completed_at`.
   *
   * @param {number|string} userId
   * @param {Object} [params]
   * @returns {Promise<{ data: Array, meta?: Object }>}
   */
  async listByUser(userId, params = {}) {
    const response = await api.get(`/users/${userId}/courses`, { params })
    return response.data
  },
}

export default userCourseService
