import entityService from '@/services/entity.service'

/**
 * useEntitiesData — API calls for the entities management screen.
 *
 * State (entities, isLoading, error, pagination) lives in the view via
 * `useListManager`; refs are injected so this composable can update them
 * without owning a second copy.
 *
 * @param {Object} deps
 * @param {import('vue').Ref} deps.entities    Items ref from useListManager.
 * @param {import('vue').Ref} deps.isLoading   Loading flag from useListManager.
 * @param {import('vue').Ref} deps.error       Error message ref from useListManager.
 * @param {Function}          deps.setPaginationFromMeta  Pagination setter from useListManager.
 * @param {import('vue').Ref} deps.filters     Filters ref.
 * @param {Object}            deps.toast       useToast instance.
 * @param {Function}          deps.t           vue-i18n translate function.
 */
export function useEntitiesData({ entities, isLoading, error, setPaginationFromMeta, filters, toast, t }) {
  // ─── Fetch ────────────────────────────────────────────────────────────────
  const fetchEntities = async (page = 1) => {
    isLoading.value = true
    error.value = ''
    try {
      const params = { page, perPage: 12 }
      if (filters.value.name) params.name = filters.value.name

      const data = await entityService.listPaginated(params)
      entities.value = data.data || []
      setPaginationFromMeta(data.meta)
    } catch {
      error.value = t('entities_manage.error_load')
    } finally {
      isLoading.value = false
    }
  }

  // ─── Delete ───────────────────────────────────────────────────────────────
  /**
   * Deletes an entity by id.
   * Toasts on failure and re-throws so the caller can reset loading state.
   */
  const deleteEntity = async (entityId) => {
    try {
      await entityService.delete(entityId)
    } catch {
      toast.error(t('entities_manage.error_delete'))
      throw new Error('delete_failed')
    }
  }

  return { fetchEntities, deleteEntity }
}
