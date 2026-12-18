/**
 * useCourseAccessGate — validates, against the server, that the logged-in user is
 * enrolled in a course before the "my course" screen opens.
 *
 * The local store (cached in localStorage) is NOT proof of enrollment: it can be empty
 * on another browser/device or stale after the enrollment changed. So the enrollment
 * list is always re-loaded from the backend first (see useMyCourses) and only then does
 * the gate look at the store. If the list cannot be loaded, access is denied.
 *
 * @param {Object} deps
 * @param {Object} deps.userCoursesStore  Needs `getCourse(courseId)`.
 * @param {() => Promise<void>} deps.loadCourses  useMyCourses().loadCourses.
 * @param {import('vue').Ref<string|null>} deps.hasError  useMyCourses().hasError.
 * @param {Object} deps.router            Needs `push`.
 */
export function useCourseAccessGate({ userCoursesStore, loadCourses, hasError, router }) {
  /**
   * @param {number|string} courseId
   * @returns {Promise<boolean>} true when the user is enrolled; otherwise redirects to
   *   `my-courses` and returns false.
   */
  const ensureAccess = async (courseId) => {
    await loadCourses()

    const enrolled = !hasError.value && !!userCoursesStore.getCourse(Number(courseId))
    if (!enrolled) {
      router.push({ name: 'my-courses' })
    }
    return enrolled
  }

  return { ensureAccess }
}
