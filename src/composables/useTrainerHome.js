import { ref } from 'vue'
import courseService from '@/services/course.service'
import dashboardService from '@/services/dashboard.service'

/**
 * useTrainerHome — dados da home do instrutor (role trainer).
 *
 * Carrega os cursos do próprio instrutor (a listagem não é escopada no
 * backend para Trainer, então filtramos por instructor_id) e as métricas do
 * dashboard (essas o backend já escopa por role).
 *
 * @param {Object} deps
 * @param {Object} deps.authStore  Auth Pinia store (provides user.id).
 */
export function useTrainerHome({ authStore }) {
  const loadingCourses = ref(false)
  const loadingMetrics = ref(false)

  const myCourses = ref([])
  const metrics = ref({
    totalCourses: 0,
    totalStudents: 0,
    totalEnrollments: 0,
    completionRate: 0,
  })

  const _mapCourse = (course) => ({
    id: course.id,
    name: course.name,
    trainingName: course.training?.name ?? null,
    thumbnail_path: course.thumbnail_path ?? null,
    entityName: course.training?.entity?.name ?? null,
    entityLogo: course.training?.entity?.logo ?? null,
    isPublished: course.is_published ?? null,
  })

  const loadTrainerHome = async () => {
    const userId = authStore.user?.id
    if (!userId) return

    loadingCourses.value = true
    loadingMetrics.value = true

    const [coursesResult, statsResult] = await Promise.allSettled([
      courseService.list({ instructor_id: userId, perPage: 6 }),
      dashboardService.getStats(),
    ])

    myCourses.value = coursesResult.status === 'fulfilled'
      ? (coursesResult.value?.data ?? []).map(_mapCourse)
      : []
    loadingCourses.value = false

    if (statsResult.status === 'fulfilled') {
      const stats = statsResult.value ?? {}
      metrics.value = {
        totalCourses: stats.total_courses ?? 0,
        totalStudents: stats.total_students ?? 0,
        totalEnrollments: stats.total_enrollments ?? 0,
        completionRate: stats.completion_rate ?? 0,
      }
    }
    loadingMetrics.value = false
  }

  return {
    loadingCourses,
    loadingMetrics,
    myCourses,
    metrics,
    loadTrainerHome,
  }
}
