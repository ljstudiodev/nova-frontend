import { describe, it, expect, vi, beforeEach } from 'vitest'
import { ref } from 'vue'
import { useTenantsData } from '../useTenantsData'

vi.mock('@/services/tenant.service', () => ({
  default: { list: vi.fn(), delete: vi.fn() },
}))
import tenantService from '@/services/tenant.service'

const makeToast = () => ({ error: vi.fn() })
const makeT = () => (key) => key

function make(overrides = {}) {
  const tenants = ref([])
  const isLoading = ref(false)
  const error = ref('')
  const toast = overrides.toast ?? makeToast()
  const t = overrides.t ?? makeT()
  const data = useTenantsData({ tenants, isLoading, error, toast, t })
  return { ...data, tenants, isLoading, error, toast }
}

beforeEach(() => vi.clearAllMocks())

describe('useTenantsData – fetchTenants', () => {
  it('sets isLoading true during fetch', async () => {
    let capturedLoading
    tenantService.list.mockImplementation(async () => {
      capturedLoading = true
      return { data: [] }
    })
    const { fetchTenants, isLoading } = make()
    await fetchTenants()
    expect(capturedLoading).toBe(true)
    expect(isLoading.value).toBe(false)
  })

  it('populates tenants from response.data', async () => {
    tenantService.list.mockResolvedValue({ data: [{ id: 1, name: 'Acme' }] })
    const { fetchTenants, tenants } = make()
    await fetchTenants()
    expect(tenants.value).toEqual([{ id: 1, name: 'Acme' }])
  })

  it('falls back to raw result when .data missing', async () => {
    tenantService.list.mockResolvedValue([{ id: 2 }])
    const { fetchTenants, tenants } = make()
    await fetchTenants()
    expect(tenants.value).toEqual([{ id: 2 }])
  })

  it('sets error on API failure', async () => {
    tenantService.list.mockRejectedValue(new Error('network'))
    const { fetchTenants, error } = make()
    await fetchTenants()
    expect(error.value).toBe('tenants_manage.error_load')
  })

  it('resets isLoading false after failure', async () => {
    tenantService.list.mockRejectedValue(new Error('network'))
    const { fetchTenants, isLoading } = make()
    await fetchTenants()
    expect(isLoading.value).toBe(false)
  })
})

describe('useTenantsData – deleteTenant', () => {
  it('calls tenantService.delete with the id', async () => {
    tenantService.delete.mockResolvedValue({})
    const { deleteTenant } = make()
    await deleteTenant(3)
    expect(tenantService.delete).toHaveBeenCalledWith(3)
  })

  it('toasts error and re-throws on failure', async () => {
    tenantService.delete.mockRejectedValue(new Error('forbidden'))
    const toast = makeToast()
    const { deleteTenant } = make({ toast })
    await expect(deleteTenant(3)).rejects.toThrow()
    expect(toast.error).toHaveBeenCalled()
  })
})
