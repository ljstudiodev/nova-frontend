import { computed } from 'vue'

/**
 * useCourseInstructor — instructor "channel" row of the course page: who the
 * instructor is and the follow action. Visitors who try to follow are sent to
 * login and come back to the same course afterwards.
 *
 * @param {Object} deps
 * @param {import('vue').Ref<Object|null>} deps.course
 * @param {Object} deps.authStore  Needs `isAuthenticated`.
 * @param {Object} deps.following  A `useFollowing` instance.
 * @param {Object} deps.route
 * @param {Object} deps.router
 */
export function useCourseInstructor({ course, authStore, following, route, router }) {
  const instructor = computed(() => {
    const i = course.value?.instructor
    return i?.id && i?.name ? { id: i.id, name: i.name, photo: i.photo || i.avatar || '' } : null
  })

  const isOwn = computed(() => !!instructor.value && !following.canFollow(instructor.value.id) && authStore.isAuthenticated)

  /** The row is shown to everyone; the button is hidden only on the user's own course. */
  const showFollow = computed(() => !!instructor.value && !isOwn.value)

  const isFollowing = computed(() => !!instructor.value && following.isFollowing(instructor.value.id))
  const isPending = computed(() => !!instructor.value && following.isPending(instructor.value.id))
  const isLocked = computed(() => !!instructor.value && following.isAutomatic(instructor.value.id))

  const load = () => (authStore.isAuthenticated ? following.ensureLoaded() : Promise.resolve())

  const toggle = () => {
    if (!instructor.value) return Promise.resolve(false)
    if (!authStore.isAuthenticated) {
      router.push({ name: 'login', query: { redirect: route.fullPath } })
      return Promise.resolve(false)
    }
    return following.toggleFollow(instructor.value.id)
  }

  return { instructor, showFollow, isFollowing, isPending, isLocked, load, toggle }
}
