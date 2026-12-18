import { ref, computed } from 'vue'

export const DEFAULT_TRAIL_SORT = 'recent'

/** Minúsculas e sem acentos, para "trilha" achar "Trilhá" e "TRILHA". */
const normalize = (value) =>
  String(value ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim()

const byName = (a, b) => String(a.name ?? '').localeCompare(String(b.name ?? ''), 'pt', { sensitivity: 'base' })
const byCreatedAt = (a, b) => String(a.created_at ?? '').localeCompare(String(b.created_at ?? ''))

const SORTERS = {
  recent: (a, b) => byCreatedAt(b, a),
  oldest: byCreatedAt,
  name_asc: byName,
  name_desc: (a, b) => byName(b, a),
}

/**
 * useTrailsFilters — busca e ordenação da lista de trilhas, feitas no cliente
 * (a API já devolve todas as trilhas do usuário de uma vez).
 *
 * @param {Object} deps
 * @param {import('vue').Ref<Array>|import('vue').ComputedRef<Array>} deps.trails  Trilhas carregadas.
 * @param {Function} deps.t  Função de tradução (vue-i18n).
 */
export function useTrailsFilters({ trails, t }) {
  const filters = ref({ search: '', sort: DEFAULT_TRAIL_SORT })

  const sortOptions = computed(() => [
    { value: 'recent', label: t('trails_manage.sort_recent') },
    { value: 'oldest', label: t('trails_manage.sort_oldest') },
    { value: 'name_asc', label: t('trails_manage.sort_name_asc') },
    { value: 'name_desc', label: t('trails_manage.sort_name_desc') },
  ])

  /** Há algum filtro fora do valor inicial (busca preenchida ou ordem diferente da padrão). */
  const hasActiveFilters = computed(
    () => normalize(filters.value.search) !== '' || filters.value.sort !== DEFAULT_TRAIL_SORT,
  )

  /** Quantos filtros estão aplicados (busca e/ou ordenação diferente da padrão). */
  const activeCount = computed(
    () => (normalize(filters.value.search) !== '' ? 1 : 0) + (filters.value.sort !== DEFAULT_TRAIL_SORT ? 1 : 0),
  )

  const filteredTrails = computed(() => {
    const term = normalize(filters.value.search)
    const sorter = SORTERS[filters.value.sort] ?? SORTERS[DEFAULT_TRAIL_SORT]

    return (trails.value ?? [])
      .filter((trail) => !term || normalize(`${trail.name ?? ''} ${trail.description ?? ''}`).includes(term))
      .slice()
      .sort(sorter)
  })

  /** Há filtro de busca que escondeu todas as trilhas (diferente de "não há trilhas"). */
  const isFilteredEmpty = computed(
    () => (trails.value?.length ?? 0) > 0 && filteredTrails.value.length === 0,
  )

  const clearFilters = () => {
    filters.value = { search: '', sort: DEFAULT_TRAIL_SORT }
  }

  return {
    filters,
    sortOptions,
    hasActiveFilters,
    activeCount,
    filteredTrails,
    isFilteredEmpty,
    clearFilters,
  }
}
