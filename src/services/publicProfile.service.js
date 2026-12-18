import api from '@/lib/axios'

/**
 * publicProfileService — HTTP calls for the public profile of an instructor/author.
 */
const publicProfileService = {
  /**
   * Limited profile of a user: `{ id, name, courses[], newsletters[] }`, with only the
   * active courses (as instructor) and active newsletters. GET /users/profile/{id}.
   */
  async get(id) {
    const response = await api.get(`/users/profile/${id}`)
    return response.data
  },
}

export default publicProfileService
