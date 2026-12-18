import { describe, it, expect } from 'vitest'
import { ref } from 'vue'
import {
  useUserMigration,
  MIGRATION_EFFECT_KEYS,
  originalRoleOf,
  originalCustomerIdOf,
  originalTenantIdOf,
  sameId,
} from '@/composables/useUserMigration'

const baseUser = () => ({
  id: 7,
  roles: [{ name: 'Manager' }],
  customer: { id: 4, company_alias: 'Acme' },
  tenant: { id: 2, name: 'Org Dois' },
})

function make({ user = baseUser(), form = {}, isEditing = true, customers = [], tenants = [] } = {}) {
  const userRef = ref(user)
  const formRef = ref({ role: 'Manager', customer_id: 4, tenant_id: 2, ...form })
  const result = useUserMigration({
    userRef,
    form: formRef,
    isEditing: ref(isEditing),
    customers: ref(customers),
    tenants: ref(tenants),
  })
  return { ...result, form: formRef, userRef }
}

describe('useUserMigration — helpers', () => {
  it('lê o perfil nos formatos aninhado e plano', () => {
    expect(originalRoleOf({ roles: [{ name: 'Student' }] })).toBe('Student')
    expect(originalRoleOf({ role: 'Trainer' })).toBe('Trainer')
    expect(originalRoleOf(null)).toBe('')
  })

  it('lê customer e tenant nos formatos aninhado e plano', () => {
    expect(originalCustomerIdOf({ customer: { id: 3 } })).toBe(3)
    expect(originalCustomerIdOf({ customer_id: 5 })).toBe(5)
    expect(originalCustomerIdOf({})).toBeNull()
    expect(originalTenantIdOf({ tenant: { id: 9 } })).toBe(9)
    expect(originalTenantIdOf({ tenant_id: 8 })).toBe(8)
    expect(originalTenantIdOf(undefined)).toBeNull()
  })

  it('sameId ignora tipo e trata vazio como igual', () => {
    expect(sameId(4, '4')).toBe(true)
    expect(sameId(null, undefined)).toBe(true)
    expect(sameId(null, '')).toBe(true)
    expect(sameId(4, 5)).toBe(false)
    expect(sameId(null, 5)).toBe(false)
  })
})

describe('useUserMigration — detecção', () => {
  it('sem mudança em perfil, customer e tenant não é migração', () => {
    const { isMigration, changes } = make()
    expect(isMigration.value).toBe(false)
    expect(changes.value).toEqual([])
  })

  it('criar um usuário nunca é migração', () => {
    const { isMigration } = make({ isEditing: false, form: { role: 'Admin' } })
    expect(isMigration.value).toBe(false)
  })

  it('sem usuário carregado não há migração', () => {
    const { isMigration } = make({ user: null })
    expect(isMigration.value).toBe(false)
  })

  it('trocar o perfil é migração e mostra de → para', () => {
    const { isMigration, changes } = make({ form: { role: 'Trainer' } })
    expect(isMigration.value).toBe(true)
    expect(changes.value).toEqual([
      { field: 'role', labelKey: 'users_manage.migration_field_role', from: 'Manager', to: 'Trainer' },
    ])
  })

  it('trocar o customer usa o nome do customer escolhido na lista', () => {
    const { changes } = make({
      form: { customer_id: 9 },
      customers: [{ id: 9, company_alias: 'Beta' }],
    })
    expect(changes.value).toEqual([
      { field: 'customer_id', labelKey: 'users_manage.migration_field_customer', from: 'Acme', to: 'Beta' },
    ])
  })

  it('customer fora da lista cai no #id; limpar o customer mostra "—"', () => {
    expect(make({ form: { customer_id: 9 } }).changes.value[0].to).toBe('#9')
    expect(make({ form: { customer_id: null } }).changes.value[0].to).toBe('—')
  })

  it('usa razão social ou nome quando o customer não tem apelido', () => {
    const user = { ...baseUser(), customer: { id: 4, company_name: 'Acme Ltda' } }
    const { changes } = make({ user, form: { customer_id: 9 }, customers: [{ id: 9, name: 'Nome' }] })
    expect(changes.value[0].from).toBe('Acme Ltda')
    expect(changes.value[0].to).toBe('Nome')
  })

  it('trocar o tenant é migração (preparado para quando o backend liberar)', () => {
    const { isMigration, changes } = make({
      form: { tenant_id: 3 },
      tenants: [{ id: 3, name: 'Org Três' }],
    })
    expect(isMigration.value).toBe(true)
    expect(changes.value[0]).toEqual({
      field: 'tenant_id',
      labelKey: 'users_manage.migration_field_tenant',
      from: 'Org Dois',
      to: 'Org Três',
    })
  })

  it('várias mudanças aparecem juntas, na ordem perfil, customer, tenant', () => {
    const { changes } = make({ form: { role: 'Student', customer_id: null, tenant_id: 3 } })
    expect(changes.value.map((c) => c.field)).toEqual(['role', 'customer_id', 'tenant_id'])
  })

  it('reage à edição do formulário', () => {
    const { isMigration, form } = make()
    expect(isMigration.value).toBe(false)
    form.value.role = 'Director'
    expect(isMigration.value).toBe(true)
    form.value.role = 'Manager'
    expect(isMigration.value).toBe(false)
  })

  it('expõe a lista de efeitos configurável', () => {
    const { effectKeys } = make()
    expect(effectKeys).toBe(MIGRATION_EFFECT_KEYS)
    expect(effectKeys.length).toBeGreaterThanOrEqual(2)
  })
})
