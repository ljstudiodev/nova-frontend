const MOCK_DELAY = 800

const mockCreditCard = {
  number: '4111 1111 1111 1111',
  name: 'USUARIO TESTE',
  expiry: '12/25',
  cvv: '123',
}

const checkoutService = {
  async processPayment(orderData) {
    return new Promise((resolve) => {
      setTimeout(() => {
        const orderId = `ORD-${Date.now()}`
        const orderDate = new Date().toISOString()

        resolve({
          success: true,
          orderId,
          orderDate,
          message: 'Pagamento processado com sucesso!',
          paymentMethod: orderData.paymentMethod,
          total: orderData.total,
        })
      }, MOCK_DELAY)
    })
  },

  async validateCoupon(couponCode) {
    return new Promise((resolve) => {
      setTimeout(() => {
        const validCoupons = {
          DESCONTO10: { discount: 10, type: 'percentage' },
          DESCONTO20: { discount: 20, type: 'percentage' },
          BEMVINDO: { discount: 50, type: 'fixed' },
        }

        const coupon = validCoupons[couponCode.toUpperCase()]

        if (coupon) {
          resolve({
            valid: true,
            discount: coupon.discount,
            type: coupon.type,
            message: 'Cupom aplicado com sucesso!',
          })
        } else {
          resolve({
            valid: false,
            message: 'Cupom inválido ou expirado',
          })
        }
      }, MOCK_DELAY)
    })
  },

  getMockCreditCard() {
    return mockCreditCard
  },
}

export default checkoutService
