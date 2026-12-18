/**
 * Which user roles each role may create, edit, delete and assign.
 *
 * Admin and Developer manage everyone. Director and Manager manage only roles
 * BELOW their own, inside their own scope (tenant for Director, customer for
 * Manager — the backend scopes the list and fills tenant/customer on create).
 *
 * NOTE: this is a front-end guard (it keeps the screens honest and avoids
 * offering what must not be done). The backend does not enforce it yet: see
 *. The exact matrix is to be confirmed with the team; changing it
 * here is enough, since the screens read from this file only.
 */
export const ALL_ROLES = ['Admin', 'Developer', 'Director', 'Manager', 'Trainer', 'Student']

const MANAGEABLE_ROLES = {
  admin: ALL_ROLES,
  developer: ALL_ROLES,
  director: ['Manager', 'Trainer', 'Student'],
  manager: ['Trainer', 'Student'],
}

/** Roles that may manage users at all (open the users screen). */
export const USER_MANAGEMENT_ROLES = Object.keys(MANAGEABLE_ROLES)

const normalize = (role) => String(role ?? '').toLowerCase()

/** Roles a user with `role` may assign to others (empty when they cannot manage users). */
export const getAssignableRoles = (role) => [...(MANAGEABLE_ROLES[normalize(role)] ?? [])]

/** Whether a user with `viewerRole` may edit/delete a user whose role is `targetRole`. */
export const canManageRole = (viewerRole, targetRole) => {
  const target = normalize(targetRole)
  return getAssignableRoles(viewerRole).some((assignable) => normalize(assignable) === target)
}

/** Only Admin/Developer pick the tenant; for Director and Manager the backend uses their own. */
export const canPickTenant = (role) => ['admin', 'developer'].includes(normalize(role))

/**
 * Who picks the customer when creating/editing a user: Admin/Developer, and the Director (needed to
 * create a Manager, who must belong to a customer of the Director's tenant). For the Manager the
 * backend always uses the Manager's own customer.
 */
export const canPickCustomer = (role) => ['admin', 'developer', 'director'].includes(normalize(role))

/**
 * Hierarquia de organização do usuário, espelho de `TenantHierarchyRule`/`CustomerHierarchyRule`
 * do backend, pelo perfil do usuário criado/editado:
 *   - Admin: nunca tem tenant nem customer;
 *   - Director: tenant, nunca customer;
 *   - Manager: tenant e customer (obrigatório; do mesmo tenant);
 *   - Trainer/Student: tenant (o backend usa o padrão se omitido) e customer opcional;
 *   - Developer: sem regra.
 * 'forbidden' = o perfil não admite o campo; 'required' = obrigatório; 'optional' = livre.
 */
export const getTenantRule = (targetRole) => (normalize(targetRole) === 'admin' ? 'forbidden' : 'optional')

export const getCustomerRule = (targetRole) => {
  const r = normalize(targetRole)
  if (r === 'admin' || r === 'director') return 'forbidden'
  if (r === 'manager') return 'required'
  return 'optional'
}

/** What bounds the users a Director/Manager sees: 'tenant', 'customer', or null (everyone). */
export const getUserScope = (role) => {
  const r = normalize(role)
  if (r === 'director') return 'tenant'
  if (r === 'manager') return 'customer'
  return null
}
