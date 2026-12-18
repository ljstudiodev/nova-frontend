import { computed } from 'vue'
import {
  getAssignableRoles,
  canManageRole,
  canPickCustomer,
  canPickTenant,
  getUserScope,
} from '@/config/userRoles'

/**
 * useUserPermissions — what the logged-in role may do on the users screen:
 * which roles it can assign, which listed users it can edit/delete, and
 * whether it picks the customer itself.
 *
 * @param {Object} deps
 * @param {Object} deps.authStore  Needs `role` (lower-case role name or null).
 */
export function useUserPermissions({ authStore }) {
  const assignableRoles = computed(() => getAssignableRoles(authStore.role))
  const showTenantField = computed(() => canPickTenant(authStore.role))
  const showCustomerField = computed(() => canPickCustomer(authStore.role))
  const userScope = computed(() => getUserScope(authStore.role))

  /** The role name of a listed user (`roles[0].name` or the flat `role`). */
  const roleOf = (user) => user?.roles?.[0]?.name ?? user?.role ?? null

  /**
   * Whether the logged-in user may edit/delete `user`. A person is never
   * managed by themself here (the profile page is for that).
   */
  const canManage = (user) => {
    if (!user) return false
    if (authStore.user?.id != null && user.id === authStore.user.id) return false
    return canManageRole(authStore.role, roleOf(user))
  }

  return { assignableRoles, showTenantField, showCustomerField, userScope, canManage }
}
