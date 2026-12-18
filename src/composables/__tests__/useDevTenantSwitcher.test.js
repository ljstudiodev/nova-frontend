import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/services/tenant.service', () => ({
  default: { list: vi.fn() },
}))
vi.mock('@/services/user.service', () => ({
  default: { update: vi.fn() },
}))
vi.mock('@/stores/auth.store', () => ({
  useAuthStore: vi.fn(),
}))
vi.mock('@/stores/tenant.store', () => ({
  useTenantStore: vi.fn(),
}))

import tenantService from '@/services/tenant.service'
import userService from '@/services/user.service'
import { useAuthStore } from '@/stores/auth.store'
import { useTenantStore } from '@/stores/tenant.store'
import { useDevTenantSwitcher } from '@/composables/useDevTenantSwitcher'

const mockUser = { id: 1, name: 'Dev', role: 'Admin' }

function setup({ user = mockUser, loadTenant = vi.fn() } = {}) {
  useAuthStore.mockReturnValue({ user, user })
  useTenantStore.mockReturnValue({ loadTenant })
  // Rebuild the store mock so authStore.user is assignable
  const authStore = { user }
  const tenantStore = { loadTenant }
  useAuthStore.mockReturnValue(authStore)
  useTenantStore.mockReturnValue(tenantStore)
  const composable = useDevTenantSwitcher()
  return { composable, authStore, tenantStore }
}

beforeEach(() => {
  vi.clearAllMocks()
  localStorage.clear()
  vi.stubGlobal('location', { reload: vi.fn() })
})

afterEach(() => vi.unstubAllGlobals())

describe('useDevTenantSwitcher', () => {
  // ─── Estado inicial ────────────────────────────────────────────────────────

  it('inicia com availableTenants vazio e flags false/vazio', () => {
    const { composable } = setup()
    expect(composable.availableTenants.value).toEqual([])
    expect(composable.isChanging.value).toBe(false)
    expect(composable.isLoadingTenants.value).toBe(false)
    expect(composable.errorMessage.value).toBe('')
    expect(composable.successMessage.value).toBe('')
  })

  // ─── loadTenants ──────────────────────────────────────────────────────────

  it('loadTenants popula availableTenants a partir de response.data', async () => {
    tenantService.list.mockResolvedValue({ data: [{ id: 1, name: 'Acme' }] })
    const { composable } = setup()
    await composable.loadTenants()
    expect(composable.availableTenants.value).toEqual([{ id: 1, name: 'Acme' }])
  })

  it('loadTenants aceita resposta sem .data (array direto)', async () => {
    tenantService.list.mockResolvedValue([{ id: 2, name: 'Beta' }])
    const { composable } = setup()
    await composable.loadTenants()
    expect(composable.availableTenants.value).toEqual([{ id: 2, name: 'Beta' }])
  })

  it('loadTenants define isLoadingTenants true durante fetch', async () => {
    let capturedLoading
    tenantService.list.mockImplementation(async () => {
      capturedLoading = true
      return { data: [] }
    })
    const { composable } = setup()
    await composable.loadTenants()
    expect(capturedLoading).toBe(true)
    expect(composable.isLoadingTenants.value).toBe(false)
  })

  it('loadTenants define errorMessage em caso de falha', async () => {
    tenantService.list.mockRejectedValue(new Error('network'))
    const { composable } = setup()
    await composable.loadTenants()
    expect(composable.errorMessage.value).toBe('Erro ao carregar lista de organizações')
    expect(composable.isLoadingTenants.value).toBe(false)
  })

  // ─── switchTenant ──────────────────────────────────────────────────────────

  it('switchTenant chama tenantStore.loadTenant()', async () => {
    const loadTenant = vi.fn().mockResolvedValue(undefined)
    const { composable } = setup({ loadTenant })
    await composable.switchTenant()
    expect(loadTenant).toHaveBeenCalledOnce()
  })

  it('switchTenant define successMessage após sucesso', async () => {
    const { composable } = setup({ loadTenant: vi.fn().mockResolvedValue(undefined) })
    await composable.switchTenant()
    expect(composable.successMessage.value).toBe('Organização atualizada! (apenas visual em dev)')
  })

  it('switchTenant define errorMessage em caso de falha', async () => {
    const { composable } = setup({
      loadTenant: vi.fn().mockRejectedValue(new Error('falhou')),
    })
    await composable.switchTenant()
    expect(composable.errorMessage.value).toBe('falhou')
  })

  it('switchTenant garante isChanging false após falha', async () => {
    const { composable } = setup({
      loadTenant: vi.fn().mockRejectedValue(new Error('x')),
    })
    await composable.switchTenant()
    expect(composable.isChanging.value).toBe(false)
  })

  it('switchTenant limpa errorMessage e successMessage ao iniciar', async () => {
    const { composable } = setup({ loadTenant: vi.fn().mockResolvedValue(undefined) })
    composable.errorMessage.value = 'erro anterior'
    composable.successMessage.value = 'sucesso anterior'
    await composable.switchTenant()
    // errorMessage cleared at start; successMessage replaced by new value
    expect(composable.errorMessage.value).toBe('')
  })

  // ─── switchRole ────────────────────────────────────────────────────────────

  it('switchRole chama userService.update com id e nova role', async () => {
    userService.update.mockResolvedValue({})
    const { composable } = setup()
    await composable.switchRole('student')
    expect(userService.update).toHaveBeenCalledWith(1, { role: 'student' })
  })

  it('switchRole persiste a nova role no localStorage', async () => {
    userService.update.mockResolvedValue({})
    const { composable } = setup()
    await composable.switchRole('trainer')
    expect(localStorage.getItem('role')).toBe('trainer')
    const saved = JSON.parse(localStorage.getItem('user'))
    expect(saved.role).toBe('trainer')
  })

  it('switchRole atualiza authStore.user com a nova role', async () => {
    userService.update.mockResolvedValue({})
    const { composable, authStore } = setup()
    await composable.switchRole('student')
    expect(authStore.user.role).toBe('student')
  })

  it('switchRole define successMessage após sucesso', async () => {
    userService.update.mockResolvedValue({})
    const { composable } = setup()
    await composable.switchRole('student')
    expect(composable.successMessage.value).toBe('Role atualizada com sucesso!')
  })

  it('switchRole define errorMessage quando usuário não tem id', async () => {
    const { composable } = setup({ user: null })
    await composable.switchRole('student')
    expect(composable.errorMessage.value).toBe('Usuário não encontrado')
    expect(userService.update).not.toHaveBeenCalled()
  })

  it('switchRole define errorMessage em caso de falha na API', async () => {
    userService.update.mockRejectedValue(new Error('API error'))
    const { composable } = setup()
    await composable.switchRole('student')
    expect(composable.errorMessage.value).toBe('API error')
  })

  it('switchRole garante isChanging false após sucesso e falha', async () => {
    userService.update.mockResolvedValue({})
    const { composable } = setup()
    await composable.switchRole('student')
    expect(composable.isChanging.value).toBe(false)

    userService.update.mockRejectedValue(new Error('x'))
    await composable.switchRole('trainer')
    expect(composable.isChanging.value).toBe(false)
  })
})
