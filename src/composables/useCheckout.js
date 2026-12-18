import { ref } from 'vue'
import checkoutService from '@/services/checkout.service'

/** Curso de preço zero: a matrícula é real (POST /payments/create, método "free"). Sem preço informado conta como pago. */
export const isFreeCourse = (course) => course?.price != null && Number(course.price) <= 0

/**
 * useCheckout — finalização da compra (CheckoutView).
 *
 * O carrinho é dividido em dois:
 *  - itens gratuitos: matrícula de verdade pela API (aparecem em Meus Cursos);
 *  - itens pagos: pagamento ainda SIMULADO (o gateway real não existe:/). A tela de
 *    confirmação avisa disso, porque esses cursos só entram em Meus Cursos quando o pagamento real existir.
 *
 * Os gratuitos são processados primeiro; se algum falhar, a compra para aí (nada é "cobrado") e o que
 * não foi matriculado continua no carrinho.
 *
 * @param {Object} deps
 * @param {Object}   deps.cartStore          Pinia cart store.
 * @param {Object}   deps.userCoursesStore   Pinia user-courses store (`enrollFreeCourse`, `enrollMultipleCourses`).
 * @param {Object}   deps.authStore          Precisa de `user.id`.
 * @param {Object}   deps.router             Vue Router instance.
 * @param {Object}   deps.toast              useToast instance.
 * @param {Function} deps.t                  i18n translate function.
 */
export function useCheckout({ cartStore, userCoursesStore, authStore, router, toast, t }) {
  const agreedToTerms = ref(false)
  const isProcessing = ref(false)

  const lineTotal = (item) => Number(item.course?.price ?? 0) * (item.quantity ?? 1)

  const handleSubmit = async (savedCard) => {
    isProcessing.value = true
    try {
      const items = [...cartStore.items]
      const freeItems = items.filter((item) => isFreeCourse(item.course))
      const paidItems = items.filter((item) => !isFreeCourse(item.course))

      // 1) Gratuitos: matrícula real.
      const userId = authStore?.user?.id
      const freeResults = await Promise.allSettled(
        freeItems.map((item) => userCoursesStore.enrollFreeCourse(item.course, userId)),
      )
      const enrolledFree = freeItems.filter((_, index) => freeResults[index].status === 'fulfilled')
      enrolledFree.forEach((item) => cartStore.removeItem(item.id))

      const failedFree = freeItems.length - enrolledFree.length
      if (failedFree > 0) {
        toast.error(t('cart.free_enroll_error', { count: failedFree }, failedFree))
        return
      }

      // 2) Pagos: simulação.
      let paidResponse = null
      if (paidItems.length > 0) {
        paidResponse = await checkoutService.processPayment({
          items: paidItems,
          total: paidItems.reduce((sum, item) => sum + lineTotal(item), 0),
          paymentMethod: 'saved_card',
          cardLastDigits: savedCard.lastFourDigits,
        })

        if (!paidResponse?.success) {
          toast.error(t('cart.payment_error'))
          return
        }

        userCoursesStore.enrollMultipleCourses(paidItems.map((item) => item.course))
      }

      cartStore.clearCart()

      const orderId = paidResponse?.orderId ?? `FREE-${Date.now()}`
      router.push({
        name: 'order-confirmation',
        params: { orderId },
        state: {
          orderData: {
            orderId,
            orderDate: paidResponse?.orderDate ?? new Date().toISOString(),
            total: paidResponse?.total ?? 0,
            paymentMethod: paidResponse?.paymentMethod ?? 'free',
            simulated: paidItems.length > 0,
            freeCount: enrolledFree.length,
            paidCount: paidItems.length,
          },
        },
      })
    } catch {
      toast.error(t('cart.payment_error'))
    } finally {
      isProcessing.value = false
    }
  }

  return { agreedToTerms, isProcessing, handleSubmit }
}
