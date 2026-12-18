import { ref } from 'vue'
import courseService from '@/services/course.service'

const PER_PAGE = 12

/**
 * useSearch — busca cursos pelo nome (SearchView), com paginação.
 *
 * @param {Object} deps
 * @param {import('vue').Ref} deps.query  ref/computed com o termo de busca atual (route.query.q)
 */
export function useSearch({ query }) {
  const results = ref([])
  const isLoading = ref(false)
  const hasError = ref(null)
  const pagination = ref({
    current_page: 1,
    last_page: 1,
    per_page: PER_PAGE,
    total: 0,
  })

  const resetResults = () => {
    results.value = []
    pagination.value = { current_page: 1, last_page: 1, per_page: PER_PAGE, total: 0 }
  }

  const search = async (page = 1) => {
    const term = query.value?.trim()
    if (!term) {
      resetResults()
      return
    }

    isLoading.value = true
    hasError.value = null
    try {
      const response = await courseService.list({ name: term, page, per_page: PER_PAGE })
      results.value = response.data || []
      if (response.meta) {
        pagination.value = {
          current_page: response.meta.current_page,
          last_page: response.meta.last_page,
          per_page: response.meta.per_page,
          total: response.meta.total,
        }
      }
    } catch (err) {
      hasError.value = err.response?.data?.message || 'Erro ao buscar cursos'
      results.value = []
    } finally {
      isLoading.value = false
    }
  }

  const changePage = (page) => search(page)

  return { results, isLoading, hasError, pagination, search, changePage }
}
