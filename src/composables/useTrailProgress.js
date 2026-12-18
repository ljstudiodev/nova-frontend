import { ref, computed } from 'vue'
import { useCourseStructure } from '@/composables/useCourseStructure'

/**
 * useTrailProgress — trail data loading and progress calculation for TrailDetailsView.
 *
 * Owns: trail data, per-course progress map, and all derived computeds
 * (enrichedCourses, overallProgress, completedCourses, progressSegments).
 *
 * @param {Object} deps
 * @param {Object}   deps.trailStore        Pinia trail store.
 * @param {Object}   deps.userCoursesStore  Pinia user-courses store.
 * @param {Object}   deps.route             Vue Router current route.
 * @param {Object}   deps.toast             useToast instance.
 */
export function useTrailProgress({ trailStore, userCoursesStore, route, toast }) {
  // ─── State ────────────────────────────────────────────────────────────────
  const isLoading = ref(true)
  const trail = ref(null)
  const coursesProgress = ref({})

  // ─── Course structure composable (used for per-course progress calc) ──────
  const { loadNodes, calculateProgress } = useCourseStructure()

  // ─── Per-course progress ──────────────────────────────────────────────────
  const _calculateCourseProgress = async (courseId) => {
    try {
      await loadNodes(courseId)
      return calculateProgress()
    } catch {
      return 0
    }
  }

  // ─── Computed: enriched courses list ──────────────────────────────────────
  const enrichedCourses = computed(() => {
    if (!trail.value?.courses) return []

    return trail.value.courses.map((course) => {
      const enrolledCourse = userCoursesStore.getCourse(course.id)
      const calculatedProgress = coursesProgress.value[course.id] || 0

      let isLocked = false
      let dependencyName = null

      if (course.dependency) {
        const dependencyCourse = trail.value.courses.find((c) => c.id === course.dependency.id)
        const dependencyProgress = coursesProgress.value[course.dependency.id] || 0
        isLocked = dependencyProgress < 100
        dependencyName = dependencyCourse?.name || 'Curso anterior'
      }

      return {
        ...course,
        progress: calculatedProgress,
        status:
          calculatedProgress >= 100
            ? 'completed'
            : calculatedProgress > 0
              ? 'in-progress'
              : 'saved',
        duration: enrolledCourse?.duration || course.duration || '10h',
        lessons_count: enrolledCourse?.lessons_count || course.lessons_count || 25,
        isLocked,
        dependencyName,
      }
    })
  })

  // ─── Computed: summary stats ───────────────────────────────────────────────
  const overallProgress = computed(() => {
    if (!enrichedCourses.value.length) return 0
    const total = enrichedCourses.value.reduce((sum, c) => sum + (c.progress || 0), 0)
    return Math.round(total / enrichedCourses.value.length)
  })

  const completedCourses = computed(() =>
    enrichedCourses.value.filter((c) => c.progress >= 100).length,
  )

  // ─── Computed: SVG-connector segments ────────────────────────────────────
  const progressSegments = computed(() => {
    if (enrichedCourses.value.length <= 1) return []

    const CIRCLE_RADIUS = 32
    const DISTANCE_BETWEEN_CENTERS = 227
    const segments = []

    enrichedCourses.value.slice(0, -1).forEach((course, i) => {
      let color = 'bg-zinc-200 dark:bg-zinc-700'
      if (course.progress >= 100) {
        color = 'bg-gradient-to-b from-green-500 to-green-600'
      } else if (course.progress > 0) {
        color = 'segment-in-progress'
      }
      segments.push({
        top: `${i * DISTANCE_BETWEEN_CENTERS + CIRCLE_RADIUS}px`,
        height: `${DISTANCE_BETWEEN_CENTERS}px`,
        color,
      })
    })

    return segments
  })

  // ─── Load ─────────────────────────────────────────────────────────────────
  const loadTrail = async () => {
    isLoading.value = true
    try {
      userCoursesStore.loadFromLocalStorage()
      const response = await trailStore.fetchTrail(route.params.id)
      trail.value = response.data

      if (trail.value?.courses) {
        for (const course of trail.value.courses) {
          const progress = await _calculateCourseProgress(course.id)
          coursesProgress.value[course.id] = progress
        }
      }
    } catch {
      toast.error('Erro ao carregar trilha.')
    } finally {
      isLoading.value = false
    }
  }

  return {
    isLoading,
    trail,
    coursesProgress,
    enrichedCourses,
    overallProgress,
    completedCourses,
    progressSegments,
    loadTrail,
  }
}
