import { ref } from 'vue'

/**
 * useEnrolledCourseIds — which courses the logged-in user is enrolled in,
 * according to the server (not to the local, browser-cached store).
 *
 * Screens that offer a course (catalog, search, course details) use
 * `isEnrolled(courseId)` to avoid selling/enrolling someone into a course they
 * already have.
 *
 * @param {Object} deps
 * @param {Object} deps.authStore         Needs `user.id`.
 * @param {Object} deps.userCourseService `listByUser(userId, params)`.
 */
export function useEnrolledCourseIds({ authStore, userCourseService }) {
  const ids = ref(new Set())
  const loading = ref(false)
  const loaded = ref(false)
  const error = ref(false)

  const load = async () => {
    const userId = authStore.user?.id
    if (!userId) {
      ids.value = new Set()
      loaded.value = false
      return
    }

    loading.value = true
    error.value = false
    try {
      const response = await userCourseService.listByUser(userId, { perPage: 500 })
      const list = response?.data ?? response
      ids.value = new Set(
        (Array.isArray(list) ? list : []).map((entry) => Number(entry.course_id)),
      )
      loaded.value = true
    } catch {
      ids.value = new Set()
      error.value = true
    } finally {
      loading.value = false
    }
  }

  /** Loads once; later calls are no-ops (use `load` to force a refresh). */
  const ensureLoaded = () => (loaded.value || loading.value ? Promise.resolve() : load())

  const isEnrolled = (courseId) => ids.value.has(Number(courseId))

  return { loading, loaded, error, load, ensureLoaded, isEnrolled }
}
