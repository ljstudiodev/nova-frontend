import { describe, it, expect } from 'vitest'
import { ALL_ITEMS, withAllItemsByDefault, normalizePerPage } from '@/lib/pagination'

describe('withAllItemsByDefault', () => {
  it('sem page e sem perPage, pede todos', () => {
    expect(withAllItemsByDefault()).toEqual({ perPage: ALL_ITEMS })
    expect(withAllItemsByDefault({ name: 'x' })).toEqual({ name: 'x', perPage: 'all' })
    expect(withAllItemsByDefault(null)).toEqual({ perPage: 'all' })
  })

  it('respeita page e perPage informados', () => {
    expect(withAllItemsByDefault({ page: 2 })).toEqual({ page: 2 })
    expect(withAllItemsByDefault({ perPage: 20 })).toEqual({ perPage: 20 })
  })

  it('converte per_page em perPage', () => {
    expect(withAllItemsByDefault({ per_page: 5 })).toEqual({ perPage: 5 })
    expect(withAllItemsByDefault({ per_page: 5, perPage: 8 })).toEqual({ perPage: 8 })
  })
})

describe('normalizePerPage', () => {
  it('troca per_page por perPage', () => {
    expect(normalizePerPage({ per_page: 12, name: 'a' })).toEqual({ perPage: 12, name: 'a' })
  })

  it('mantém perPage quando os dois vêm, e não inventa nada', () => {
    expect(normalizePerPage({ per_page: 12, perPage: 3 })).toEqual({ perPage: 3 })
    expect(normalizePerPage({ page: 1 })).toEqual({ page: 1 })
    expect(normalizePerPage()).toEqual({})
  })
})
