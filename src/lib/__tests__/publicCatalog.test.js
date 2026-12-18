import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import {
  isVisitor,
  toPublicCourseParams,
  normalizePublicCourse,
  normalizePublicCourseResponse,
  PUBLIC_COURSES_MAX_PER_PAGE,
} from '@/lib/publicCatalog'

beforeEach(() => localStorage.clear())
afterEach(() => localStorage.clear())

describe('isVisitor', () => {
  it('sem token é visitante', () => {
    expect(isVisitor()).toBe(true)
  })

  it('com token válido não é visitante', () => {
    localStorage.setItem('auth_token', 'token')
    localStorage.setItem('token_expiry', String(Date.now() + 60_000))
    expect(isVisitor()).toBe(false)
  })

  it('token expirado volta a ser visitante', () => {
    localStorage.setItem('auth_token', 'token')
    localStorage.setItem('token_expiry', String(Date.now() - 1000))
    expect(isVisitor()).toBe(true)
  })
})

describe('toPublicCourseParams', () => {
  it('repassa todos os filtros conhecidos e descarta os demais', () => {
    expect(
      toPublicCourseParams({
        name: 'x', training_id: 1, course_dependency_id: 2, entity_id: 3, price: 10, page: 2,
        orderColumn: 'name', orderDirection: 'DESC', perPage: 8, instructor_id: 5, is_published: true,
      }),
    ).toEqual({
      name: 'x', training_id: 1, course_dependency_id: 2, entity_id: 3, price: 10, page: 2,
      orderColumn: 'name', orderDirection: 'DESC', perPage: 8,
    })
  })

  it('filtros vazios ou nulos não entram nos params', () => {
    expect(toPublicCourseParams({ name: '', training_id: null, price: null, page: 0, orderColumn: '' })).toEqual({})
  })

  it('sem filtros devolve objeto vazio', () => {
    expect(toPublicCourseParams()).toEqual({})
    expect(toPublicCourseParams({ perPage: '', price: '' })).toEqual({})
  })

  it('perPage inválido ou "all" usa o máximo da rota', () => {
    expect(toPublicCourseParams({ perPage: 'all' }).perPage).toBe(PUBLIC_COURSES_MAX_PER_PAGE)
    expect(toPublicCourseParams({ perPage: 'abc' }).perPage).toBe(PUBLIC_COURSES_MAX_PER_PAGE)
  })

  it('perPage é limitado entre 1 e 50 e perPage tem prioridade sobre per_page', () => {
    expect(toPublicCourseParams({ perPage: 200 }).perPage).toBe(50)
    expect(toPublicCourseParams({ perPage: -3 }).perPage).toBe(1)
    expect(toPublicCourseParams({ perPage: 5, per_page: 20 }).perPage).toBe(5)
    expect(toPublicCourseParams({ per_page: 20 }).perPage).toBe(20)
  })

  it('preço zero é um filtro válido', () => {
    expect(toPublicCourseParams({ price: 0 })).toEqual({ price: 0 })
  })
})

describe('normalizePublicCourse', () => {
  it('troca instructor_name e supervisor_name por objetos com o nome', () => {
    expect(normalizePublicCourse({ id: 1, instructor_name: 'Ana', supervisor_name: 'Caio' })).toEqual({
      id: 1,
      instructor: { name: 'Ana' },
      supervisor: { name: 'Caio' },
    })
  })

  it('sem nomes, instrutor e supervisor ficam nulos', () => {
    expect(normalizePublicCourse({ id: 1 })).toEqual({ id: 1, instructor: null, supervisor: null })
  })

  it('valores que não são objeto passam direto', () => {
    expect(normalizePublicCourse(null)).toBeNull()
    expect(normalizePublicCourse('x')).toBe('x')
  })
})

describe('normalizePublicCourseResponse', () => {
  it('normaliza lista e mantém o meta', () => {
    const result = normalizePublicCourseResponse({ data: [{ id: 1, instructor_name: 'Ana' }], meta: { total: 1 } })
    expect(result.meta).toEqual({ total: 1 })
    expect(result.data[0].instructor).toEqual({ name: 'Ana' })
  })

  it('normaliza um curso único', () => {
    expect(normalizePublicCourseResponse({ data: { id: 2, instructor_name: 'Bia' } }).data.instructor).toEqual({ name: 'Bia' })
  })

  it('resposta sem data passa direto', () => {
    expect(normalizePublicCourseResponse(undefined)).toBeUndefined()
    expect(normalizePublicCourseResponse({})).toEqual({})
  })
})
