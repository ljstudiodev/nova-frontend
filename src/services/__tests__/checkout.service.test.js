import { describe, it, expect, vi } from 'vitest'
import checkoutService from '@/services/checkout.service'

vi.useFakeTimers()

describe('processPayment', () => {
  it('resolve com success true e orderId/orderDate', async () => {
    const promise = checkoutService.processPayment({ paymentMethod: 'credit', total: 100 })
    vi.runAllTimers()
    const result = await promise
    expect(result.success).toBe(true)
    expect(result.orderId).toMatch(/^ORD-/)
    expect(result.paymentMethod).toBe('credit')
    expect(result.total).toBe(100)
  })
})

describe('validateCoupon', () => {
  it('retorna valid true para cupom DESCONTO10', async () => {
    const promise = checkoutService.validateCoupon('DESCONTO10')
    vi.runAllTimers()
    const r = await promise
    expect(r.valid).toBe(true)
    expect(r.discount).toBe(10)
    expect(r.type).toBe('percentage')
  })

  it('aceita cupom em lowercase (case-insensitive)', async () => {
    const promise = checkoutService.validateCoupon('desconto20')
    vi.runAllTimers()
    const r = await promise
    expect(r.valid).toBe(true)
    expect(r.discount).toBe(20)
  })

  it('retorna valid false para cupom inválido', async () => {
    const promise = checkoutService.validateCoupon('INVALIDO')
    vi.runAllTimers()
    const r = await promise
    expect(r.valid).toBe(false)
  })

  it('BEMVINDO tem desconto fixo de 50', async () => {
    const promise = checkoutService.validateCoupon('BEMVINDO')
    vi.runAllTimers()
    const r = await promise
    expect(r.valid).toBe(true)
    expect(r.discount).toBe(50)
    expect(r.type).toBe('fixed')
  })
})

describe('getMockCreditCard', () => {
  it('retorna objeto com number, name, expiry e cvv', () => {
    const card = checkoutService.getMockCreditCard()
    expect(card).toHaveProperty('number')
    expect(card).toHaveProperty('name')
    expect(card).toHaveProperty('expiry')
    expect(card).toHaveProperty('cvv')
  })
})
