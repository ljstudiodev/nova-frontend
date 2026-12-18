import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/lib/axios', () => ({
  default: { get: vi.fn(), post: vi.fn(), put: vi.fn(), patch: vi.fn(), delete: vi.fn() },
}))

import api from '@/lib/axios'
import trailService from '@/services/trail.service'

beforeEach(() => vi.clearAllMocks())

describe('trailService', () => {
  it('list chama GET /trails/list com os params e devolve data', async () => {
    api.get.mockResolvedValue({ data: { data: [{ id: 1 }] } })
    const result = await trailService.list({ is_public: 0, perPage: 'all' })
    expect(api.get).toHaveBeenCalledWith('/trails/list', { params: { is_public: 0, perPage: 'all' } })
    expect(result).toEqual({ data: [{ id: 1 }] })
  })

  it('list sem params envia objeto vazio', async () => {
    api.get.mockResolvedValue({ data: {} })
    await trailService.list()
    expect(api.get).toHaveBeenCalledWith('/trails/list', { params: {} })
  })

  it('show chama GET /trails/{id}', async () => {
    api.get.mockResolvedValue({ data: { data: { id: 4 } } })
    expect(await trailService.show(4)).toEqual({ data: { id: 4 } })
    expect(api.get).toHaveBeenCalledWith('/trails/4')
  })

  it('create chama POST /trails/create com o corpo', async () => {
    api.post.mockResolvedValue({ data: { data: { id: 9 } } })
    const body = { name: 'T', is_public: false }
    expect(await trailService.create(body)).toEqual({ data: { id: 9 } })
    expect(api.post).toHaveBeenCalledWith('/trails/create', body)
  })

  it('update chama PUT /trails/{id} com o corpo', async () => {
    api.patch.mockResolvedValue({ data: { data: { id: 9 } } })
    const body = { name: 'T', is_public: false, courses: [] }
    await trailService.update(9, body)
    expect(api.patch).toHaveBeenCalledWith('/trails/9', body)
  })

  it('delete chama DELETE /trails/{id}', async () => {
    api.delete.mockResolvedValue({ data: '' })
    await trailService.delete(9)
    expect(api.delete).toHaveBeenCalledWith('/trails/9')
  })

  it.each(['list', 'show', 'create', 'update', 'delete'])('%s propaga erro de rede', async (method) => {
    const error = new Error('rede')
    api.get.mockRejectedValue(error)
    api.post.mockRejectedValue(error)
    api.patch.mockRejectedValue(error)
    api.delete.mockRejectedValue(error)
    await expect(trailService[method](1, {})).rejects.toThrow('rede')
  })
})
