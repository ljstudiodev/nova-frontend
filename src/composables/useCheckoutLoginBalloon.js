import { ref, computed, watch } from 'vue'

export const CART_ROUTE_NAME = 'cart'
export const CHECKOUT_PATH = '/checkout'

/**
 * useCheckoutLoginBalloon — controla o balão que avisa, saindo do botão
 * "Entrar" da barra de navegação, que é preciso entrar na conta pra finalizar
 * a compra.
 *
 * O carrinho é público (fica no localStorage e sobrevive ao login), mas o
 * `/checkout` exige autenticação: sem o aviso, o visitante só descobre ao
 * clicar em "Finalizar Compra" e ser levado ao login.
 *
 * O balão só aparece pra quem ainda não entrou, na tela do carrinho e com pelo
 * menos um item. O usuário pode dispensá-lo; ele volta na próxima vez que
 * abrir o carrinho (a dispensa vale só enquanto ele continua na tela).
 *
 * O link do balão já manda `?redirect=/checkout`, que o LoginView respeita:
 * ao entrar, o usuário volta direto ao checkout.
 *
 * @param {Object} deps
 * @param {Object} deps.authStore  Pinia auth store (`isAuthenticated`).
 * @param {Object} deps.cartStore  Pinia cart store (`itemsCount`).
 * @param {Object} deps.route      Instância de `useRoute()`.
 */
export function useCheckoutLoginBalloon({ authStore, cartStore, route }) {
  const dismissed = ref(false)

  const isCartPage = computed(() => route.name === CART_ROUTE_NAME)

  const visible = computed(
    () =>
      !authStore.isAuthenticated &&
      isCartPage.value &&
      cartStore.itemsCount > 0 &&
      !dismissed.value,
  )

  // Saiu do carrinho: a dispensa não deve valer pra próxima visita.
  watch(isCartPage, (onCart) => {
    if (!onCart) dismissed.value = false
  })

  const dismiss = () => {
    dismissed.value = true
  }

  const loginRoute = { name: 'login', query: { redirect: CHECKOUT_PATH } }

  return { visible, dismiss, loginRoute }
}
