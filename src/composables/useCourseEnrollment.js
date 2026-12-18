import { ref } from 'vue'

const CONFIRM_ATTEMPTS = 5
const CONFIRM_INTERVAL_MS = 1000

const defaultSleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

/**
 * Free-course enrollment, run from the enrollment screen (`/courses/:id/enroll`).
 *
 * The enrollment is a real API call (POST /payments/create with `free`, through
 * `userCoursesStore.enrollFreeCourse`). The backend approves it asynchronously, so after
 * the call is accepted we briefly check the server list (GET /users/{id}/courses) to
 * confirm; if it has not shown up yet the user is told it is being processed.
 *
 * Login is not handled here: the enrollment route is not public, so the router guard
 * already sends visitors to the login page and brings them back to the screen.
 *
 * @param {Object} deps
 * @param {import('vue').Ref<Object|null>} deps.course
 * @param {Object} deps.router
 * @param {Object} deps.authStore            Needs `user`.
 * @param {Object} deps.userCoursesStore     Needs `enrollFreeCourse`.
 * @param {Object} deps.userCourseService    Needs `listByUser(userId, params)`.
 * @param {Object} deps.toast                Needs `success`, `info`, `error`.
 * @param {(ms: number) => Promise<void>} [deps.sleep]
 * @param {number} [deps.confirmAttempts]
 * @param {number} [deps.confirmIntervalMs]
 */
export function useCourseEnrollment({
  course,
  router,
  authStore,
  userCoursesStore,
  userCourseService,
  toast,
  sleep = defaultSleep,
  confirmAttempts = CONFIRM_ATTEMPTS,
  confirmIntervalMs = CONFIRM_INTERVAL_MS,
}) {
  const isEnrolling = ref(false)
  /** Last failure, to show inline on the screen (the toast disappears on its own). */
  const errorMessage = ref('')

  /** True once the course shows up in the user's server-side enrollment list. */
  const waitForEnrollment = async (courseId) => {
    for (let attempt = 0; attempt < confirmAttempts; attempt++) {
      try {
        const response = await userCourseService.listByUser(authStore.user?.id, { perPage: 500 })
        const list = response?.data ?? response
        if (Array.isArray(list) && list.some((entry) => Number(entry.course_id) === Number(courseId))) {
          return true
        }
      } catch {
        // keep trying: the backend processes the enrollment regardless of this check
      }

      if (attempt < confirmAttempts - 1) await sleep(confirmIntervalMs)
    }
    return false
  }

  const enroll = async () => {
    const current = course.value
    if (!current || isEnrolling.value) return false

    isEnrolling.value = true
    errorMessage.value = ''

    try {
      await userCoursesStore.enrollFreeCourse(current, authStore.user?.id)
    } catch (err) {
      const message =
        err?.response?.data?.message || 'Não foi possível concluir a matrícula. Tente novamente.'
      errorMessage.value = message
      toast.error(message, err?.response?.status ?? null)
      isEnrolling.value = false
      return false
    }

    const confirmed = await waitForEnrollment(current.id)
    if (confirmed) {
      toast.success(`Você foi matriculado em ${current.name}!`)
    } else {
      toast.info(
        `Sua matrícula em ${current.name} está sendo processada e aparecerá em Meus Cursos em instantes.`,
      )
    }

    isEnrolling.value = false
    router.push({ name: 'my-courses' })
    return true
  }

  return { enroll, isEnrolling, errorMessage }
}
