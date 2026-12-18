import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/lib/axios', () => ({
  default: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() },
}))

import api from '@/lib/axios'
import groupService from '@/services/group.service'

beforeEach(() => vi.clearAllMocks())

describe('list', () => {
  it('chama GET /groups/list sem params', async () => {
    api.get.mockResolvedValue({ data: [] })
    await groupService.list()
    expect(api.get).toHaveBeenCalledWith('/groups/list', { params: { perPage: 'all' } })
  })
})

describe('listPaginated', () => {
  it('chama GET /groups/list com params', async () => {
    const payload = { data: [{ id: 1, name: 'RH' }], meta: { current_page: 1, total: 1 } }
    api.get.mockResolvedValue({ data: payload })
    const result = await groupService.listPaginated({ page: 1, name: 'RH' })
    expect(api.get).toHaveBeenCalledWith('/groups/list', { params: { page: 1, name: 'RH' } })
    expect(result).toEqual(payload)
  })
})

describe('show', () => {
  it('chama GET /groups/:id', async () => {
    api.get.mockResolvedValue({ data: { data: { id: 5, name: 'RH' } } })
    const result = await groupService.show(5)
    expect(api.get).toHaveBeenCalledWith('/groups/5')
    expect(result).toEqual({ data: { id: 5, name: 'RH' } })
  })
})

describe('create', () => {
  it('chama POST /groups/create com o payload', async () => {
    api.post.mockResolvedValue({ data: { data: { id: 1, name: 'RH' } } })
    const result = await groupService.create({ name: 'RH' })
    expect(api.post).toHaveBeenCalledWith('/groups/create', { name: 'RH' })
    expect(result).toEqual({ data: { id: 1, name: 'RH' } })
  })
})

describe('update', () => {
  it('chama PUT /groups/:id', async () => {
    api.put.mockResolvedValue({ data: { data: { id: 3, name: 'Financeiro' } } })
    const result = await groupService.update(3, { name: 'Financeiro' })
    expect(api.put).toHaveBeenCalledWith('/groups/3', { name: 'Financeiro' })
    expect(result).toEqual({ data: { id: 3, name: 'Financeiro' } })
  })
})

describe('delete', () => {
  it('chama DELETE /groups/:id', async () => {
    api.delete.mockResolvedValue({ data: null })
    await groupService.delete(2)
    expect(api.delete).toHaveBeenCalledWith('/groups/2')
  })
})
