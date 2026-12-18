import groupService from '@/services/group.service'

const PER_PAGE = 10

/**
 * useGroupsData — API calls for the groups management screen.
 *
 * State (groups, isLoading, error, pagination) lives in the view via
 * `useListManager`; refs are injected so this composable can update them
 * without owning a second copy.
 *
 * @param {Object} deps
 * @param {import('vue').Ref} deps.groups     Items ref from useListManager.
 * @param {import('vue').Ref} deps.isLoading  Loading flag from useListManager.
 * @param {import('vue').Ref} deps.error      Error message ref from useListManager.
 * @param {Function}          deps.setPaginationFromMeta  Pagination setter from useListManager.
 * @param {import('vue').Ref} deps.filters    Filters ref.
 * @param {Object}            deps.toast      useToast instance.
 * @param {Function}          deps.t          vue-i18n translate function.
 */
export function useGroupsData({ groups, isLoading, error, setPaginationFromMeta, filters, toast, t }) {
  // ─── Fetch ────────────────────────────────────────────────────────────────
  const fetchGroups = async (page = 1) => {
    isLoading.value = true
    error.value = ''
    try {
      const params = { page, perPage: PER_PAGE }
      if (filters.value.name) params.name = filters.value.name

      const data = await groupService.listPaginated(params)
      groups.value = data.data || []
      setPaginationFromMeta(data.meta || {})
    } catch {
      error.value = t('groups_manage.error_load')
    } finally {
      isLoading.value = false
    }
  }

  // ─── Delete ───────────────────────────────────────────────────────────────
  /**
   * Deletes a group by id.
   * Toasts on failure and re-throws so the caller can reset loading state.
   */
  const deleteGroup = async (groupId) => {
    try {
      await groupService.delete(groupId)
    } catch {
      toast.error(t('groups_manage.error_delete'))
      throw new Error('delete_failed')
    }
  }

  return { fetchGroups, deleteGroup }
}
