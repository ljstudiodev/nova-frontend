import { describe, it, expect, vi, beforeEach } from 'vitest'
import { useCheckout, isFreeCourse } from '../useCheckout'

vi.mock('@/services/checkout.service', () => ({
  default: { processPayment: vi.fn() },
}))
import checkoutService from '@/services/checkout.service'

const paidItem = (id, price = 100, quantity = 1) => ({ id: `i${id}`, quantity, course: { id, name: `Curso ${id}`, price } })
const freeItem = (id) => ({ id: `i${id}`, quantity: 1, course: { id, name: `Curso ${id}`, price: 0 } })

const makeCartStore = (items) => ({
  items,
  total: items.reduce((sum, item) => sum + item.course.price * item.quantity, 0),
  removeItem: vi.fn(),
  clearCart: vi.fn(),
})

const makeUserCoursesStore = () => ({
  enrollMultipleCourses: vi.fn(),
  enrollFreeCourse: vi.fn().mockResolvedValue({}),
})

const savedCard = { lastFourDigits: '1111' }

function makeCheckout({ items = [paidItem(1)], ...overrides } = {}) {
  const cartStore = overrides.cartStore || makeCartStore(items)
  const userCoursesStore = overrides.userCoursesStore || makeUserCoursesStore()
  const authStore = overrides.authStore || { user: { id: 7 } }
  const router = overrides.router || { push: vi.fn() }
  const toast = overrides.toast || { error: vi.fn() }
  const t = overrides.t || ((key) => key)
  return {
    ...useCheckout({ cartStore, userCoursesStore, authStore, router, toast, t }),
    cartStore,
    userCoursesStore,
    router,
    toast,
  }
}

const pushedState = (router) => router.push.mock.calls[0][0].state.orderData

beforeEach(() => {
  vi.clearAllMocks()
  checkoutService.processPayment.mockResolvedValue({
    success: true,
    orderId: 'ORD-99',
    orderDate: '2026-10-09T10:00:00.000Z',
    total: 100,
    paymentMethod: 'saved_card',
  })
})

describe('isFreeCourse', () => {
  it('preço zero é gratuito', () => {
    expect(isFreeCourse({ price: 0 })).toBe(true)
    expect(isFreeCourse({ price: '0.00' })).toBe(true)
  })

  it('preço positivo é pago', () => {
    expect(isFreeCourse({ price: 300 })).toBe(false)
  })

  it('sem preço informado conta como pago (nunca matricula de graça por engano)', () => {
    expect(isFreeCourse({})).toBe(false)
    expect(isFreeCourse({ price: null })).toBe(false)
    expect(isFreeCourse(null)).toBe(false)
  })
})

describe('useCheckout — estado inicial', () => {
  it('começa sem aceitar os termos e sem processar', () => {
    const { agreedToTerms, isProcessing } = makeCheckout()
    expect(agreedToTerms.value).toBe(false)
    expect(isProcessing.value).toBe(false)
  })
})

describe('useCheckout — só itens pagos (simulado)', () => {
  it('chama o pagamento simulado só com os itens pagos e o total deles', async () => {
    const { handleSubmit, cartStore } = makeCheckout({ items: [paidItem(1, 100, 2), paidItem(2, 50)] })
    await handleSubmit(savedCard)
    expect(checkoutService.processPayment).toHaveBeenCalledWith({
      items: cartStore.items,
      total: 250,
      paymentMethod: 'saved_card',
      cardLastDigits: '1111',
    })
  })

  it('não chama a API de matrícula gratuita', async () => {
    const { handleSubmit, userCoursesStore } = makeCheckout()
    await handleSubmit(savedCard)
    expect(userCoursesStore.enrollFreeCourse).not.toHaveBeenCalled()
  })

  it('matricula localmente, limpa o carrinho e vai para a confirmação marcando como simulado', async () => {
    const { handleSubmit, cartStore, userCoursesStore, router } = makeCheckout()
    await handleSubmit(savedCard)
    expect(userCoursesStore.enrollMultipleCourses).toHaveBeenCalledWith([expect.objectContaining({ id: 1 })])
    expect(cartStore.clearCart).toHaveBeenCalled()
    expect(router.push).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'order-confirmation', params: { orderId: 'ORD-99' } }),
    )
    expect(pushedState(router)).toMatchObject({
      orderId: 'ORD-99',
      total: 100,
      simulated: true,
      freeCount: 0,
      paidCount: 1,
    })
  })

  it('pagamento sem sucesso mostra erro e não matricula nem limpa o carrinho', async () => {
    checkoutService.processPayment.mockResolvedValue({ success: false })
    const { handleSubmit, cartStore, userCoursesStore, router, toast } = makeCheckout()
    await handleSubmit(savedCard)
    expect(toast.error).toHaveBeenCalledWith('cart.payment_error')
    expect(userCoursesStore.enrollMultipleCourses).not.toHaveBeenCalled()
    expect(cartStore.clearCart).not.toHaveBeenCalled()
    expect(router.push).not.toHaveBeenCalled()
  })

  it('exceção no pagamento mostra erro e destrava o botão', async () => {
    checkoutService.processPayment.mockRejectedValue(new Error('x'))
    const { handleSubmit, isProcessing, toast, router } = makeCheckout()
    await handleSubmit(savedCard)
    expect(toast.error).toHaveBeenCalledWith('cart.payment_error')
    expect(isProcessing.value).toBe(false)
    expect(router.push).not.toHaveBeenCalled()
  })
})

describe('useCheckout — só itens gratuitos (real)', () => {
  it('matricula cada curso pela API com o id do usuário, sem passar pelo pagamento simulado', async () => {
    const { handleSubmit, userCoursesStore } = makeCheckout({ items: [freeItem(1), freeItem(2)] })
    await handleSubmit(savedCard)
    expect(userCoursesStore.enrollFreeCourse).toHaveBeenCalledTimes(2)
    expect(userCoursesStore.enrollFreeCourse).toHaveBeenCalledWith(expect.objectContaining({ id: 1 }), 7)
    expect(userCoursesStore.enrollFreeCourse).toHaveBeenCalledWith(expect.objectContaining({ id: 2 }), 7)
    expect(checkoutService.processPayment).not.toHaveBeenCalled()
    expect(userCoursesStore.enrollMultipleCourses).not.toHaveBeenCalled()
  })

  it('tira do carrinho o que foi matriculado, limpa o carrinho e abre a confirmação sem aviso de simulação', async () => {
    const { handleSubmit, cartStore, router } = makeCheckout({ items: [freeItem(1)] })
    await handleSubmit(savedCard)
    expect(cartStore.removeItem).toHaveBeenCalledWith('i1')
    expect(cartStore.clearCart).toHaveBeenCalled()

    const call = router.push.mock.calls[0][0]
    expect(call.params.orderId).toMatch(/^FREE-/)
    expect(pushedState(router)).toMatchObject({ total: 0, paymentMethod: 'free', simulated: false, freeCount: 1, paidCount: 0 })
  })

  it('se algum gratuito falhar: avisa, mantém o que falhou no carrinho e não navega', async () => {
    const userCoursesStore = makeUserCoursesStore()
    userCoursesStore.enrollFreeCourse.mockResolvedValueOnce({}).mockRejectedValueOnce(new Error('422'))
    const t = vi.fn((key) => key)
    const { handleSubmit, cartStore, router, toast } = makeCheckout({
      items: [freeItem(1), freeItem(2)],
      userCoursesStore,
      t,
    })
    await handleSubmit(savedCard)

    expect(cartStore.removeItem).toHaveBeenCalledTimes(1)
    expect(cartStore.removeItem).toHaveBeenCalledWith('i1')
    expect(t).toHaveBeenCalledWith('cart.free_enroll_error', { count: 1 }, 1)
    expect(toast.error).toHaveBeenCalledWith('cart.free_enroll_error')
    expect(cartStore.clearCart).not.toHaveBeenCalled()
    expect(router.push).not.toHaveBeenCalled()
  })
})

describe('useCheckout — carrinho misto', () => {
  it('matricula os gratuitos de verdade, simula os pagos e conta os dois na confirmação', async () => {
    const { handleSubmit, userCoursesStore, router } = makeCheckout({ items: [freeItem(1), paidItem(2, 80)] })
    await handleSubmit(savedCard)

    expect(userCoursesStore.enrollFreeCourse).toHaveBeenCalledTimes(1)
    expect(checkoutService.processPayment).toHaveBeenCalledWith(
      expect.objectContaining({ items: [expect.objectContaining({ id: 'i2' })], total: 80 }),
    )
    expect(pushedState(router)).toMatchObject({ simulated: true, freeCount: 1, paidCount: 1 })
  })

  it('se um gratuito falhar, o pagamento simulado dos pagos nem é feito', async () => {
    const userCoursesStore = makeUserCoursesStore()
    userCoursesStore.enrollFreeCourse.mockRejectedValue(new Error('422'))
    const { handleSubmit, router } = makeCheckout({ items: [freeItem(1), paidItem(2)], userCoursesStore })
    await handleSubmit(savedCard)
    expect(checkoutService.processPayment).not.toHaveBeenCalled()
    expect(router.push).not.toHaveBeenCalled()
  })
})

describe('useCheckout — processamento', () => {
  it('isProcessing fica ligado durante a compra e desliga ao fim', async () => {
    let during
    checkoutService.processPayment.mockImplementation(async () => {
      during = checkout.isProcessing.value
      return { success: true, orderId: 'X', total: 100 }
    })
    const checkout = makeCheckout()
    await checkout.handleSubmit(savedCard)
    expect(during).toBe(true)
    expect(checkout.isProcessing.value).toBe(false)
  })

  it('sem usuário carregado ainda tenta a matrícula (a API recusa) e não quebra', async () => {
    const { handleSubmit, userCoursesStore } = makeCheckout({ items: [freeItem(1)], authStore: { user: null } })
    await expect(handleSubmit(savedCard)).resolves.toBeUndefined()
    expect(userCoursesStore.enrollFreeCourse).toHaveBeenCalledWith(expect.anything(), undefined)
  })
})
