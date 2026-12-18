import { describe, it, expect } from 'vitest'
import { useDashboardScope, getDashboardScopeConfig } from '../useDashboardScope'

// hasAnyRole imita o da auth store: compara sem case com os roles do usuário.
const makeAuthStore = (...roles) => ({
  hasAnyRole: (required) =>
    required.some((r) => roles.map((x) => x.toLowerCase()).includes(r.toLowerCase())),
})

const scopeOf = (...roles) => useDashboardScope({ authStore: makeAuthStore(...roles) })

describe('getDashboardScopeConfig', () => {
  it('platform tem todas as métricas de pessoas e destaca total_users', () => {
    const config = getDashboardScopeConfig('platform')
    expect(config.peopleMetricKeys).toEqual([
      'total_users',
      'total_students',
      'total_trainers',
      'total_managers',
      'total_tenants',
    ])
    expect(config.headlinePeopleKey).toBe('total_users')
  })

  it('tenant e customer mostram alunos e instrutores, destacando total_students', () => {
    for (const scope of ['tenant', 'customer']) {
      const config = getDashboardScopeConfig(scope)
      expect(config.peopleMetricKeys).toEqual(['total_students', 'total_trainers'])
      expect(config.headlinePeopleKey).toBe('total_students')
    }
  })

  it('trainer só mostra total_students', () => {
    const config = getDashboardScopeConfig('trainer')
    expect(config.peopleMetricKeys).toEqual(['total_students'])
    expect(config.headlinePeopleKey).toBe('total_students')
  })

  it('escopo desconhecido cai em platform', () => {
    expect(getDashboardScopeConfig('qualquer')).toBe(getDashboardScopeConfig('platform'))
  })
})

describe('useDashboardScope — escopo por role', () => {
  it.each([
    ['Admin', 'platform'],
    ['Developer', 'platform'],
    ['Director', 'tenant'],
    ['Manager', 'customer'],
    ['Trainer', 'trainer'],
  ])('%s usa o escopo %s', (role, expected) => {
    expect(scopeOf(role).scope.value).toBe(expected)
  })

  it('sem nenhum role conhecido, cai em platform (o backend é quem restringe os dados)', () => {
    expect(scopeOf('Student').scope.value).toBe('platform')
  })

  it('com roles acumulados vale a prioridade platform > tenant > customer > trainer', () => {
    expect(scopeOf('Trainer', 'Manager').scope.value).toBe('customer')
    expect(scopeOf('Manager', 'Director').scope.value).toBe('tenant')
    expect(scopeOf('Director', 'Admin').scope.value).toBe('platform')
  })
})

describe('useDashboardScope — títulos', () => {
  it('platform usa as chaves padrão', () => {
    const { titleKey, subtitleKey } = scopeOf('Admin')
    expect(titleKey.value).toBe('dashboard.title')
    expect(subtitleKey.value).toBe('dashboard.subtitle')
  })

  it.each([
    ['Director', '_tenant'],
    ['Manager', '_customer'],
    ['Trainer', '_trainer'],
  ])('%s usa as chaves com sufixo %s', (role, suffix) => {
    const { titleKey, subtitleKey } = scopeOf(role)
    expect(titleKey.value).toBe(`dashboard.title${suffix}`)
    expect(subtitleKey.value).toBe(`dashboard.subtitle${suffix}`)
  })
})
