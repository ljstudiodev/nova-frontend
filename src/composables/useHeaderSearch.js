import { ref } from 'vue'
import courseService from '@/services/course.service'
import dashboardService from '@/services/dashboard.service'

const SUGGESTIONS_LIMIT = 5
const DEBOUNCE_MS = 300

/**
 * useHeaderSearch — sugestões do dropdown da busca do header.
 *
 * Campo vazio: mostra os cursos mais adquiridos no mês (populares).
 * Campo preenchido: busca dinamicamente cursos cujo nome combina, com debounce.
 *
 * Falhas são silenciosas (inclusive o 401 esperado de um visitante sem sessão
 * batendo num endpoint que ainda exige auth) — é um dropdown de conveniência,
 * não deve travar a busca "de verdade" (Enter → /search) se a API recusar.
 */
export function useHeaderSearch() {
  const suggestions = ref([])
  const isLoadingSuggestions = ref(false)
  let debounceTimer = null
  let requestId = 0

  const loadSuggestions = async (term) => {
    const trimmed = term?.trim()
    const thisRequest = ++requestId
    isLoadingSuggestions.value = true
    try {
      const response = trimmed
        ? await courseService.list({ name: trimmed, per_page: SUGGESTIONS_LIMIT })
        : await dashboardService.getMostAcquiredCourses('month', SUGGESTIONS_LIMIT)
      if (thisRequest !== requestId) return
      suggestions.value = response.data || []
    } catch {
      if (thisRequest !== requestId) return
      suggestions.value = []
    } finally {
      if (thisRequest === requestId) isLoadingSuggestions.value = false
    }
  }

  const handleInput = (term) => {
    if (debounceTimer) clearTimeout(debounceTimer)
    debounceTimer = setTimeout(() => loadSuggestions(term), DEBOUNCE_MS)
  }

  const handleFocus = (term) => loadSuggestions(term)

  const clearSuggestions = () => {
    if (debounceTimer) clearTimeout(debounceTimer)
    suggestions.value = []
  }

  return { suggestions, isLoadingSuggestions, handleInput, handleFocus, clearSuggestions }
}
