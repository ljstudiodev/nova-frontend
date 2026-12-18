import { computed } from 'vue'

/**
 * useTrailPermissions — o que o usuário logado pode fazer com trilhas.
 * Espelha a TrailPolicy do backend: qualquer usuário logado cria trilhas;
 * editar e excluir é só nas próprias, e Admin/Developer mexem em todas.
 *
 * @param {Object} deps
 * @param {Object} deps.authStore  Precisa de `user`, `isAuthenticated` e `hasAnyRole`.
 */
export function useTrailPermissions({ authStore }) {
  const isAdminLike = computed(() => authStore.hasAnyRole(['admin', 'developer']))

  /** Qualquer usuário logado pode criar a própria trilha. */
  const canCreate = computed(() => !!authStore.isAuthenticated)

  /** O criador vem como objeto `{ id }` (TrailResource) ou, em alguns retornos, só o id. */
  const creatorId = (trail) => {
    const creator = trail?.created_by
    return creator !== null && typeof creator === 'object' ? creator.id : creator
  }

  const isOwner = (trail) => {
    const owner = creatorId(trail)
    const me = authStore.user?.id
    return owner != null && me != null && owner === me
  }

  /** Pode editar e excluir esta trilha: é dono dela, ou é Admin/Developer. */
  const canManageTrail = (trail) => isAdminLike.value || isOwner(trail)

  return { canCreate, canManageTrail }
}
