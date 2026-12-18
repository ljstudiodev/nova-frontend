import tenantService from '@/services/tenant.service'

/**
 * useTenantsData — data fetching and delete for TenantsManageView.
 *
 * State refs (tenants, isLoading, error) are owned by useListManager and
 * injected here so both composables share the same reactive source.
 *
 * @param {Object}   deps
 * @param {import('vue').Ref} deps.tenants    items ref from useListManager
 * @param {import('vue').Ref} deps.isLoading  isLoading ref
 * @param {import('vue').Ref} deps.error      error ref
 * @param {Object}   deps.toast               toast helper ({ error })
 * @param {Function} deps.t                   i18n translate function
 */
export function useTenantsData({ tenants, isLoading, error, toast, t }) {
  const fetchTenants = async () => {
    isLoading.value = true
    error.value = ''
    try {
      const result = await tenantService.list()
      tenants.value = result.data || result || []
    } catch {
      error.value = t('tenants_manage.error_load')
    } finally {
      isLoading.value = false
    }
  }

  const deleteTenant = async (tenantId) => {
    try {
      await tenantService.delete(tenantId)
    } catch {
      toast.error(t('tenants_manage.error_delete'))
      throw new Error()
    }
  }

  return { fetchTenants, deleteTenant }
}
