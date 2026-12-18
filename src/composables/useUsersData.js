import userService from '@/services/user.service'

/**
 * useUsersData — API calls for the users management screen.
 *
 * State lives in the `useListManager` instance in the view; the refs
 * are injected here so this composable can update them without owning
 * a second copy.
 *
 * @param {Object} deps
 * @param {import('vue').Ref} deps.users       Items ref from useListManager.
 * @param {import('vue').Ref} deps.isLoading   Loading flag from useListManager.
 * @param {import('vue').Ref} deps.error       Error message ref from useListManager.
 * @param {Object}            deps.toast       useToast instance.
 * @param {Function}          deps.t           vue-i18n translate function.
 */
export function useUsersData({ users, isLoading, error, toast, t }) {
  // ─── Fetch ────────────────────────────────────────────────────────────────
  const fetchUsers = async () => {
    isLoading.value = true
    error.value = ''
    try {
      const response = await userService.listInstructors()
      users.value = response.data.data || response.data || []
    } catch {
      error.value = t('users_manage.error_load')
    } finally {
      isLoading.value = false
    }
  }

  // ─── Delete ───────────────────────────────────────────────────────────────
  /**
   * Deletes a user by id.
   * Toasts on failure and re-throws so the caller can reset loading state.
   */
  const deleteUser = async (userId) => {
    try {
      await userService.delete(userId)
    } catch {
      toast.error(t('users_manage.error_delete'))
      throw new Error('delete_failed')
    }
  }

  return { fetchUsers, deleteUser }
}
