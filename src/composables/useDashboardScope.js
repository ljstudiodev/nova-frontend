import { computed } from 'vue'

/**
 * Por escopo do dashboard: quais métricas de "Pessoas" fazem sentido (a API já
 * devolve tudo filtrado por role no backend — DashboardRequest — então o que
 * varia aqui é só o que é significativo mostrar) e qual delas é o número de
 * destaque do topo.
 *
 * - `total_users` não é escopado no backend (User::count()), então só o
 *   escopo `platform` o usa; os demais destacam `total_students`, que é.
 * - `total_managers` (rotulado "Admins/Diretores") e `total_tenants` só
 *   têm sentido olhando a plataforma inteira.
 */
const SCOPES = {
  platform: {
    peopleMetricKeys: ['total_users', 'total_students', 'total_trainers', 'total_managers', 'total_tenants'],
    headlinePeopleKey: 'total_users',
    i18nSuffix: '',
  },
  tenant: {
    peopleMetricKeys: ['total_students', 'total_trainers'],
    headlinePeopleKey: 'total_students',
    i18nSuffix: '_tenant',
  },
  customer: {
    peopleMetricKeys: ['total_students', 'total_trainers'],
    headlinePeopleKey: 'total_students',
    i18nSuffix: '_customer',
  },
  trainer: {
    peopleMetricKeys: ['total_students'],
    headlinePeopleKey: 'total_students',
    i18nSuffix: '_trainer',
  },
}

/**
 * Config de um escopo de dashboard. Escopo desconhecido cai em `platform`.
 *
 * @param {'platform'|'tenant'|'customer'|'trainer'} scope
 */
export const getDashboardScopeConfig = (scope) => SCOPES[scope] ?? SCOPES.platform

/**
 * useDashboardScope — resolve o escopo do dashboard a partir do role do
 * usuário logado. Admin/Developer veem a plataforma toda; Director, o
 * próprio tenant; Manager, o próprio customer; Trainer, os próprios cursos.
 * O escopo real dos dados é aplicado pelo backend; isto só adapta a tela.
 *
 * Prioridade quando o usuário acumula roles: platform > tenant > customer > trainer.
 *
 * @param {Object} deps
 * @param {Object} deps.authStore  Pinia auth store (`hasAnyRole`).
 */
export function useDashboardScope({ authStore }) {
  const scope = computed(() => {
    if (authStore.hasAnyRole(['admin', 'developer'])) return 'platform'
    if (authStore.hasAnyRole(['director'])) return 'tenant'
    if (authStore.hasAnyRole(['manager'])) return 'customer'
    if (authStore.hasAnyRole(['trainer'])) return 'trainer'
    return 'platform'
  })

  const config = computed(() => getDashboardScopeConfig(scope.value))

  return {
    scope,
    titleKey: computed(() => `dashboard.title${config.value.i18nSuffix}`),
    subtitleKey: computed(() => `dashboard.subtitle${config.value.i18nSuffix}`),
  }
}
