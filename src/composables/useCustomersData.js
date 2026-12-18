import { unref } from 'vue'
import customerService from '@/services/customer.service'
import userService from '@/services/user.service'

const PER_PAGE = 10

/**
 * useCustomersData — API calls for the customers management screen.
 *
 * State (customers, isLoading, error, pagination) lives in the view via
 * `useListManager`; refs are injected so this composable can update them
 * without owning a second copy.
 *
 * @param {Object} deps
 * @param {import('vue').Ref} deps.customers  Items ref from useListManager.
 * @param {import('vue').Ref} deps.isLoading  Loading flag from useListManager.
 * @param {import('vue').Ref} deps.error      Error message ref from useListManager.
 * @param {Function}          deps.setPaginationFromMeta  Pagination setter from useListManager.
 * @param {import('vue').Ref} deps.filters    Filters ref.
 * @param {Object}            deps.toast      useToast instance.
 * @param {Function}          deps.t          vue-i18n translate function.
 * @param {Object}            [deps.ownCustomer]  — Manager não tem listagem: vê só o próprio
 *   cliente. `{ enabled: boolean|Ref, userId: number|Ref }`; o JWT não traz o customer_id, então ele
 *   vem de `GET /users/{id}` (`customer.id`) e o cliente de `GET /customers/{id}`.
 */
export function useCustomersData({ customers, isLoading, error, setPaginationFromMeta, filters, toast, t, ownCustomer = null }) {
  const fetchOwnCustomer = async () => {
    const userRes = await userService.getUser(unref(ownCustomer.userId))
    const user = userRes?.data?.data ?? userRes?.data ?? userRes
    const customerId = user?.customer?.id
    if (!customerId) {
      customers.value = []
      setPaginationFromMeta({ current_page: 1, last_page: 1, total: 0 })
      return
    }
    const res = await customerService.show(customerId)
    const customer = res?.data ?? res
    customers.value = customer ? [customer] : []
    setPaginationFromMeta({ current_page: 1, last_page: 1, total: customers.value.length })
  }

  // ─── Fetch ────────────────────────────────────────────────────────────────
  const fetchCustomers = async (page = 1) => {
    isLoading.value = true
    error.value = ''
    try {
      if (ownCustomer && unref(ownCustomer.enabled)) {
        await fetchOwnCustomer()
        return
      }
      const params = { page, perPage: PER_PAGE }
      if (filters.value.name) params.company_name = filters.value.name

      const data = await customerService.listPaginated(params)
      customers.value = data.data || []
      setPaginationFromMeta(data.meta || {})
    } catch {
      error.value = t('customers_manage.error_load')
    } finally {
      isLoading.value = false
    }
  }

  // ─── Delete ───────────────────────────────────────────────────────────────
  /**
   * Deletes a customer by id.
   * Toasts on failure and re-throws so the caller can reset loading state.
   */
  const deleteCustomer = async (customerId) => {
    try {
      await customerService.delete(customerId)
    } catch {
      toast.error(t('customers_manage.error_delete'))
      throw new Error('delete_failed')
    }
  }

  return { fetchCustomers, deleteCustomer }
}
