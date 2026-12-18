import { describe, it, expect } from 'vitest'
import { useTrailPermissions } from '@/composables/useTrailPermissions'

function make({ role = 'student', id = 5, isAuthenticated = true } = {}) {
  const authStore = {
    user: id == null ? null : { id },
    isAuthenticated,
    hasAnyRole: (roles) => roles.includes(role),
  }
  return useTrailPermissions({ authStore })
}

describe('canCreate', () => {
  it.each(['student', 'trainer', 'director', 'manager', 'admin', 'developer'])(
    '%s logado pode criar trilhas',
    (role) => {
      expect(make({ role }).canCreate.value).toBe(true)
    },
  )

  it('sem login não pode criar', () => {
    expect(make({ isAuthenticated: false }).canCreate.value).toBe(false)
  })
})

describe('canManageTrail', () => {
  it('student pode gerenciar a própria trilha (criador como objeto)', () => {
    expect(make().canManageTrail({ id: 1, created_by: { id: 5 } })).toBe(true)
  })

  it('student pode gerenciar a própria trilha (criador como id)', () => {
    expect(make().canManageTrail({ id: 1, created_by: 5 })).toBe(true)
  })

  it('student não gerencia trilha de outra pessoa', () => {
    expect(make().canManageTrail({ id: 1, created_by: { id: 9 } })).toBe(false)
  })

  it('student não gerencia trilha criada por admin (visível a todos, mas só leitura)', () => {
    expect(make().canManageTrail({ id: 1, created_by: { id: 1, name: 'Admin' } })).toBe(false)
  })

  it.each(['admin', 'developer'])('%s gerencia qualquer trilha', (role) => {
    expect(make({ role }).canManageTrail({ id: 1, created_by: { id: 99 } })).toBe(true)
  })

  it('trilha sem criador não é gerenciável por quem não é admin', () => {
    const { canManageTrail } = make()
    expect(canManageTrail({ id: 1 })).toBe(false)
    expect(canManageTrail({ id: 1, created_by: null })).toBe(false)
    expect(canManageTrail(null)).toBe(false)
  })

  it('sem usuário carregado não gerencia nada', () => {
    expect(make({ id: null }).canManageTrail({ id: 1, created_by: { id: 5 } })).toBe(false)
  })
})
