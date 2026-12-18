import api from '@/lib/axios'

const countryService = {
  /**
   * Lista os países — rota pública `GET /countries` do backend.
   * Sem `perPage: 'all'` o backend pagina de 10 em 10, e o dropdown precisa da lista inteira.
   * Devolve `{ data: [{ id, name, ... }] }`.
   */
  async list(params = {}) {
    const response = await api.get('/countries', {
      params: { perPage: 'all', orderColumn: 'name', orderDirection: 'ASC', ...params },
    })
    return response.data
  },
}

export default countryService
