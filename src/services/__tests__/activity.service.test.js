import { describe, it, expect, vi, beforeEach } from 'vitest'
import activityService from '@/services/activity.service'
import api from '@/lib/axios'

vi.mock('@/lib/axios')

beforeEach(() => vi.clearAllMocks())

describe('activityService.list', () => {
  it('chama GET /activities/list sem params por padrão e retorna response.data', async () => {
    const payload = { data: [{ id: 1 }], meta: { total: 1 } }
    api.get.mockResolvedValue({ data: payload })

    const result = await activityService.list()

    expect(api.get).toHaveBeenCalledWith('/activities/list', { params: {} })
    expect(result).toEqual(payload)
  })

  it('repassa os filtros e a paginação como params', async () => {
    api.get.mockResolvedValue({ data: { data: [] } })

    await activityService.list({ activity_type: 'UPDATE', ip_address: '10.0.0.1', page: 2, perPage: 20 })

    expect(api.get).toHaveBeenCalledWith('/activities/list', {
      params: { activity_type: 'UPDATE', ip_address: '10.0.0.1', page: 2, perPage: 20 },
    })
  })

  it('propaga o erro de rede', async () => {
    api.get.mockRejectedValue(new Error('rede'))
    await expect(activityService.list()).rejects.toThrow('rede')
  })
})
