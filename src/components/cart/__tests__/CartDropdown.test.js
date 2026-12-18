import { mount } from '@vue/test-utils'
import CartDropdown from '@/components/cart/CartDropdown.vue'

vi.mock('@/stores/cart.store', () => ({
  useCartStore: vi.fn(),
}))

vi.mock('@/lib/utils', () => ({
  formatPrice: vi.fn((v) => String(v)),
}))

// font-awesome stub
vi.mock('@fortawesome/vue-fontawesome', () => ({
  FontAwesomeIcon: { template: '<span />', props: ['icon'] },
}))

import { useCartStore } from '@/stores/cart.store'

function makeStore(overrides = {}) {
  return {
    itemsCount: 0,
    isEmpty: true,
    items: [],
    total: 0,
    removeItem: vi.fn(),
    ...overrides,
  }
}

const withItems = (overrides = {}) =>
  makeStore({
    isEmpty: false,
    itemsCount: 1,
    items: [{ id: 7, quantity: 1, course: { name: 'Vue', price: 50 } }],
    total: 50,
    ...overrides,
  })

beforeEach(() => {
  vi.clearAllMocks()
  useCartStore.mockReturnValue(makeStore())
})

const mountDropdown = () => mount(CartDropdown, { attachTo: document.body })

const open = async (wrapper) => {
  await wrapper.find('button[aria-label="Carrinho de compras"]').trigger('click')
}

describe('CartDropdown', () => {
  // ─── toggle ───────────────────────────────────────────────────────────────

  it('inicia fechado', () => {
    const wrapper = mountDropdown()
    expect(wrapper.find('.absolute.right-0').exists()).toBe(false)
  })

  it('abre ao clicar no botão', async () => {
    const wrapper = mountDropdown()
    await open(wrapper)
    expect(wrapper.find('.absolute.right-0').exists()).toBe(true)
  })

  it('fecha ao clicar novamente', async () => {
    const wrapper = mountDropdown()
    await open(wrapper)
    await open(wrapper)
    expect(wrapper.find('.absolute.right-0').exists()).toBe(false)
  })

  // ─── badge de quantidade ──────────────────────────────────────────────────

  it('não exibe badge quando carrinho vazio', () => {
    const wrapper = mountDropdown()
    expect(wrapper.find('span.absolute').exists()).toBe(false)
  })

  it('exibe badge com itemsCount quando > 0', () => {
    useCartStore.mockReturnValue(makeStore({ itemsCount: 3, isEmpty: false }))
    const wrapper = mountDropdown()
    expect(wrapper.find('span.absolute').text()).toBe('3')
  })

  // ─── estado vazio ─────────────────────────────────────────────────────────

  it('exibe mensagem de carrinho vazio quando isEmpty=true', async () => {
    const wrapper = mountDropdown()
    await open(wrapper)
    expect(wrapper.text()).toContain('Seu carrinho está vazio')
  })

  // ─── removeItem ───────────────────────────────────────────────────────────

  it('chama cartStore.removeItem ao clicar em remover item', async () => {
    const removeItem = vi.fn()
    useCartStore.mockReturnValue(withItems({ removeItem }))
    const wrapper = mountDropdown()
    await open(wrapper)
    const removeBtn = wrapper.findAll('button').find((b) => !b.attributes('aria-label'))
    await removeBtn.trigger('click')
    expect(removeItem).toHaveBeenCalledWith(7)
  })

  // ─── click outside ────────────────────────────────────────────────────────

  it('fecha ao clicar fora do dropdown', async () => {
    const wrapper = mountDropdown()
    await open(wrapper)
    expect(wrapper.find('.absolute.right-0').exists()).toBe(true)

    const outside = document.createElement('div')
    document.body.appendChild(outside)
    outside.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    await wrapper.vm.$nextTick()

    expect(wrapper.find('.absolute.right-0').exists()).toBe(false)
    outside.remove()
  })

  // ─── cores da barra de navegação ──────────────────────────────────────────

  describe('cores da barra de navegação', () => {
    // A barra do topo é sempre escura (bg-zinc-800, borda zinc-700, sem variantes dark:);
    // o painel sai dela e precisa ter a mesma aparência em qualquer modo de cor.
    it.each([
      ['carrinho vazio', makeStore],
      ['carrinho com itens', withItems],
    ])('o painel usa fundo e borda da barra (%s)', async (_label, build) => {
      useCartStore.mockReturnValue(build())
      const wrapper = mountDropdown()
      await open(wrapper)

      expect(wrapper.find('.absolute.right-0').classes()).toEqual(
        expect.arrayContaining(['bg-zinc-800', 'border-zinc-700']),
      )
    })

    it.each([
      ['carrinho vazio', makeStore],
      ['carrinho com itens', withItems],
    ])('não tem fundo branco nem variantes dark: (%s)', async (_label, build) => {
      useCartStore.mockReturnValue(build())
      const wrapper = mountDropdown()
      await open(wrapper)

      const html = wrapper.find('.absolute.right-0').html()
      expect(html).not.toMatch(/\bbg-white\b/)
      expect(html).not.toMatch(/\bdark:/)
      expect(html).not.toMatch(/\bbg-zinc-50\b/)
    })

    it('texto principal em zinc-50 e de apoio em zinc-400', async () => {
      useCartStore.mockReturnValue(withItems())
      const wrapper = mountDropdown()
      await open(wrapper)

      expect(wrapper.find('h3').classes()).toContain('text-zinc-50')
      expect(wrapper.find('h4').classes()).toContain('text-zinc-50')
      expect(wrapper.find('h4 + p').classes()).toContain('text-zinc-400')
    })

    it('o estado vazio usa os tons de apoio da barra', async () => {
      const wrapper = mountDropdown()
      await open(wrapper)

      expect(wrapper.find('.absolute.right-0 p').classes()).toContain('text-zinc-400')
    })
  })

  // ─── sem aviso de login dentro do painel ──────────────────────────────────

  it('o painel não traz aviso de entrar/criar conta (o aviso fica no balão do botão Entrar)', async () => {
    for (const build of [makeStore, withItems]) {
      useCartStore.mockReturnValue(build())
      const wrapper = mountDropdown()
      await open(wrapper)
      expect(wrapper.find('[data-testid="cart-guest-notice"]').exists()).toBe(false)
      wrapper.unmount()
    }
  })
})

describe('CartDropdown — capa do curso', () => {
  it('mostra a miniatura quando o curso tem capa', async () => {
    useCartStore.mockReturnValue(
      withItems({ items: [{ id: 7, quantity: 1, course: { name: 'Vue', price: 50, thumbnail_path: 'https://pub/c.png' } }] }),
    )
    const wrapper = mountDropdown()
    await open(wrapper)
    expect(wrapper.find('[data-testid="cart-dropdown-cover"] img').attributes('src')).toBe('https://pub/c.png')
    wrapper.unmount()
  })

  it('sem capa não mostra miniatura', async () => {
    useCartStore.mockReturnValue(withItems())
    const wrapper = mountDropdown()
    await open(wrapper)
    expect(wrapper.find('[data-testid="cart-dropdown-cover"]').exists()).toBe(false)
    wrapper.unmount()
  })
})

describe('CartDropdown — miniatura 16:9', () => {
  it('a miniatura usa a moldura 16:9, não um quadrado', async () => {
    useCartStore.mockReturnValue(
      withItems({ items: [{ id: 7, quantity: 1, course: { name: 'Vue', price: 50, thumbnail_path: 'https://pub/c.png' } }] }),
    )
    const wrapper = mountDropdown()
    await open(wrapper)
    const classes = wrapper.get('[data-testid="cart-dropdown-cover"]').classes()
    expect(classes).toContain('aspect-video')
    expect(classes).not.toContain('h-12')
    wrapper.unmount()
  })
})
