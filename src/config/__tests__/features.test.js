import { describe, it, expect } from 'vitest'
import { COURSES_MENU_HIDDEN_ROLES, isCoursesMenuVisible } from '@/config/features'

describe('isCoursesMenuVisible', () => {
  it('a aba "Cursos" fica escondida só para o Trainer', () => {
    expect(COURSES_MENU_HIDDEN_ROLES).toEqual(['trainer'])
    expect(isCoursesMenuVisible('trainer')).toBe(false)
  })

  it.each(['student', 'director', 'manager', 'admin', 'developer'])('%s vê a aba', (role) => {
    expect(isCoursesMenuVisible(role)).toBe(true)
  })

  it('ignora maiúsculas e minúsculas na role', () => {
    expect(isCoursesMenuVisible('Trainer')).toBe(false)
    expect(isCoursesMenuVisible('TRAINER')).toBe(false)
  })

  it('sem role (visitante ou carregando) a aba aparece', () => {
    expect(isCoursesMenuVisible(null)).toBe(true)
    expect(isCoursesMenuVisible(undefined)).toBe(true)
  })
})

describe('VOUCHER_ENABLED', () => {
  it('fica desligado até o backend entregar o desconto', async () => {
    const { VOUCHER_ENABLED } = await import('@/config/features')
    expect(VOUCHER_ENABLED).toBe(false)
  })
})
