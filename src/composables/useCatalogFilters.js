import { ref, computed, watch } from 'vue'
import logger from '@/lib/logger'

const PAGE_SIZE = 12
const MAX_PAGES = 30

/** Texto sem acento e em minúsculas, para a busca não depender de maiúsculas nem de acentos. */
const fold = (value) =>
  String(value ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim()

const emptyFilters = () => ({
  search: '',
  sort: 'name_asc',
  freeOnly: false,
  priceRange: null,
  trainings: [],
  entities: [],
  instructors: [],
})

const priceOf = (course) => Number(course.price) || 0
const isFree = (course) => !(priceOf(course) > 0)

/**
 * useCatalogFilters — filtros, ordenação e paginação da lista de cursos do catálogo.
 *
 * Carrega o catálogo inteiro uma vez (todas as páginas da API) e filtra, ordena e pagina aqui:
 * a API só filtra por um campo por vez, e assim a barra lateral pode combinar vários filtros e
 * mostrar quantos cursos cada opção traz. Cursos que o usuário já tem não são oferecidos.
 *
 * Os números de cada grupo ignoram o filtro do próprio grupo (padrão de lojas): escolher uma
 * categoria não zera as outras opções da mesma categoria.
 *
 * @param {Object} deps
 * @param {Object}   deps.courseService  `list({ page, perPage })` → `{ data, meta }`.
 * @param {Function} deps.t              Tradução.
 * @param {Function} [deps.isOwned]      (courseId) => boolean.
 */
export function useCatalogFilters({ courseService, t, isOwned = () => false }) {
  const filters = ref(emptyFilters())
  const allCourses = ref([])
  const isLoading = ref(false)
  const error = ref('')
  const page = ref(1)

  // ─── Carga ────────────────────────────────────────────────────────────────
  const load = async () => {
    isLoading.value = true
    error.value = ''
    try {
      const collected = []
      let current = 1
      let last = 1
      do {
        const response = await courseService.list({ page: current, perPage: 100 })
        collected.push(...(response?.data ?? []))
        last = response?.meta?.last_page ?? 1
        current += 1
      } while (current <= last && current <= MAX_PAGES)
      allCourses.value = collected
    } catch (err) {
      logger.error('Erro ao carregar o catálogo', err)
      error.value = err?.response?.data?.message || t('courses_catalog.error_loading')
    } finally {
      isLoading.value = false
    }
  }

  // ─── Filtragem ────────────────────────────────────────────────────────────
  const offered = computed(() => allCourses.value.filter((course) => !isOwned(course.id)))

  const searchable = (course) =>
    fold(
      [
        course.name,
        course.description,
        course.training?.name,
        course.training?.entity?.name,
        course.instructor?.name,
      ].join(' '),
    )

  const matchers = {
    search: (course, f) => !fold(f.search) || searchable(course).includes(fold(f.search)),
    price: (course, f) => {
      if (f.freeOnly) return isFree(course)
      if (!f.priceRange) return true
      return priceOf(course) >= f.priceRange[0] && priceOf(course) <= f.priceRange[1]
    },
    trainings: (course, f) => !f.trainings.length || f.trainings.includes(course.training?.id),
    entities: (course, f) => !f.entities.length || f.entities.includes(course.training?.entity?.id),
    instructors: (course, f) => !f.instructors.length || f.instructors.includes(course.instructor?.id),
  }

  /** Cursos que passam em todos os filtros, menos no grupo `skip` (usado nos números de cada grupo). */
  const matching = (skip = null) =>
    offered.value.filter((course) =>
      Object.entries(matchers).every(([key, test]) => key === skip || test(course, filters.value)),
    )

  const sorters = {
    name_asc: (a, b) => String(a.name).localeCompare(String(b.name), 'pt'),
    name_desc: (a, b) => String(b.name).localeCompare(String(a.name), 'pt'),
    price_asc: (a, b) => priceOf(a) - priceOf(b),
    price_desc: (a, b) => priceOf(b) - priceOf(a),
  }

  const filteredCourses = computed(() => [...matching()].sort(sorters[filters.value.sort] ?? sorters.name_asc))

  // ─── Paginação (no cliente) ───────────────────────────────────────────────
  const pagination = computed(() => {
    const total = filteredCourses.value.length
    return {
      current_page: page.value,
      last_page: Math.max(1, Math.ceil(total / PAGE_SIZE)),
      per_page: PAGE_SIZE,
      total,
    }
  })

  const mainCourses = computed(() => {
    const start = (page.value - 1) * PAGE_SIZE
    return filteredCourses.value.slice(start, start + PAGE_SIZE)
  })

  const changePage = (next) => {
    page.value = Math.min(Math.max(1, next), pagination.value.last_page)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  // Qualquer mudança de filtro volta para a primeira página.
  watch(filters, () => (page.value = 1), { deep: true })

  // ─── Opções de cada grupo, com contagem ───────────────────────────────────
  const hasId = (item) => item?.id !== undefined && item?.id !== null

  /**
   * Todas as opções do catálogo, com quantos cursos cada uma traz agora. Opção sem curso nos
   * outros filtros continua na lista (com 0), para a barra não mudar de forma a cada clique.
   */
  const optionsFor = (group, pick) => {
    const options = new Map()
    offered.value.forEach((course) => {
      const item = pick(course)
      if (hasId(item) && !options.has(item.id)) options.set(item.id, { value: item.id, label: item.name, count: 0 })
    })
    matching(group).forEach((course) => {
      const item = pick(course)
      if (hasId(item)) options.get(item.id).count += 1
    })
    return [...options.values()].sort(
      (x, y) => y.count - x.count || String(x.label).localeCompare(String(y.label), 'pt'),
    )
  }

  const trainingOptions = computed(() => optionsFor('trainings', (c) => c.training))
  const entityOptions = computed(() => optionsFor('entities', (c) => c.training?.entity))
  const instructorOptions = computed(() => optionsFor('instructors', (c) => c.instructor))

  // ─── Preço: só gratuitos + faixa ──────────────────────────────────────────
  /** Quantos cursos gratuitos há com os outros filtros aplicados (o número do interruptor). */
  const freeCount = computed(() => matching('price').filter(isFree).length)

  /** Limites do controle de faixa: de 0 até o curso mais caro, arredondado para cima. */
  const priceBounds = computed(() => {
    const highest = Math.max(0, ...offered.value.map(priceOf))
    const round = highest <= 100 ? 10 : highest <= 1000 ? 50 : 100
    return { min: 0, max: Math.ceil(highest / round) * round }
  })
  const priceStep = computed(() => (priceBounds.value.max <= 100 ? 1 : priceBounds.value.max <= 1000 ? 5 : 10))

  /** Guarda a faixa; com os dois extremos nos limites, é o mesmo que "sem filtro". */
  const setPriceRange = (low, high) => {
    const { min, max } = priceBounds.value
    const lo = Math.max(min, Math.min(low, high))
    const hi = Math.min(max, Math.max(low, high))
    filters.value.priceRange = lo <= min && hi >= max ? null : [lo, hi]
  }

  const sortOptions = computed(() => [
    { value: 'name_asc', label: t('courses_catalog.sort_name_asc') },
    { value: 'name_desc', label: t('courses_catalog.sort_name_desc') },
    { value: 'price_asc', label: t('courses_catalog.sort_price_asc') },
    { value: 'price_desc', label: t('courses_catalog.sort_price_desc') },
  ])

  /** Quantos filtros de preço estão ativos (só gratuitos e/ou faixa). */
  const priceActiveCount = computed(() => (filters.value.freeOnly ? 1 : 0) + (filters.value.priceRange ? 1 : 0))

  const clearPrice = () => {
    filters.value.freeOnly = false
    filters.value.priceRange = null
  }

  // ─── Filtros aplicados (contador, chips e limpar) ─────────────────────────
  const labelOf = (options, id) => options.find((o) => o.value === id)?.label ?? String(id)

  const chips = computed(() => {
    const f = filters.value
    const list = []
    if (fold(f.search)) list.push({ key: 'search', group: 'search', label: `“${f.search.trim()}”` })
    if (f.freeOnly) list.push({ key: 'freeOnly', group: 'freeOnly', label: t('courses_catalog.price_free') })
    if (f.priceRange && !f.freeOnly) {
      list.push({
        key: 'priceRange',
        group: 'priceRange',
        label: t('courses_catalog.price_range', { min: f.priceRange[0], max: f.priceRange[1] }),
      })
    }
    ;[
      ['trainings', trainingOptions.value],
      ['entities', entityOptions.value],
      ['instructors', instructorOptions.value],
    ].forEach(([group, options]) => {
      f[group].forEach((id) => list.push({ key: `${group}:${id}`, group, value: id, label: labelOf(options, id) }))
    })
    return list
  })

  const activeCount = computed(() => chips.value.length)
  const hasActiveFilters = computed(() => activeCount.value > 0)

  const removeChip = (chip) => {
    const f = filters.value
    if (chip.group === 'search') f.search = ''
    else if (chip.group === 'freeOnly') f.freeOnly = false
    else if (chip.group === 'priceRange') f.priceRange = null
    else f[chip.group] = f[chip.group].filter((id) => id !== chip.value)
  }

  /** Limpa os filtros; a ordenação escolhida fica. */
  const resetFilters = () => {
    filters.value = { ...emptyFilters(), sort: filters.value.sort }
  }

  return {
    filters,
    isLoading,
    error,
    load,
    mainCourses,
    pagination,
    changePage,
    totalOffered: computed(() => offered.value.length),
    trainingOptions,
    entityOptions,
    instructorOptions,
    freeCount,
    priceBounds,
    priceStep,
    setPriceRange,
    priceActiveCount,
    clearPrice,
    sortOptions,
    chips,
    activeCount,
    hasActiveFilters,
    removeChip,
    resetFilters,
  }
}
