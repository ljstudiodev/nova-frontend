import { ref } from 'vue'
import api from '@/lib/axios'
import { getCourseEntityColor } from '@/lib/entityColors'

/**
 * useMyCourses — loads enrolled courses and their progress from the backend.
 *
 * Two-phase fetch (mirrors useHomeData strategy):
 *   Phase 1: GET /users/{id}/courses — full enrollment list (course_id, course_name, is_completed)
 *   Phase 2: GET /users-progress/list filtered by course_ids — per-lesson progress records
 *             (each item carries the full course object via lesson.node.course)
 *
 * Courses enrolled but with no progress yet are still included (progress = 0, status = in-progress).
 * Results are written to userCoursesStore.enrolledCourses via setEnrolledCourses().
 *
 * @param {Object} deps
 * @param {Object}   deps.userCoursesStore  Pinia user-courses store.
 * @param {Object}   deps.authStore         Pinia auth store.
 * @param {Function} deps.t                 vue-i18n translate function.
 */
export function useMyCourses({ userCoursesStore, authStore, t }) {
  // ─── State ────────────────────────────────────────────────────────────────
  const isLoading = ref(true)
  const hasError = ref(null)

  // ─── Private helpers ──────────────────────────────────────────────────────
  const _getCourseFromProgress = (entry) => entry?.lesson?.node?.course ?? null

  // ─── Load ─────────────────────────────────────────────────────────────────
  const loadCourses = async () => {
    isLoading.value = true
    hasError.value = null

    const userId = authStore.user?.id
    if (!userId) {
      userCoursesStore.setEnrolledCourses([])
      isLoading.value = false
      return
    }

    try {
      // ── Phase 1: enrollment list ──────────────────────────────────────────
      const enrolledResult = await api.get(`/users/${userId}/courses`, { params: { perPage: 500 } })
      const enrolledList = enrolledResult.data?.data ?? []
      const courseIdList = enrolledList.map((c) => c.course_id)

      if (courseIdList.length === 0) {
        userCoursesStore.setEnrolledCourses([])
        return
      }

      // ── Phase 2: per-lesson progress filtered by enrolled course_ids ──────
      const progressResult = await api.get('/users-progress/list', {
        params: {
          user_id: userId,
          course_id: courseIdList,
          orderColumn: 'updated_at',
          orderDirection: 'DESC',
        },
      })
      const progressItems = progressResult.data?.data ?? []

      // Build course map from progress items (which carry full course objects)
      const courseMap = new Map()
      for (const item of progressItems) {
        const course = _getCourseFromProgress(item)
        if (!course?.id) continue
        if (!courseMap.has(course.id)) {
          courseMap.set(course.id, {
            id: course.id,
            name: course.name,
            description: course.description ?? null,
            duration: course.duration ?? null,
            lessons_count: course.lessons_count ?? 0,
            completedLessons: 0,
            thumbnail_path: course.thumbnail_path ?? null,
            entityLogo: course.training?.entity?.logo ?? null,
            entityColor: getCourseEntityColor(course),
            entityName: course.training?.entity?.name ?? null,
            trainingName: course.training?.name ?? null,
          })
        }
        if (item.is_completed) courseMap.get(course.id).completedLessons++
      }

      // Include enrolled courses that have no progress record yet
      for (const enrolled of enrolledList) {
        if (!courseMap.has(enrolled.course_id)) {
          courseMap.set(enrolled.course_id, {
            id: enrolled.course_id,
            name: enrolled.course_name ?? '',
            description: null,
            duration: null,
            lessons_count: 0,
            completedLessons: 0,
            thumbnail_path: enrolled.thumbnail_path ?? null,
            entityLogo: null,
            entityColor: null,
            entityName: null,
            trainingName: null,
          })
        }
      }

      // Build enrollment lookup for is_completed flag from the pivot
      const enrollmentByid = new Map(enrolledList.map((c) => [c.course_id, c]))

      const courses = [...courseMap.values()].map((c) => {
        const enrollment = enrollmentByid.get(c.id)
        const progress = c.lessons_count > 0
          ? Math.round((c.completedLessons / c.lessons_count) * 100)
          : 0
        const isCompleted = !!enrollment?.is_completed || progress >= 100
        return {
          id: c.id,
          name: c.name,
          description: c.description,
          duration: c.duration,
          lessons_count: c.lessons_count,
          completedLessons: c.completedLessons,
          progress,
          status: isCompleted ? 'completed' : 'in-progress',
          thumbnail_path: c.thumbnail_path,
          entityLogo: c.entityLogo,
          entityColor: c.entityColor,
          entityName: c.entityName,
          trainingName: c.trainingName,
        }
      })

      userCoursesStore.setEnrolledCourses(courses)
    } catch {
      hasError.value = t('my_courses.error_load')
    } finally {
      isLoading.value = false
    }
  }

  return { isLoading, hasError, loadCourses }
}
