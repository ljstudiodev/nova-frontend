import { setActivePinia, createPinia } from 'pinia'
import { useWishlistStore } from '@/stores/wishlist.store'

vi.mock('@/services/wishlist.service', () => ({
  default: {
    list: vi.fn(),
    create: vi.fn(),
    delete: vi.fn(),
  },
}))

// auth.store é usado internamente — precisa do authService mockado
vi.mock('@/services/auth.service', () => ({
  default: {
    getUser: vi.fn(() => ({ id: 1, name: 'Usuário Teste' })),
    getToken: vi.fn(() => 'token'),
    isTokenExpired: vi.fn(() => false),
    getTimeUntilExpiry: vi.fn(() => 600_000),
    hasPreferences: vi.fn(() => false),
  },
}))

// tenant.store é carregado via auth.store
vi.mock('@/services/tenant.service', () => ({
  default: {
    getDefault: vi.fn().mockResolvedValue({ id: 1, name: 'T', theme: {} }),
    getMyTenant: vi.fn().mockResolvedValue({ id: 1, name: 'T', theme: {} }),
  },
}))

import wishlistService from '@/services/wishlist.service'

const makeItem = (overrides = {}) => ({
  id: 10,
  course: { id: 1, title: 'Curso A' },
  ...overrides,
})

beforeEach(() => {
  vi.useFakeTimers()
  vi.clearAllMocks()
  setActivePinia(createPinia())
})

afterEach(() => {
  vi.useRealTimers()
})

describe('wishlist.store — estado inicial', () => {
  it('começa com lista vazia', () => {
    const store = useWishlistStore()
    expect(store.items).toEqual([])
    expect(store.loading).toBe(false)
    expect(store.error).toBeNull()
  })
})

describe('wishlist.store — isInWishlist', () => {
  it('retorna false para curso não salvo', () => {
    const store = useWishlistStore()
    expect(store.isInWishlist(99)).toBe(false)
  })

  it('retorna true para curso salvo', () => {
    const store = useWishlistStore()
    store.items.push(makeItem({ course: { id: 5 } }))
    expect(store.isInWishlist(5)).toBe(true)
  })
})

describe('wishlist.store — isToggling', () => {
  it('retorna false quando não está processando', () => {
    const store = useWishlistStore()
    expect(store.isToggling(1)).toBe(false)
  })

  it('retorna true enquanto a operação está em andamento', async () => {
    wishlistService.create.mockReturnValue(new Promise(() => {})) // nunca resolve
    const store = useWishlistStore()

    store.addToWishlist(7) // não awaita — verifica estado intermediário
    expect(store.isToggling(7)).toBe(true)
  })
})

describe('wishlist.store — fetchWishlist', () => {
  it('preenche items e paginação', async () => {
    wishlistService.list.mockResolvedValue({
      data: [makeItem({ id: 1 }), makeItem({ id: 2 })],
      meta: { current_page: 1, last_page: 2, per_page: 15, total: 20 },
    })
    const store = useWishlistStore()
    await store.fetchWishlist()

    expect(store.items).toHaveLength(2)
    expect(store.pagination.total).toBe(20)
  })

  it('não atualiza items quando resposta não tem data', async () => {
    wishlistService.list.mockResolvedValue({ meta: null })
    const store = useWishlistStore()
    store.items.push(makeItem())
    await store.fetchWishlist()
    expect(store.items).toHaveLength(1) // permanece inalterado
  })

  it('não atualiza paginação quando resposta não tem meta', async () => {
    wishlistService.list.mockResolvedValue({ data: [] })
    const store = useWishlistStore()
    store.pagination.total = 5
    await store.fetchWishlist()
    expect(store.pagination.total).toBe(5) // permanece inalterado
  })

  it('controla loading corretamente', async () => {
    wishlistService.list.mockResolvedValue({ data: [] })
    const store = useWishlistStore()

    const promise = store.fetchWishlist()
    expect(store.loading).toBe(true)
    await promise
    expect(store.loading).toBe(false)
  })

  it('armazena erro quando falha', async () => {
    wishlistService.list.mockRejectedValue({ response: { data: { message: 'Sem permissão' } } })
    const store = useWishlistStore()

    await expect(store.fetchWishlist()).rejects.toBeTruthy()
    expect(store.error).toBe('Sem permissão')
  })
})

describe('wishlist.store — addToWishlist', () => {
  it('adiciona o item à lista e incrementa total', async () => {
    wishlistService.create.mockResolvedValue({ data: makeItem({ id: 99, course: { id: 3 } }) })
    const store = useWishlistStore()
    await store.addToWishlist(3)

    expect(store.items).toHaveLength(1)
    expect(store.pagination.total).toBe(1)
  })
})

describe('wishlist.store — removeFromWishlist', () => {
  it('remove o item pelo id do wishlist item', async () => {
    wishlistService.delete.mockResolvedValue()
    const store = useWishlistStore()
    store.items.push(makeItem({ id: 10, course: { id: 1 } }))
    store.pagination.total = 1

    await store.removeFromWishlist(10)

    expect(store.items).toHaveLength(0)
    expect(store.pagination.total).toBe(0)
  })

  it('total não vai abaixo de 0', async () => {
    wishlistService.delete.mockResolvedValue()
    const store = useWishlistStore()
    store.items.push(makeItem({ id: 10 }))
    store.pagination.total = 0 // já em 0

    await store.removeFromWishlist(10)

    expect(store.pagination.total).toBe(0)
  })
})

describe('wishlist.store — toggleWishlist', () => {
  it('adiciona quando o curso não está na wishlist', async () => {
    wishlistService.create.mockResolvedValue({ data: makeItem({ course: { id: 5 } }) })
    const store = useWishlistStore()

    await store.toggleWishlist(5)

    expect(store.items).toHaveLength(1)
  })

  it('remove quando o curso já está na wishlist', async () => {
    wishlistService.delete.mockResolvedValue()
    const store = useWishlistStore()
    store.items.push(makeItem({ id: 20, course: { id: 5 } }))
    store.pagination.total = 1

    await store.toggleWishlist(5)

    expect(store.items).toHaveLength(0)
  })
})
