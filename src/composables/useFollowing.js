import { ref, computed } from 'vue'
import subscriptionService from '@/services/subscription.service'

const PER_PAGE = 100
// Reason recorded when the user follows someone by their own choice. The other
// reasons (course_enrollment, instance_admin, admin_global) are set by the system.
export const FOLLOW_REASON = 'user_follow'

/**
 * o backend não tem mais "assinatura obrigatória" (`is_mandatory` foi removido). Quem não é
 * Admin/Developer só cria `user_follow`; as demais são geradas pelo sistema e recriadas a cada
 * sincronização (mudança de perfil/tenant/customer, matrícula). Por isso só as `user_follow` podem
 * ser desfeitas pela tela; as automáticas aparecem identificadas e sem a ação.
 */
export const isAutomaticSubscription = (subscription) => (subscription?.reason || '') !== FOLLOW_REASON

/**
 * useFollowing — the authors/people the logged-in user follows ("quem eu sigo"),
 * plus follow / unfollow actions that screens can share (profile tab, news,
 * public profile).
 *
 * `subscriber_id` is always sent explicitly: for Admin/Developer/Trainer the
 * backend does not scope the listing/creation to the caller on its own.
 *
 * @param {Object}   deps
 * @param {Object}   deps.authStore  Needs `user.id`.
 * @param {Function} deps.t          vue-i18n translate function.
 */
export function useFollowing({ authStore, t }) {
  const loading = ref(false)
  const loaded = ref(false)
  const error = ref('')
  const actionError = ref('')
  const subscriptions = ref([])
  const removingId = ref(null)
  const pendingPublisherId = ref(null)

  const following = computed(() =>
    subscriptions.value.map((s) => ({
      id: s.id,
      publisherId: s.publisher?.id ?? null,
      name: s.publisher?.name || '',
      email: s.publisher?.email || '',
      reason: s.reason || '',
      isAutomatic: isAutomaticSubscription(s),
      since: s.created_at || '',
    })),
  )

  const subscriptionFor = (publisherId) =>
    subscriptions.value.find((s) => s.publisher?.id === publisherId) ?? null

  const isFollowing = (publisherId) => !!subscriptionFor(publisherId)
  const isAutomatic = (publisherId) => {
    const subscription = subscriptionFor(publisherId)
    return !!subscription && isAutomaticSubscription(subscription)
  }
  /** A person can be followed unless it is the user themself. */
  const canFollow = (publisherId) =>
    !!publisherId && !!authStore.user?.id && publisherId !== authStore.user.id
  const isPending = (publisherId) => pendingPublisherId.value === publisherId

  const load = async () => {
    if (!authStore.user?.id) return
    loading.value = true
    error.value = ''
    try {
      const res = await subscriptionService.list({
        subscriber_id: authStore.user.id,
        perPage: PER_PAGE,
      })
      const data = res?.data ?? res
      subscriptions.value = Array.isArray(data) ? data : []
      loaded.value = true
    } catch {
      error.value = t('profile.following_error_load')
    } finally {
      loading.value = false
    }
  }

  /** Loads once; later calls are no-ops (use `load` to force a refresh). */
  const ensureLoaded = () => (loaded.value || loading.value ? Promise.resolve() : load())

  const unfollow = async (subscriptionId) => {
    const item = subscriptions.value.find((s) => s.id === subscriptionId)
    if (!item || isAutomaticSubscription(item) || removingId.value !== null) return false

    removingId.value = subscriptionId
    actionError.value = ''
    try {
      await subscriptionService.delete(subscriptionId)
      subscriptions.value = subscriptions.value.filter((s) => s.id !== subscriptionId)
      return true
    } catch {
      actionError.value = t('profile.following_error_unfollow')
      return false
    } finally {
      removingId.value = null
    }
  }

  const follow = async (publisherId) => {
    if (!canFollow(publisherId) || isFollowing(publisherId) || pendingPublisherId.value !== null) {
      return false
    }

    pendingPublisherId.value = publisherId
    actionError.value = ''
    try {
      const res = await subscriptionService.create({
        subscriber_id: authStore.user.id,
        publisher_id: publisherId,
        reason: FOLLOW_REASON,
      })
      const created = res?.data ?? res
      subscriptions.value = [
        ...subscriptions.value,
        { ...created, publisher: created?.publisher ?? { id: publisherId } },
      ]
      return true
    } catch {
      actionError.value = t('follow.error_follow')
      return false
    } finally {
      pendingPublisherId.value = null
    }
  }

  /** Follow when not following, unfollow otherwise (automatic subscriptions are kept). */
  const toggleFollow = async (publisherId) => {
    const current = subscriptionFor(publisherId)
    if (!current) return follow(publisherId)
    if (isAutomaticSubscription(current) || pendingPublisherId.value !== null) return false

    pendingPublisherId.value = publisherId
    try {
      return await unfollow(current.id)
    } finally {
      pendingPublisherId.value = null
    }
  }

  return {
    loading,
    error,
    actionError,
    removingId,
    following,
    load,
    ensureLoaded,
    unfollow,
    follow,
    toggleFollow,
    isFollowing,
    isAutomatic,
    isPending,
    canFollow,
  }
}
