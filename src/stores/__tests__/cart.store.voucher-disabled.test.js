import { describe, it, expect, vi, beforeEach } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'
import { useCartStore } from '@/stores/cart.store'

vi.mock('@/services/cart.service', () => ({ default: { validateVoucher: vi.fn() } }))
import cartService from '@/services/cart.service'

// — com VOUCHER_ENABLED = false (padrão) o voucher não é validado nem guardado
beforeEach(() => {
  localStorage.clear()
  vi.clearAllMocks()
  setActivePinia(createPinia())
})

describe('cart.store — voucher desligado', () => {
  it('applyVoucher recusa sem chamar a API', async () => {
    const store = useCartStore()
    const result = await store.applyVoucher('PROMO10')
    expect(result.success).toBe(false)
    expect(result.error).toBeTruthy()
    expect(cartService.validateVoucher).not.toHaveBeenCalled()
    expect(store.appliedVoucher).toBeNull()
    expect(store.voucherLoading).toBe(false)
  })

  it('descarta o voucher que ficou salvo no navegador', () => {
    localStorage.setItem('cart', JSON.stringify({ items: [{ id: 1, course: { id: 1, price: 10 }, quantity: 1 }], voucher: { code: 'VELHO' } }))
    const store = useCartStore()
    expect(store.appliedVoucher).toBeNull()
    expect(store.items).toHaveLength(1)
  })

  it('não grava o voucher no localStorage ao mexer no carrinho', () => {
    const store = useCartStore()
    store.appliedVoucher = { code: 'X' }
    store.addItem({ id: 2, price: 50 })
    expect(JSON.parse(localStorage.getItem('cart')).voucher).toBeNull()
  })

  it('mantém o formato antigo (array simples) funcionando', () => {
    localStorage.setItem('cart', JSON.stringify([{ id: 1, course: { id: 1, price: 10 }, quantity: 2 }]))
    const store = useCartStore()
    expect(store.itemsCount).toBe(2)
    expect(store.appliedVoucher).toBeNull()
  })
})
