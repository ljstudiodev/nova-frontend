import { computed, unref } from 'vue'

// ─── Valores originais do usuário carregado (formato aninhado ou plano da API) ─
export const originalRoleOf = (user) => user?.roles?.[0]?.name || user?.role || ''
export const originalCustomerIdOf = (user) => user?.customer?.id || user?.customer_id || null
export const originalTenantIdOf = (user) => user?.tenant?.id || user?.tenant_id || null
export const sameId = (a, b) => String(a ?? '') === String(b ?? '')

/**
 * Efeitos de uma migração de usuário, mostrados na confirmação. Cada item é uma chave i18n:
 * para acrescentar uma regra nova de migração basta incluir a chave aqui (e o texto nos idiomas).
 */
export const MIGRATION_EFFECT_KEYS = [
  'users_manage.migration_effect_hierarchy',
  'users_manage.migration_effect_subscriptions',
]

const customerLabel = (customer, fallbackId) =>
  customer?.company_alias || customer?.company_name || customer?.name || (fallbackId ? `#${fallbackId}` : '—')
const tenantLabel = (tenant, fallbackId) => tenant?.name || (fallbackId ? `#${fallbackId}` : '—')

/**
 * useUserMigration — detecta quando a edição de um usuário é uma **migração**.
 *
 * No backend, mudar o perfil (role), o customer ou o tenant não é um update simples: as regras de
 * hierarquia são reaplicadas e as assinaturas do usuário são apagadas e recriadas. Trocar nome,
 * telefone etc. continua sendo uma edição comum.
 *
 * @param {Object} deps
 * @param {import('vue').Ref} deps.userRef     Usuário carregado (null ao criar).
 * @param {import('vue').Ref} deps.form        Formulário (`role`, `customer_id`, `tenant_id`).
 * @param {import('vue').Ref<boolean>} deps.isEditing
 * @param {import('vue').Ref<Array>}  [deps.customers]  Lista para exibir o nome do customer novo.
 * @param {import('vue').Ref<Array>}  [deps.tenants]    Lista para exibir o nome do tenant novo.
 */
export function useUserMigration({ userRef, form, isEditing, customers, tenants }) {
  const changes = computed(() => {
    if (!isEditing.value || !userRef.value) return []

    const user = userRef.value
    const list = []

    const fromRole = originalRoleOf(user)
    if (form.value.role !== fromRole) {
      list.push({
        field: 'role',
        labelKey: 'users_manage.migration_field_role',
        from: fromRole || '—',
        to: form.value.role || '—',
      })
    }

    const fromCustomer = originalCustomerIdOf(user)
    if (!sameId(form.value.customer_id, fromCustomer)) {
      const target = (unref(customers) || []).find((c) => sameId(c.id, form.value.customer_id))
      list.push({
        field: 'customer_id',
        labelKey: 'users_manage.migration_field_customer',
        from: customerLabel(user.customer, fromCustomer),
        to: form.value.customer_id ? customerLabel(target, form.value.customer_id) : '—',
      })
    }

    const fromTenant = originalTenantIdOf(user)
    if (!sameId(form.value.tenant_id, fromTenant)) {
      const target = (unref(tenants) || []).find((t) => sameId(t.id, form.value.tenant_id))
      list.push({
        field: 'tenant_id',
        labelKey: 'users_manage.migration_field_tenant',
        from: tenantLabel(user.tenant, fromTenant),
        to: form.value.tenant_id ? tenantLabel(target, form.value.tenant_id) : '—',
      })
    }

    return list
  })

  const isMigration = computed(() => changes.value.length > 0)

  return { changes, isMigration, effectKeys: MIGRATION_EFFECT_KEYS }
}
