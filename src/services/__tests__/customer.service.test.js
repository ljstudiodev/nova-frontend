import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/lib/axios', () => ({
  default: { get: vi.fn(), post: vi.fn(), put: vi.fn(), patch: vi.fn(), delete: vi.fn() },
}))

import api from '@/lib/axios'
import customerService from '@/services/customer.service'

beforeEach(() => vi.clearAllMocks())

describe('list', () => {
  it('chama GET /customers/list com params', async () => {
    api.get.mockResolvedValue({ data: [{ id: 1 }] })
    await customerService.list({ page: 1 })
    expect(api.get).toHaveBeenCalledWith('/customers/list', { params: { page: 1 } })
  })

  it('retorna array de data quando é array direto', async () => {
    api.get.mockResolvedValue({ data: [{ id: 1 }, { id: 2 }] })
    const r = await customerService.list()
    expect(r).toEqual([{ id: 1 }, { id: 2 }])
  })

  it('retorna array de data.data quando estrutura aninhada', async () => {
    api.get.mockResolvedValue({ data: { data: [{ id: 3 }] } })
    const r = await customerService.list()
    expect(r).toEqual([{ id: 3 }])
  })

  it('retorna array de data.data.data quando duplamente aninhado', async () => {
    api.get.mockResolvedValue({ data: { data: { data: [{ id: 4 }] } } })
    const r = await customerService.list()
    expect(r).toEqual([{ id: 4 }])
  })

  it('retorna [] quando data não é array e não tem .data', async () => {
    api.get.mockResolvedValue({ data: {} })
    const r = await customerService.list()
    expect(r).toEqual([])
  })
})

describe('listPaginated', () => {
  it('chama GET /customers/list com params e preserva o envelope de paginação', async () => {
    const payload = { data: [{ id: 1 }], meta: { current_page: 1, total: 1 } }
    api.get.mockResolvedValue({ data: payload })
    const r = await customerService.listPaginated({ page: 1, perPage: 10 })
    expect(api.get).toHaveBeenCalledWith('/customers/list', { params: { page: 1, perPage: 10 } })
    expect(r).toEqual(payload)
  })
})

describe('show', () => {
  it('chama GET /customers/:id', async () => {
    api.get.mockResolvedValue({ data: { data: { id: 7 } } })
    const r = await customerService.show(7)
    expect(api.get).toHaveBeenCalledWith('/customers/7')
    expect(r).toEqual({ data: { id: 7 } })
  })
})

describe('create', () => {
  it('chama POST /customers/create com o payload', async () => {
    api.post.mockResolvedValue({ data: { data: { id: 1, company_name: 'Acme' } } })
    const payload = { company_alias: 'Acme', company_name: 'Acme Ltda', company_doc: '123', country_id: 1, zipcode: '00000-000', address: 'Rua X' }
    const result = await customerService.create(payload)
    expect(api.post).toHaveBeenCalledWith('/customers/create', payload)
    expect(result).toEqual({ data: { id: 1, company_name: 'Acme' } })
  })
})

describe('update', () => {
  it('chama PUT /customers/:id (backend usa Route::put)', async () => {
    api.patch.mockResolvedValue({ data: { data: { id: 3 } } })
    const result = await customerService.update(3, { company_name: 'Beta' })
    expect(api.patch).toHaveBeenCalledWith('/customers/3', { company_name: 'Beta' })
    expect(result).toEqual({ data: { id: 3 } })
  })
})

describe('delete', () => {
  it('chama DELETE /customers/:id', async () => {
    api.delete.mockResolvedValue({ data: { message: 'Delete Success' } })
    await customerService.delete(2)
    expect(api.delete).toHaveBeenCalledWith('/customers/2')
  })
})
