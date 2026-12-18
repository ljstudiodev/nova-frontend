import { describe, it, expect } from 'vitest'
import {
  ALL_ROLES,
  USER_MANAGEMENT_ROLES,
  getAssignableRoles,
  canManageRole,
  canPickCustomer,
  canPickTenant,
  getTenantRule,
  getCustomerRule,
  getUserScope,
} from '@/config/userRoles'

describe('getAssignableRoles', () => {
  it('Admin e Developer atribuem qualquer role', () => {
    expect(getAssignableRoles('admin')).toEqual(ALL_ROLES)
    expect(getAssignableRoles('Developer')).toEqual(ALL_ROLES)
  })

  it('Director atribui só roles abaixo da dele (sem Admin, Developer nem Director)', () => {
    expect(getAssignableRoles('director')).toEqual(['Manager', 'Trainer', 'Student'])
  })

  it('Manager atribui só Trainer e Student', () => {
    expect(getAssignableRoles('manager')).toEqual(['Trainer', 'Student'])
  })

  it('ignora maiúsculas e minúsculas', () => {
    expect(getAssignableRoles('DIRECTOR')).toEqual(getAssignableRoles('director'))
  })

  it.each([['student'], ['trainer'], ['visitor'], [null], [undefined], ['']])(
    '%s não gerencia usuários',
    (role) => {
      expect(getAssignableRoles(role)).toEqual([])
    },
  )

  it('devolve uma cópia (alterar o resultado não muda a matriz)', () => {
    getAssignableRoles('manager').push('Admin')
    expect(getAssignableRoles('manager')).toEqual(['Trainer', 'Student'])
    getAssignableRoles('admin').pop()
    expect(getAssignableRoles('admin')).toEqual(ALL_ROLES)
  })
})

describe('canManageRole', () => {
  it('Admin gerencia todos', () => {
    for (const role of ALL_ROLES) expect(canManageRole('admin', role)).toBe(true)
  })

  it('Director gerencia Manager, Trainer e Student, mas não Admin, Developer nem outro Director', () => {
    expect(canManageRole('director', 'Manager')).toBe(true)
    expect(canManageRole('director', 'Student')).toBe(true)
    expect(canManageRole('director', 'Admin')).toBe(false)
    expect(canManageRole('director', 'Developer')).toBe(false)
    expect(canManageRole('director', 'Director')).toBe(false)
  })

  it('Manager gerencia Trainer e Student, mas não Manager (par) nem acima', () => {
    expect(canManageRole('manager', 'trainer')).toBe(true)
    expect(canManageRole('manager', 'Student')).toBe(true)
    expect(canManageRole('manager', 'Manager')).toBe(false)
    expect(canManageRole('manager', 'Director')).toBe(false)
    expect(canManageRole('manager', 'Admin')).toBe(false)
  })

  it('role do alvo ausente ou desconhecida não é gerenciável', () => {
    expect(canManageRole('admin', undefined)).toBe(false)
    expect(canManageRole('admin', 'Visitor')).toBe(false)
  })

  it('quem não gerencia usuários não gerencia ninguém', () => {
    expect(canManageRole('student', 'Student')).toBe(false)
    expect(canManageRole(null, 'Student')).toBe(false)
  })
})

describe('canPickCustomer / canPickTenant', () => {
  it('Admin, Developer e Director escolhem o customer (o Director precisa dele para criar Manager)', () => {
    expect(canPickCustomer('admin')).toBe(true)
    expect(canPickCustomer('Developer')).toBe(true)
    expect(canPickCustomer('Director')).toBe(true)
    expect(canPickCustomer('manager')).toBe(false)
    expect(canPickCustomer('trainer')).toBe(false)
    expect(canPickCustomer(null)).toBe(false)
  })

  it('só Admin e Developer escolhem o tenant', () => {
    expect(canPickTenant('admin')).toBe(true)
    expect(canPickTenant('Developer')).toBe(true)
    expect(canPickTenant('director')).toBe(false)
    expect(canPickTenant('manager')).toBe(false)
    expect(canPickTenant(undefined)).toBe(false)
  })
})

describe('getTenantRule / getCustomerRule (hierarquia do backend,)', () => {
  it('Admin não tem tenant nem customer', () => {
    expect(getTenantRule('Admin')).toBe('forbidden')
    expect(getCustomerRule('admin')).toBe('forbidden')
  })

  it('Director tem tenant mas não customer', () => {
    expect(getTenantRule('Director')).toBe('optional')
    expect(getCustomerRule('Director')).toBe('forbidden')
  })

  it('Manager exige customer', () => {
    expect(getTenantRule('Manager')).toBe('optional')
    expect(getCustomerRule('manager')).toBe('required')
  })

  it('Trainer, Student e Developer: customer opcional, tenant livre', () => {
    for (const role of ['Trainer', 'Student', 'Developer']) {
      expect(getTenantRule(role)).toBe('optional')
      expect(getCustomerRule(role)).toBe('optional')
    }
  })

  it('perfil vazio não impõe nada', () => {
    expect(getTenantRule('')).toBe('optional')
    expect(getCustomerRule(null)).toBe('optional')
  })
})

describe('getUserScope', () => {
  it('Director é limitado ao tenant e Manager ao customer', () => {
    expect(getUserScope('director')).toBe('tenant')
    expect(getUserScope('Manager')).toBe('customer')
  })

  it('Admin, Developer e demais não têm escopo', () => {
    expect(getUserScope('admin')).toBeNull()
    expect(getUserScope('developer')).toBeNull()
    expect(getUserScope(undefined)).toBeNull()
  })
})

describe('USER_MANAGEMENT_ROLES', () => {
  it('lista exatamente as roles que abrem a tela de usuários', () => {
    expect([...USER_MANAGEMENT_ROLES].sort()).toEqual(['admin', 'developer', 'director', 'manager'])
  })
})
