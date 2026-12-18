import { ref, computed } from 'vue'
import { isFreeCourse } from '@/composables/useCheckout'

/**
 * useCourseEnrollScreen — state of the free-enrollment screen (`/courses/:id/enroll`):
 * loads the course, decides whether the screen applies to it and tracks the terms checkbox.
 *
 * The screen only makes sense for a free course the user does not have yet:
 *  - a course that costs money goes back to the course page (it is sold through the cart);
 *  - a course the user is already enrolled in goes straight to its page in "Meus cursos".
 *
 * @param {Object} deps
 * @param {() => (string|number)} deps.courseId   Id from the route.
 * @param {Object} deps.courseStore               Needs `fetchCourse(id)`.
 * @param {(courseId: number|string) => boolean} deps.isEnrolled  Server list + local store.
 * @param {() => Promise<void>} deps.loadEnrolled Loads the server enrollment list (once).
 * @param {Object} deps.router                    Needs `replace`.
 * @param {import('vue').Ref<Array>} [deps.nodes]       Course modules (with their `lessons`), for the summary.
 * @param {(courseId: number|string) => Promise<void>} [deps.loadNodes]  Fills `nodes`.
 */
export function useCourseEnrollScreen({
  courseId,
  courseStore,
  isEnrolled,
  loadEnrolled,
  router,
  nodes = ref([]),
  loadNodes = async () => {},
}) {
  const course = ref(null)
  const isLoading = ref(true)
  const loadFailed = ref(false)
  const acceptedTerms = ref(false)

  /** True when the screen can show the confirmation (free course, not enrolled yet). */
  const canEnroll = computed(() => !!course.value && isFreeCourse(course.value) && !isEnrolled(course.value.id))

  /** The confirm button is only live once the terms are accepted. */
  const canConfirm = computed(() => canEnroll.value && acceptedTerms.value)

  /** Who teaches the course (same shape the course page uses); null when the API sends none. */
  const instructor = computed(() => {
    const i = course.value?.instructor
    return i?.id && i?.name ? { id: i.id, name: i.name, photo: i.photo || i.avatar || '' } : null
  })

  const modulesCount = computed(() => nodes.value?.length ?? 0)
  const lessonsCount = computed(() =>
    (nodes.value ?? []).reduce((total, node) => total + (node.lessons?.length || 0), 0),
  )

  const load = async () => {
    isLoading.value = true
    loadFailed.value = false
    acceptedTerms.value = false

    try {
      await loadEnrolled()
      const response = await courseStore.fetchCourse(courseId())
      course.value = response?.data || response || null
    } catch {
      course.value = null
      loadFailed.value = true
      isLoading.value = false
      return false
    }

    isLoading.value = false

    if (!course.value) {
      loadFailed.value = true
      return false
    }

    if (isEnrolled(course.value.id)) {
      router.replace({ name: 'my-course-details', params: { id: course.value.id } })
      return false
    }

    if (!isFreeCourse(course.value)) {
      router.replace({ name: 'course-details', params: { id: course.value.id } })
      return false
    }

    // The structure only decorates the summary: a failure here must not block the enrollment.
    try {
      await loadNodes(course.value.id)
    } catch {
      // keeps the counters at zero
    }

    return true
  }

  return {
    course,
    isLoading,
    loadFailed,
    acceptedTerms,
    canEnroll,
    canConfirm,
    instructor,
    modulesCount,
    lessonsCount,
    load,
  }
}
