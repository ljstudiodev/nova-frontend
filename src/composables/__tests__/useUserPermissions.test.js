import { describe, it, expect } from 'vitest'
import { reactive } from 'vue'
import { useUserPermissions } from '@/composables/useUserPermissions'

const make = (role, userId = 1) =>
  useUserPermissions({ authStore: reactive({ role, user: { id: userId } }) })

describe('useUserPermissions — roles atribuíveis', () => {
  it('Manager atribui Trainer e Student', () => {
    expect(make('manager').assignableRoles.value).toEqual(['Trainer', 'Student'])
  })

  it('Director atribui Manager, Trainer e Student', () => {
    expect(make('director').assignableRoles.value).toEqual(['Manager', 'Trainer', 'Student'])
  })

  it('Admin atribui todas', () => {
    expect(make('admin').assignableRoles.value).toHaveLength(6)
  })

  it('reage à troca de role no store', () => {
    const authStore = reactive({ role: 'manager', user: { id: 1 } })
    const { assignableRoles } = useUserPermissions({ authStore })
    expect(assignableRoles.value).toHaveLength(2)
    authStore.role = 'admin'
    expect(assignableRoles.value).toHaveLength(6)
  })
})

describe('useUserPermissions — customer e escopo', () => {
  it('Admin/Developer/Director escolhem o customer; só Admin/Developer escolhem o tenant', () => {
    expect(make('admin').showCustomerField.value).toBe(true)
    expect(make('director').showCustomerField.value).toBe(true)
    expect(make('manager').showCustomerField.value).toBe(false)
    expect(make('admin').showTenantField.value).toBe(true)
    expect(make('developer').showTenantField.value).toBe(true)
    expect(make('director').showTenantField.value).toBe(false)
    expect(make('manager').showTenantField.value).toBe(false)
  })

  it('expõe o escopo de cada role', () => {
    expect(make('director').userScope.value).toBe('tenant')
    expect(make('manager').userScope.value).toBe('customer')
    expect(make('admin').userScope.value).toBeNull()
  })
})

describe('useUserPermissions — canManage', () => {
  it('Manager gerencia Student e Trainer, mas não Director nem Admin', () => {
    const { canManage } = make('manager')
    expect(canManage({ id: 2, roles: [{ name: 'Student' }] })).toBe(true)
    expect(canManage({ id: 3, roles: [{ name: 'Trainer' }] })).toBe(true)
    expect(canManage({ id: 4, roles: [{ name: 'Director' }] })).toBe(false)
    expect(canManage({ id: 5, roles: [{ name: 'Admin' }] })).toBe(false)
  })

  it('lê a role também do campo plano `role`', () => {
    expect(make('director').canManage({ id: 2, role: 'Manager' })).toBe(true)
  })

  it('Admin gerencia qualquer outro usuário', () => {
    const { canManage } = make('admin')
    expect(canManage({ id: 2, roles: [{ name: 'Developer' }] })).toBe(true)
  })

  it('ninguém gerencia a si mesmo por aqui', () => {
    expect(make('admin', 7).canManage({ id: 7, roles: [{ name: 'Admin' }] })).toBe(false)
  })

  it('sem usuário logado identificado, ainda avalia pela role', () => {
    const { canManage } = useUserPermissions({ authStore: reactive({ role: 'admin', user: null }) })
    expect(canManage({ id: 2, roles: [{ name: 'Student' }] })).toBe(true)
  })

  it('usuário nulo ou sem role não é gerenciável', () => {
    const { canManage } = make('admin')
    expect(canManage(null)).toBe(false)
    expect(canManage({ id: 9 })).toBe(false)
  })

  it('quem não gerencia usuários não gerencia ninguém', () => {
    expect(make('student').canManage({ id: 2, roles: [{ name: 'Student' }] })).toBe(false)
  })
})
