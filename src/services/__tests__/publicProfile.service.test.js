import { describe, it, expect, vi, beforeEach } from 'vitest'
import publicProfileService from '@/services/publicProfile.service'
import api from '@/lib/axios'

vi.mock('@/lib/axios', () => ({ default: { get: vi.fn() } }))

beforeEach(() => vi.clearAllMocks())

describe('publicProfileService.get', () => {
  it('chama GET /users/profile/:id e devolve response.data', async () => {
    api.get.mockResolvedValue({ data: { data: { id: 7, name: 'Ana', courses: [], newsletters: [] } } })

    const result = await publicProfileService.get(7)

    expect(api.get).toHaveBeenCalledWith('/users/profile/7')
    expect(result).toEqual({ data: { id: 7, name: 'Ana', courses: [], newsletters: [] } })
  })

  it('propaga o erro (ex.: 404)', async () => {
    api.get.mockRejectedValue({ response: { status: 404 } })

    await expect(publicProfileService.get(99)).rejects.toEqual({ response: { status: 404 } })
  })
})
