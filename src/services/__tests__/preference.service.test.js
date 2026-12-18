import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/lib/axios', () => ({
  default: { get: vi.fn(), post: vi.fn(), delete: vi.fn() },
}))

import api from '@/lib/axios'
import preferenceService from '@/services/preference.service'

beforeEach(() => vi.clearAllMocks())

describe('getTrainingTypes', () => {
  it('chama GET /preferences/training-types e retorna data.data quando presente', async () => {
    api.get.mockResolvedValue({ data: { data: [{ id: 1 }] } })
    const result = await preferenceService.getTrainingTypes()
    expect(api.get).toHaveBeenCalledWith('/preferences/training-types')
    expect(result).toEqual([{ id: 1 }])
  })

  it('retorna data diretamente quando data.data ausente', async () => {
    api.get.mockResolvedValue({ data: [{ id: 2 }] })
    expect(await preferenceService.getTrainingTypes()).toEqual([{ id: 2 }])
  })
})

describe('getEntities', () => {
  it('chama GET /entities/list e normaliza resposta', async () => {
    api.get.mockResolvedValue({ data: { data: [{ id: 1 }] } })
    const result = await preferenceService.getEntities()
    expect(api.get).toHaveBeenCalledWith('/entities/list', { params: { perPage: 'all' } })
    expect(result).toEqual([{ id: 1 }])
  })
})

describe('createBatch', () => {
  it('inclui training_types e entity_ids quando arrays não-vazios', async () => {
    api.post.mockResolvedValue({ data: { data: { ok: true } } })
    await preferenceService.createBatch(1, [2, 3], [4, 5])
    expect(api.post).toHaveBeenCalledWith('/preferences/batch', {
      user_id: 1, training_types: [2, 3], entity_ids: [4, 5],
    })
  })

  it('omite training_types quando array vazio', async () => {
    api.post.mockResolvedValue({ data: {} })
    await preferenceService.createBatch(1, [], [4])
    const payload = api.post.mock.calls[0][1]
    expect(payload).not.toHaveProperty('training_types')
  })

  it('omite entity_ids quando array vazio', async () => {
    api.post.mockResolvedValue({ data: {} })
    await preferenceService.createBatch(1, [2], [])
    const payload = api.post.mock.calls[0][1]
    expect(payload).not.toHaveProperty('entity_ids')
  })

  it('retorna data.data quando presente', async () => {
    api.post.mockResolvedValue({ data: { data: { created: 3 } } })
    const r = await preferenceService.createBatch(1, [1], [])
    expect(r).toEqual({ created: 3 })
  })
})

describe('delete', () => {
  it('chama DELETE /preferences/:id', async () => {
    api.delete.mockResolvedValue({ data: {} })
    await preferenceService.delete(7)
    expect(api.delete).toHaveBeenCalledWith('/preferences/7')
  })
})

describe('listByUser', () => {
  it('chama GET /preferences/list com user_id e perPage 200', async () => {
    api.get.mockResolvedValue({ data: [] })
    await preferenceService.listByUser(3)
    expect(api.get).toHaveBeenCalledWith('/preferences/list', { params: { user_id: 3, perPage: 'all' } })
  })

  it('retorna array de data.data.data quando estrutura aninhada', async () => {
    api.get.mockResolvedValue({ data: { data: { data: [{ id: 1 }] } } })
    const r = await preferenceService.listByUser(1)
    expect(r).toEqual([{ id: 1 }])
  })

  it('retorna array de data.data quando é array direto', async () => {
    api.get.mockResolvedValue({ data: { data: [{ id: 2 }] } })
    const r = await preferenceService.listByUser(1)
    expect(r).toEqual([{ id: 2 }])
  })

  it('retorna [] quando data não é array e não tem .data', async () => {
    api.get.mockResolvedValue({ data: {} })
    const r = await preferenceService.listByUser(1)
    expect(r).toEqual([])
  })
})
