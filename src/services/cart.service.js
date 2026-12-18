import api from '@/lib/axios'

const cartService = {
  async validateVoucher(code) {
    const response = await api.get('/users/list', { params: { voucher: code } })
    return response.data
  },
}

export default cartService
