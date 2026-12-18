import api from '@/lib/axios'

const paymentService = {
  /**
   * Enrolls a user in a free (price 0) course (POST /payments/create with
   * `payment_method: "free"`).
   *
   * The backend approves the payment and enrolls the user asynchronously, so the
   * response carries the payment still as `pending`; the enrollment shows up in
   * GET /users/{id}/courses shortly after.
   *
   * @param {Object} params
   * @param {number|string} params.userId
   * @param {number|string} params.courseId
   * @returns {Promise<Object>} the payment returned by the backend
   */
  async enrollInFreeCourse({ userId, courseId }) {
    const response = await api.post('/payments/create', {
      user_id: userId,
      course_id: courseId,
      payment_method: 'free',
    })
    return response.data
  },
}

export default paymentService
