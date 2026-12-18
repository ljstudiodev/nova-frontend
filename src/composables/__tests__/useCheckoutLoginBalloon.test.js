import { describe, it, expect } from 'vitest'
import { reactive, nextTick } from 'vue'
import { useCheckoutLoginBalloon, CHECKOUT_PATH } from '@/composables/useCheckoutLoginBalloon'

// Stores e rota reativos, como os reais, pra o balão reagir a mudanças.
function make({ isAuthenticated = false, itemsCount = 2, routeName = 'cart' } = {}) {
  const authStore = reactive({ isAuthenticated })
  const cartStore = reactive({ itemsCount })
  const route = reactive({ name: routeName })
  const balloon = useCheckoutLoginBalloon({ authStore, cartStore, route })
  return { ...balloon, authStore, cartStore, route }
}

describe('useCheckoutLoginBalloon — visible', () => {
  it('aparece pra visitante, na tela do carrinho, com itens', () => {
    expect(make().visible.value).toBe(true)
  })

  it('não aparece pra quem já está autenticado', () => {
    expect(make({ isAuthenticated: true }).visible.value).toBe(false)
  })

  it('não aparece fora da tela do carrinho', () => {
    expect(make({ routeName: 'home' }).visible.value).toBe(false)
    expect(make({ routeName: 'checkout' }).visible.value).toBe(false)
    expect(make({ routeName: null }).visible.value).toBe(false)
  })

  it('rota sem nome (ex.: ainda carregando) também não mostra o balão', () => {
    const b = make()
    b.route.name = undefined
    expect(b.visible.value).toBe(false)
  })

  it('não aparece com o carrinho vazio', () => {
    expect(make({ itemsCount: 0 }).visible.value).toBe(false)
  })

  it('reage ao login, ao esvaziar/encher o carrinho e à troca de tela', () => {
    const b = make()
    expect(b.visible.value).toBe(true)

    b.authStore.isAuthenticated = true
    expect(b.visible.value).toBe(false)
    b.authStore.isAuthenticated = false
    expect(b.visible.value).toBe(true)

    b.cartStore.itemsCount = 0
    expect(b.visible.value).toBe(false)
    b.cartStore.itemsCount = 1
    expect(b.visible.value).toBe(true)

    b.route.name = 'courses-catalog'
    expect(b.visible.value).toBe(false)
  })
})

describe('useCheckoutLoginBalloon — dismiss', () => {
  it('dispensar esconde o balão', () => {
    const b = make()
    b.dismiss()
    expect(b.visible.value).toBe(false)
  })

  it('a dispensa continua valendo enquanto o usuário fica no carrinho', async () => {
    const b = make()
    b.dismiss()
    b.cartStore.itemsCount = 3
    await nextTick()
    expect(b.visible.value).toBe(false)
  })

  it('ao sair do carrinho e voltar, o balão reaparece', async () => {
    const b = make()
    b.dismiss()
    expect(b.visible.value).toBe(false)

    b.route.name = 'home'
    await nextTick()
    b.route.name = 'cart'
    await nextTick()

    expect(b.visible.value).toBe(true)
  })

  it('dispensar fora do carrinho não impede de aparecer na próxima visita', async () => {
    const b = make({ routeName: 'home' })
    b.dismiss()
    b.route.name = 'cart'
    await nextTick()
    // Ainda dispensado: o reset só acontece ao SAIR do carrinho, e ele nunca esteve nele.
    expect(b.visible.value).toBe(false)

    b.route.name = 'home'
    await nextTick()
    b.route.name = 'cart'
    await nextTick()
    expect(b.visible.value).toBe(true)
  })
})

describe('useCheckoutLoginBalloon — loginRoute', () => {
  it('leva ao login e volta pro checkout depois (parâmetro redirect)', () => {
    expect(make().loginRoute).toEqual({ name: 'login', query: { redirect: '/checkout' } })
  })

  it('o destino é o caminho do checkout exportado', () => {
    expect(CHECKOUT_PATH).toBe('/checkout')
  })
})
