import { ref, computed } from 'vue'
import publicProfileService from '@/services/publicProfile.service'

/**
 * usePublicProfile — public profile of an instructor/author (`/people/:id`): who they are,
 * their published courses and newsletters, and the follow action.
 *
 * A 404 (no such user) or 403 (outside the requester's tenant) both end as `notFound`;
 * any other failure sets `hasError`.
 *
 * @param {Object} deps
 * @param {import('vue').Ref<string|number>} deps.userId   Id from the route.
 * @param {Object} deps.following  A `useFollowing` instance.
 * @param {Object} deps.authStore  Needs `isAuthenticated`.
 */
export function usePublicProfile({ userId, following, authStore }) {
  const profile = ref(null)
  const isLoading = ref(false)
  const notFound = ref(false)
  const hasError = ref(false)
  let requestId = 0

  const courses = computed(() => profile.value?.courses ?? [])
  const newsletters = computed(() => profile.value?.newsletters ?? [])

  /**
   * Dados do cabeçalho vindos do backend. `email`/`phone` só chegam quando a pessoa
   * deixou o contato público; os totais contam todos os cursos/newsletters, não só os listados.
   */
  const details = computed(() => {
    const p = profile.value
    return {
      professionalRegister: p?.professional_register || '',
      email: p?.email || '',
      phone: p?.phone || '',
      coursesTotal: p?.courses_total ?? courses.value.length,
      newslettersTotal: p?.newsletters_total ?? newsletters.value.length,
    }
  })
  const hasContact = computed(() => !!(details.value.email || details.value.phone))

  /** The button is hidden on the user's own profile. */
  const showFollow = computed(() => !!profile.value && following.canFollow(profile.value.id))
  const isFollowing = computed(() => !!profile.value && following.isFollowing(profile.value.id))
  const isPending = computed(() => !!profile.value && following.isPending(profile.value.id))
  const isLocked = computed(() => !!profile.value && following.isAutomatic(profile.value.id))

  const load = async () => {
    const current = ++requestId
    isLoading.value = true
    notFound.value = false
    hasError.value = false
    profile.value = null
    try {
      const [body] = await Promise.all([
        publicProfileService.get(userId.value),
        authStore.isAuthenticated ? following.ensureLoaded() : Promise.resolve(),
      ])
      if (current !== requestId) return
      profile.value = body?.data ?? body ?? null
      notFound.value = !profile.value
    } catch (error) {
      if (current !== requestId) return
      const status = error?.response?.status
      if (status === 404 || status === 403) notFound.value = true
      else hasError.value = true
    } finally {
      if (current === requestId) isLoading.value = false
    }
  }

  const toggleFollow = () => (profile.value ? following.toggleFollow(profile.value.id) : Promise.resolve(false))

  return {
    profile,
    courses,
    newsletters,
    details,
    hasContact,
    isLoading,
    notFound,
    hasError,
    showFollow,
    isFollowing,
    isPending,
    isLocked,
    load,
    toggleFollow,
  }
}
