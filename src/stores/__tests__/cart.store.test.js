import { setActivePinia, createPinia } from 'pinia'
import { useCartStore } from '@/stores/cart.store'

vi.mock('@/services/cart.service', () => ({
  default: {
    validateVoucher: vi.fn(),
  },
}))

// o voucher está desligado por padrão; estes testes cobrem o fluxo ligado.
vi.mock('@/config/features', async (importOriginal) => ({ ...(await importOriginal()), VOUCHER_ENABLED: true }))

import cartService from '@/services/cart.service'

const makeCourse = (overrides = {}) => ({
  id: 1,
  title: 'Curso A',
  price: 100,
  ...overrides,
})

beforeEach(() => {
  localStorage.clear()
  vi.clearAllMocks()
  setActivePinia(createPinia())
})

describe('cart.store — estado inicial', () => {
  it('começa vazio', () => {
    const store = useCartStore()
    expect(store.items).toEqual([])
    expect(store.isEmpty).toBe(true)
    expect(store.itemsCount).toBe(0)
    expect(store.subtotal).toBe(0)
    expect(store.appliedVoucher).toBeNull()
  })
})

describe('cart.store — addItem', () => {
  it('adiciona um novo curso ao carrinho', () => {
    const store = useCartStore()
    store.addItem(makeCourse({ id: 1 }))

    expect(store.items).toHaveLength(1)
    expect(store.items[0].quantity).toBe(1)
    expect(store.isEmpty).toBe(false)
  })

  it('incrementa a quantidade ao adicionar curso já existente', () => {
    const store = useCartStore()
    store.addItem(makeCourse({ id: 1 }))
    store.addItem(makeCourse({ id: 1 }))

    expect(store.items).toHaveLength(1)
    expect(store.items[0].quantity).toBe(2)
  })

  it('adiciona cursos diferentes como itens separados', () => {
    const store = useCartStore()
    store.addItem(makeCourse({ id: 1 }))
    store.addItem(makeCourse({ id: 2 }))

    expect(store.items).toHaveLength(2)
  })

  it('persiste no localStorage', () => {
    const store = useCartStore()
    store.addItem(makeCourse({ id: 1 }))
    const saved = JSON.parse(localStorage.getItem('cart'))
    expect(saved.items).toHaveLength(1)
  })
})

describe('cart.store — removeItem', () => {
  it('remove o item pelo id do item (não do curso)', () => {
    const store = useCartStore()
    store.addItem(makeCourse({ id: 1 }))
    const itemId = store.items[0].id
    store.removeItem(itemId)
    expect(store.items).toHaveLength(0)
  })
})

describe('cart.store — updateQuantity', () => {
  it('atualiza a quantidade de um item', () => {
    const store = useCartStore()
    store.addItem(makeCourse({ id: 1 }))
    const itemId = store.items[0].id
    store.updateQuantity(itemId, 5)
    expect(store.items[0].quantity).toBe(5)
  })

  it('remove o item quando quantidade é 0', () => {
    const store = useCartStore()
    store.addItem(makeCourse({ id: 1 }))
    const itemId = store.items[0].id
    store.updateQuantity(itemId, 0)
    expect(store.items).toHaveLength(0)
  })

  it('remove o item quando quantidade é negativa', () => {
    const store = useCartStore()
    store.addItem(makeCourse({ id: 1 }))
    const itemId = store.items[0].id
    store.updateQuantity(itemId, -1)
    expect(store.items).toHaveLength(0)
  })
})

describe('cart.store — clearCart', () => {
  it('esvazia o carrinho e remove o voucher', () => {
    const store = useCartStore()
    store.addItem(makeCourse({ id: 1 }))
    store.appliedVoucher = { code: 'PROMO10' }
    store.clearCart()
    expect(store.items).toHaveLength(0)
    expect(store.appliedVoucher).toBeNull()
  })
})

describe('cart.store — computed', () => {
  it('itemsCount soma as quantidades de todos os itens', () => {
    const store = useCartStore()
    store.addItem(makeCourse({ id: 1, price: 50 }))
    store.addItem(makeCourse({ id: 1, price: 50 })) // quantity → 2
    store.addItem(makeCourse({ id: 2, price: 100 }))
    expect(store.itemsCount).toBe(3)
  })

  it('subtotal multiplica preço pela quantidade', () => {
    const store = useCartStore()
    store.addItem(makeCourse({ id: 1, price: 50 }))
    store.addItem(makeCourse({ id: 1, price: 50 })) // qty 2 → 100
    store.addItem(makeCourse({ id: 2, price: 30 })) // qty 1 → 30
    expect(store.subtotal).toBe(130)
  })

  it('total é igual ao subtotal', () => {
    const store = useCartStore()
    store.addItem(makeCourse({ id: 1, price: 200 }))
    expect(store.total).toBe(store.subtotal)
  })
})

describe('cart.store — applyVoucher', () => {
  it('rejeita código vazio', async () => {
    const store = useCartStore()
    const result = await store.applyVoucher('')
    expect(result.success).toBe(false)
    expect(result.error).toBeTruthy()
  })

  it('rejeita quando já existe voucher aplicado', async () => {
    const store = useCartStore()
    store.appliedVoucher = { code: 'JA_TEM' }
    const result = await store.applyVoucher('OUTRO')
    expect(result.success).toBe(false)
  })

  it('aplica voucher válido retornado pela API', async () => {
    const store = useCartStore()
    cartService.validateVoucher.mockResolvedValue({ data: [{ id: 1, name: 'Usuário' }] })

    const result = await store.applyVoucher('promo10')

    expect(result.success).toBe(true)
    expect(store.appliedVoucher).toEqual({ code: 'PROMO10' }) // uppercase
  })

  it('rejeita voucher não encontrado na API', async () => {
    const store = useCartStore()
    cartService.validateVoucher.mockResolvedValue({ data: [] })

    const result = await store.applyVoucher('INVALIDO')

    expect(result.success).toBe(false)
    expect(store.appliedVoucher).toBeNull()
  })

  it('retorna erro quando a API falha', async () => {
    const store = useCartStore()
    cartService.validateVoucher.mockRejectedValue(new Error('Network error'))

    const result = await store.applyVoucher('TESTE')

    expect(result.success).toBe(false)
    expect(result.error).toBeTruthy()
  })
})

describe('cart.store — removeVoucher', () => {
  it('remove o voucher aplicado', () => {
    const store = useCartStore()
    store.appliedVoucher = { code: 'DESCONTO' }
    store.removeVoucher()
    expect(store.appliedVoucher).toBeNull()
  })
})

describe('cart.store — persistência', () => {
  it('carrega carrinho salvo em formato novo (objeto com voucher)', () => {
    localStorage.setItem(
      'cart',
      JSON.stringify({
        items: [{ id: 1, course: { id: 1, price: 50 }, quantity: 2, addedAt: '' }],
        voucher: { code: 'SAVED' },
      }),
    )
    setActivePinia(createPinia())
    const store = useCartStore()

    expect(store.items).toHaveLength(1)
    expect(store.appliedVoucher).toEqual({ code: 'SAVED' })
  })

  it('carrega carrinho salvo em formato antigo (array simples)', () => {
    localStorage.setItem(
      'cart',
      JSON.stringify([{ id: 1, course: { id: 1, price: 50 }, quantity: 1, addedAt: '' }]),
    )
    setActivePinia(createPinia())
    const store = useCartStore()

    expect(store.items).toHaveLength(1)
    expect(store.appliedVoucher).toBeNull()
  })
})
