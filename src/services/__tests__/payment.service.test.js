import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/lib/axios', () => ({
  default: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() },
}))

import api from '@/lib/axios'
import paymentService from '@/services/payment.service'

beforeEach(() => vi.clearAllMocks())

describe('enrollInFreeCourse', () => {
  it('chama POST /payments/create com payment_method free e retorna data', async () => {
    const payload = { data: { transaction_id: 'free_01', status: 'pending', payment_method: 'free' } }
    api.post.mockResolvedValue({ data: payload })

    const result = await paymentService.enrollInFreeCourse({ userId: 7, courseId: 3 })

    expect(api.post).toHaveBeenCalledWith('/payments/create', {
      user_id: 7,
      course_id: 3,
      payment_method: 'free',
    })
    expect(result).toEqual(payload)
  })

  it('propaga o erro da API (ex.: curso pago retorna 422)', async () => {
    const error = { response: { status: 422, data: { message: 'invalid' } } }
    api.post.mockRejectedValue(error)

    await expect(paymentService.enrollInFreeCourse({ userId: 7, courseId: 3 })).rejects.toBe(error)
  })
})
