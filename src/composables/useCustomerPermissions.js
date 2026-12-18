import { computed } from 'vue'

const normalize = (role) => String(role ?? '').toLowerCase()

/**
 * useCustomerPermissions — o que cada perfil pode fazer na tela de clientes.
 * Espelha `routes/api.php` (grupo `customers`) e `CustomerPolicy` do backend:
 *
 *   - Admin / Developer: tudo, em todos os clientes, e escolhem o tenant;
 *   - Director: lista, cria, edita e exclui os clientes do próprio tenant (o tenant é o dele);
 *   - Manager: vê e edita só o próprio cliente — sem listagem, sem criar, sem excluir, sem
 *     alterar o `company_doc`.
 *
 * @param {Object} deps
 * @param {Object} deps.authStore  Precisa de `role` (minúsculo ou null) e `user.tenant_id`.
 */
export function useCustomerPermissions({ authStore }) {
  const role = computed(() => normalize(authStore.role))

  const isManager = computed(() => role.value === 'manager')
  const isDirector = computed(() => role.value === 'director')

  const canList = computed(() => !isManager.value)
  const canCreate = computed(() => !isManager.value)
  const canDelete = computed(() => !isManager.value)
  const canEditCompanyDoc = computed(() => !isManager.value)

  /** Só Admin/Developer escolhem o tenant (`tenants/list` é restrito a eles). */
  const canPickTenant = computed(() => ['admin', 'developer'].includes(role.value))

  /** Tenant fixo de quem não escolhe: o do próprio Director (o backend o recusa para os demais). */
  const fixedTenantId = computed(() => (isDirector.value ? authStore.user?.tenant_id ?? null : null))

  return {
    isManager,
    isDirector,
    canList,
    canCreate,
    canDelete,
    canEditCompanyDoc,
    canPickTenant,
    fixedTenantId,
  }
}
