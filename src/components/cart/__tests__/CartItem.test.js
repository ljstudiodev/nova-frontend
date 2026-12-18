import { mount } from '@vue/test-utils'
import CartItem from '@/components/cart/CartItem.vue'

vi.mock('@/lib/utils', () => ({
  formatPrice: vi.fn((v) => v.toFixed(2)),
}))

const makeItem = (overrides = {}) => ({
  id: 1,
  quantity: 1,
  course: {
    name: 'Vue Avançado',
    description: null,
    price: 99.9,
    training: null,
  },
  ...overrides,
})

const mountItem = (item = makeItem()) =>
  mount(CartItem, { props: { item } })

describe('CartItem', () => {
  // ─── truncateDescription ──────────────────────────────────────────────────

  it('não exibe descrição quando null', () => {
    const wrapper = mountItem()
    expect(wrapper.find('p').exists()).toBe(false)
  })

  it('exibe descrição curta sem truncar', () => {
    const item = makeItem({ course: { ...makeItem().course, description: 'Curso completo' } })
    const wrapper = mountItem(item)
    expect(wrapper.text()).toContain('Curso completo')
  })

  it('trunca descrição com mais de 100 chars', () => {
    const long = 'A'.repeat(120)
    const item = makeItem({ course: { ...makeItem().course, description: long } })
    const wrapper = mountItem(item)
    expect(wrapper.text()).toContain('...')
    expect(wrapper.text()).not.toContain('A'.repeat(101))
  })

  // ─── preço ────────────────────────────────────────────────────────────────

  it('exibe o preço formatado', () => {
    const wrapper = mountItem()
    expect(wrapper.text()).toContain('99.90')
  })

  // ─── remove ───────────────────────────────────────────────────────────────

  it('emite "remove" com item.id ao clicar no botão remover', async () => {
    const wrapper = mountItem()
    await wrapper.find('button[aria-label="Remover do carrinho"]').trigger('click')
    expect(wrapper.emitted('remove')?.[0]).toEqual([1])
  })

  // ─── increaseQuantity ─────────────────────────────────────────────────────

  it('emite "update-quantity" com id e quantity+1 ao incrementar', async () => {
    const item = makeItem({ quantity: 2 })
    const wrapper = mountItem(item)
    const plusBtn = wrapper.findAll('button').find((b) => b.html().includes('M12 4v16m8-8H4'))
    await plusBtn.trigger('click')
    expect(wrapper.emitted('update-quantity')?.[0]).toEqual([1, 3])
  })

  // ─── decreaseQuantity ────────────────────────────────────────────────────

  it('emite "update-quantity" com id e quantity-1 ao decrementar', async () => {
    const item = makeItem({ quantity: 3 })
    const wrapper = mountItem(item)
    const minusBtn = wrapper.findAll('button').find((b) => b.html().includes('M20 12H4'))
    await minusBtn.trigger('click')
    expect(wrapper.emitted('update-quantity')?.[0]).toEqual([1, 2])
  })

  it('não emite "update-quantity" ao decrementar quando quantity=1', async () => {
    const item = makeItem({ quantity: 1 })
    const wrapper = mountItem(item)
    const minusBtn = wrapper.findAll('button').find((b) => b.html().includes('M20 12H4'))
    await minusBtn.trigger('click')
    expect(wrapper.emitted('update-quantity')).toBeFalsy()
  })
})

describe('CartItem — capa do curso', () => {
  it('mostra a miniatura quando o curso tem capa', () => {
    const wrapper = mountItem(makeItem({ course: { name: 'Vue', price: 10, thumbnail_path: 'https://pub/c.png' } }))
    expect(wrapper.get('[data-testid="cart-item-cover"] img').attributes('src')).toBe('https://pub/c.png')
  })

  it('sem capa não reserva espaço para a miniatura', () => {
    expect(mountItem().find('[data-testid="cart-item-cover"]').exists()).toBe(false)
  })
})

describe('CartItem — miniatura 16:9', () => {
  it('a miniatura usa a moldura 16:9, não um quadrado', () => {
    const wrapper = mountItem(makeItem({ course: { name: 'Vue', price: 10, thumbnail_path: 'https://pub/c.png' } }))
    const classes = wrapper.get('[data-testid="cart-item-cover"]').classes()
    expect(classes).toContain('aspect-video')
    expect(classes).not.toContain('h-20')
  })
})
