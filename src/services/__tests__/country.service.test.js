import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/lib/axios', () => ({
  default: { get: vi.fn() },
}))

import api from '@/lib/axios'
import countryService from '@/services/country.service'

beforeEach(() => vi.clearAllMocks())

describe('list', () => {
  it('chama GET /countries pedindo a lista inteira, ordenada por nome', async () => {
    api.get.mockResolvedValue({ data: { data: [{ id: 1, name: 'Brasil' }] } })
    const result = await countryService.list()
    expect(api.get).toHaveBeenCalledWith('/countries', {
      params: { perPage: 'all', orderColumn: 'name', orderDirection: 'ASC' },
    })
    expect(result).toEqual({ data: [{ id: 1, name: 'Brasil' }] })
  })

  it('permite sobrescrever os parâmetros (ex.: busca por nome)', async () => {
    api.get.mockResolvedValue({ data: { data: [] } })
    await countryService.list({ name: 'Bra' })
    expect(api.get.mock.calls[0][1].params).toMatchObject({ perPage: 'all', name: 'Bra' })
  })

  it('propaga o erro de rede', async () => {
    api.get.mockRejectedValue(new Error('Network'))
    await expect(countryService.list()).rejects.toThrow('Network')
  })
})
