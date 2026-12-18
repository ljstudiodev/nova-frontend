import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/lib/axios', () => ({
  default: { get: vi.fn(), post: vi.fn(), put: vi.fn(), patch: vi.fn(), delete: vi.fn() },
}))

import api from '@/lib/axios'
import newsletterService from '@/services/newsletter.service'

beforeEach(() => vi.clearAllMocks())

describe('list', () => {
  it('sem filtros chama GET /newsletters/list pedindo todos os itens', async () => {
    api.get.mockResolvedValue({ data: [] })
    await newsletterService.list()
    expect(api.get).toHaveBeenCalledWith('/newsletters/list', { params: { perPage: 'all' } })
  })

  it('inclui apenas filtros fornecidos', async () => {
    api.get.mockResolvedValue({ data: [] })
    await newsletterService.list({ title: 'Vue', perPage: 5 })
    expect(api.get).toHaveBeenCalledWith('/newsletters/list', {
      params: { title: 'Vue', perPage: 5 },
    })
  })

  it('inclui orderColumn e orderDirection quando fornecidos', async () => {
    api.get.mockResolvedValue({ data: [] })
    await newsletterService.list({ orderColumn: 'title', orderDirection: 'ASC' })
    expect(api.get).toHaveBeenCalledWith('/newsletters/list', {
      params: { orderColumn: 'title', orderDirection: 'ASC', perPage: 'all' },
    })
  })
})

describe('show', () => {
  it('chama GET /newsletters/:id', async () => {
    api.get.mockResolvedValue({ data: { id: 1 } })
    const r = await newsletterService.show(1)
    expect(api.get).toHaveBeenCalledWith('/newsletters/1')
    expect(r).toEqual({ id: 1 })
  })
})

describe('create', () => {
  it('chama POST /newsletters/create com payload e retorna data', async () => {
    const payload = { user_id: 1, title: 'Título', content: 'Conteúdo' }
    api.post.mockResolvedValue({ data: { id: 2, ...payload } })
    const r = await newsletterService.create(payload)
    expect(api.post).toHaveBeenCalledWith('/newsletters/create', payload)
    expect(r).toEqual({ id: 2, ...payload })
  })
})

describe('update', () => {
  it('chama PUT /newsletters/:id com payload e retorna data', async () => {
    const payload = { title: 'Novo Título' }
    api.patch.mockResolvedValue({ data: { id: 3, ...payload } })
    const r = await newsletterService.update(3, payload)
    expect(api.patch).toHaveBeenCalledWith('/newsletters/3', payload)
    expect(r).toEqual({ id: 3, ...payload })
  })
})

describe('delete', () => {
  it('chama DELETE /newsletters/:id e retorna data', async () => {
    api.delete.mockResolvedValue({ data: { success: true } })
    const r = await newsletterService.delete(5)
    expect(api.delete).toHaveBeenCalledWith('/newsletters/5')
    expect(r).toEqual({ success: true })
  })
})
