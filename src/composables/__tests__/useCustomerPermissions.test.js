import { describe, it, expect } from 'vitest'
import { reactive } from 'vue'
import { useCustomerPermissions } from '../useCustomerPermissions'

const make = (role, user = { id: 1, tenant_id: 7 }) => useCustomerPermissions({ authStore: reactive({ role, user }) })

// — quem pode o quê na tela de clientes
describe('useCustomerPermissions', () => {
  it.each(['admin', 'developer'])('%s: tudo liberado e escolhe o tenant', (role) => {
    const p = make(role)
    expect(p.canList.value).toBe(true)
    expect(p.canCreate.value).toBe(true)
    expect(p.canDelete.value).toBe(true)
    expect(p.canEditCompanyDoc.value).toBe(true)
    expect(p.canPickTenant.value).toBe(true)
    expect(p.fixedTenantId.value).toBeNull()
  })

  it('director: gerencia os clientes, sem escolher tenant (usa o próprio)', () => {
    const p = make('director')
    expect(p.isDirector.value).toBe(true)
    expect(p.canList.value).toBe(true)
    expect(p.canCreate.value).toBe(true)
    expect(p.canDelete.value).toBe(true)
    expect(p.canEditCompanyDoc.value).toBe(true)
    expect(p.canPickTenant.value).toBe(false)
    expect(p.fixedTenantId.value).toBe(7)
  })

  it('director sem usuário carregado: tenant fixo nulo', () => {
    expect(make('director', null).fixedTenantId.value).toBeNull()
  })

  it('manager: só vê/edita o próprio cliente, sem company_doc nem tenant', () => {
    const p = make('manager')
    expect(p.isManager.value).toBe(true)
    expect(p.canList.value).toBe(false)
    expect(p.canCreate.value).toBe(false)
    expect(p.canDelete.value).toBe(false)
    expect(p.canEditCompanyDoc.value).toBe(false)
    expect(p.canPickTenant.value).toBe(false)
    expect(p.fixedTenantId.value).toBeNull()
  })

  it('aceita o perfil com maiúsculas e sem perfil (null)', () => {
    expect(make('Manager').isManager.value).toBe(true)
    expect(make(null).canPickTenant.value).toBe(false)
  })

  it('acompanha a troca de perfil', () => {
    const store = reactive({ role: 'manager', user: { tenant_id: 3 } })
    const p = useCustomerPermissions({ authStore: store })
    expect(p.canCreate.value).toBe(false)
    store.role = 'admin'
    expect(p.canCreate.value).toBe(true)
  })
})
