import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/lib/axios', () => ({
  default: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() },
}))

import api from '@/lib/axios'
import subscriptionService from '@/services/subscription.service'

beforeEach(() => vi.clearAllMocks())

describe('list', () => {
  it('chama GET /subscriptions/list com params e retorna data', async () => {
    const payload = { data: [{ id: 1 }], meta: { total: 1 } }
    api.get.mockResolvedValue({ data: payload })
    const result = await subscriptionService.list({ subscriber_id: 4, perPage: 50 })
    expect(api.get).toHaveBeenCalledWith('/subscriptions/list', {
      params: { subscriber_id: 4, perPage: 50 },
    })
    expect(result).toEqual(payload)
  })

  it('usa params vazios por padrão', async () => {
    api.get.mockResolvedValue({ data: {} })
    await subscriptionService.list()
    expect(api.get).toHaveBeenCalledWith('/subscriptions/list', { params: {} })
  })

  it('propaga erro de rede', async () => {
    api.get.mockRejectedValue(new Error('Network Error'))
    await expect(subscriptionService.list()).rejects.toThrow('Network Error')
  })
})

describe('create', () => {
  it('chama POST /subscriptions/create e retorna data', async () => {
    api.post.mockResolvedValue({ data: { id: 2 } })
    const body = { subscriber_id: 1, publisher_id: 2, reason: 'x' }
    expect(await subscriptionService.create(body)).toEqual({ id: 2 })
    expect(api.post).toHaveBeenCalledWith('/subscriptions/create', body)
  })
})

describe('delete', () => {
  it('chama DELETE /subscriptions/:id', async () => {
    api.delete.mockResolvedValue({ data: { ok: true } })
    expect(await subscriptionService.delete(9)).toEqual({ ok: true })
    expect(api.delete).toHaveBeenCalledWith('/subscriptions/9')
  })

  it('propaga erro', async () => {
    api.delete.mockRejectedValue(new Error('403'))
    await expect(subscriptionService.delete(9)).rejects.toThrow('403')
  })
})
