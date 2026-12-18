import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/lib/axios', () => ({
  default: { get: vi.fn() },
}))

import api from '@/lib/axios'
import cartService from '@/services/cart.service'

beforeEach(() => vi.clearAllMocks())

describe('validateVoucher', () => {
  it('chama GET /users/list com o voucher como param', async () => {
    api.get.mockResolvedValue({ data: { valid: true } })
    const r = await cartService.validateVoucher('PROMO10')
    expect(api.get).toHaveBeenCalledWith('/users/list', { params: { voucher: 'PROMO10' } })
    expect(r).toEqual({ valid: true })
  })
})
