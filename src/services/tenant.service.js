import api from '@/lib/axios'
import { withAllItemsByDefault } from '@/lib/pagination'

const tenantService = {
  /**
   * Busca tenant padrão (endpoint público - não requer autenticação)
   * Usado APENAS quando usuário NÃO está autenticado
   */
  async getDefault() {
    const response = await api.get('/tenant/default')
    return response.data.data || response.data
  },

  /**
   * Busca tenant do usuário autenticado.
   * Usa GET /users/{id} (liberado pra qualquer role logada ver o próprio
   * registro — UserPolicy::show) em vez de GET /tenants/user/{id}, que é
   * restrito a Admin/Developer e rejeitava Trainer/Student/Director/Manager
   * com 403 logo após o login.
   */
  async getMyTenant() {
    const storedUser = localStorage.getItem('user')
    if (!storedUser) {
      throw new Error('Usuário não encontrado no localStorage')
    }

    const user = JSON.parse(storedUser)
    if (!user.id) {
      throw new Error('ID do usuário não encontrado')
    }

    const response = await api.get(`/users/${user.id}`)
    const userData = response.data.data || response.data
    return userData.tenant
  },

  /**
   * Lista tenants (endpoint autenticado - admin/developer)
   * Usado apenas no DevTools ou admin de tenants
   */
  async list(filters = {}) {
    const response = await api.get('/tenants/list', { params: withAllItemsByDefault(filters) })
    return response.data
  },

  /**
   * Busca tenant por ID (endpoint autenticado - admin/developer)
   */
  async show(id) {
    const response = await api.get(`/tenants/${id}`)
    return response.data
  },

  /**
   * Cria novo tenant (endpoint autenticado - admin/developer).
   * Arquivos de imagem (logo, icon) são gerenciados pelo Azure Blob SAS —
   * não devem ser incluídos aqui.
   */
  async create(data) {
    const response = await api.post('/tenants/create', data)
    return response.data
  },

  /**
   * Atualiza tenant (endpoint autenticado - admin/developer).
   * Arquivos de imagem (logo, icon) são gerenciados pelo Azure Blob SAS —
   * não devem ser incluídos aqui.
   */
  async update(id, data) {
    const response = await api.patch(`/tenants/${id}`, data)
    return response.data
  },

  /**
   * Deleta tenant (endpoint autenticado - admin/developer)
   */
  async delete(id) {
    const response = await api.delete(`/tenants/${id}`)
    return response.data
  },
}

export default tenantService
