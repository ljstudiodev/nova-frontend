import api from '@/lib/axios'

const certificateService = {
  /**
   * Lista certificados (GET /certificate/list). Para Student o backend escopa
   * ao próprio usuário. Sem `is_active` vêm os vigentes; `is_active: false`
   * traz os legados (soft-deleted).
   *
   * @param {Object} [params]
   * @returns {Promise<{ data: Array, meta?: Object }>}
   */
  async list(params = {}) {
    const response = await api.get('/certificate/list', { params })
    return response.data
  },

  /**
   * Gera/baixa o PDF de um certificado do usuário logado
   * (GET /certificate/get-certificate/{id}). O `id` é o do certificado.
   *
   * @param {number|string} id
   * @returns {Promise<Blob>}
   */
  async download(id) {
    const response = await api.get(`/certificate/get-certificate/${id}`, { responseType: 'blob' })
    return response.data
  },

  /**
   * Baixa o PDF pela hash pública de verificação
   * (GET /certificate-by-hash/{hash}), sem exigir login.
   *
   * @param {string} hash
   * @returns {Promise<Blob>}
   */
  async downloadByHash(hash) {
    const response = await api.get(`/certificate-by-hash/${encodeURIComponent(hash)}`, {
      responseType: 'blob',
    })
    return response.data
  },
}

export default certificateService
