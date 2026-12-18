import api from '@/lib/axios'
import { withAllItemsByDefault } from '@/lib/pagination'

const customerService = {
  /**
   * Lista customers com normalização defensiva — usada pelo dropdown de
   * vínculo em UserModal (@/composables/useUserModal.js), que só precisa de
   * um array plano, não de paginação.
   */
  async list(params = {}) {
    const response = await api.get('/customers/list', { params: withAllItemsByDefault(params) })
    const data = response.data?.data || response.data
    return Array.isArray(data) ? data : data?.data || []
  },

  /**
   * Lista customers preservando o envelope de paginação do Laravel
   * ({ data, links, meta }) — usada pela tela de gestão (CustomersManageView).
   */
  async listPaginated(params = {}) {
    const response = await api.get('/customers/list', { params })
    return response.data
  },

  async show(id) {
    const response = await api.get(`/customers/${id}`)
    return response.data
  },

  async create(data) {
    const response = await api.post('/customers/create', data)
    return response.data
  },

  /**
   * Atualiza customer — backend usa Route::put (diferente de Entity, que usa POST).
   */
  async update(id, data) {
    const response = await api.patch(`/customers/${id}`, data)
    return response.data
  },

  async delete(id) {
    const response = await api.delete(`/customers/${id}`)
    return response.data
  },
}

export default customerService
