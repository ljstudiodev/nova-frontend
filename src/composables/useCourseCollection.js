import { ref, computed } from 'vue'
import { useEnrolledCourseIds } from '@/composables/useEnrolledCourseIds'

/** Tipos de coleção do catálogo: as três telas /courses/popular, /courses/new e /courses/free. */
export const COLLECTION_KINDS = ['popular', 'new', 'free']

/** Períodos aceitos pelo backend em `GET /courses/most-acquired-courses` (TimeRange). */
export const POPULAR_RANGES = ['day', 'week', 'month']

const PER_PAGE = 12
const POPULAR_LIMIT = 24
// Cursos gratuitos: o backend ainda não filtra `price = 0` (o `when($dto->price)` do repositório
// trata 0 como "sem filtro"), então buscamos ordenado por preço e filtramos aqui.
const FREE_FETCH_SIZE = 100
const FREE_MAX_PAGES = 5

const isFree = (course) => !(Number(course?.price) > 0)

const noPagination = () => ({ current_page: 1, last_page: 1, per_page: PER_PAGE, total: 0 })

/**
 * useCourseCollection — dados e ações das telas de coleção do catálogo de cursos:
 *
 *  - popular: ranking de aquisições (`most-acquired-courses`) por período, com os dados
 *    completos de cada curso buscados em seguida (o ranking só traz id, nome e contagem);
 *  - new: `courses/list` ordenado por data de criação, paginado pelo servidor;
 *  - free: cursos de preço zero, paginados aqui.
 *
 * @param {Object}   deps
 * @param {'popular'|'new'|'free'} deps.kind
 * @param {Object}   deps.courseService      `list(filters)` e `show(id)`.
 * @param {Object}   deps.dashboardService   `getMostAcquiredCourses(timeRange, perPage)`.
 * @param {Object}   deps.authStore          `isAuthenticated`, `user`.
 * @param {Object}   deps.userCourseService  `listByUser(userId, params)`, para saber o que já foi comprado.
 * @param {Object}   deps.cartStore          `addItem(course)`.
 * @param {Object}   deps.wishlistStore      `fetchWishlist()`.
 * @param {Object}   deps.toast              `success(message)`.
 * @param {Object}   deps.router             Vue Router.
 * @param {Function} deps.t                  vue-i18n.
 */
export function useCourseCollection({
  kind,
  courseService,
  dashboardService,
  authStore,
  userCourseService,
  cartStore,
  wishlistStore,
  toast,
  router,
  t,
}) {
  const courses = ref([])
  const loading = ref(true)
  const error = ref(null)
  const pagination = ref(noPagination())
  const timeRange = ref('month')

  // Lista completa dos gratuitos, buscada uma vez e paginada em memória.
  let freeCourses = null

  const { isEnrolled, ensureLoaded: loadEnrolled } = useEnrolledCourseIds({
    authStore,
    userCourseService,
  })

  const hasCourses = computed(() => courses.value.length > 0)
  const showPagination = computed(() => pagination.value.last_page > 1)

  // ─── Carregamento por tipo ────────────────────────────────────────────────
  const loadNew = async (page) => {
    const response = await courseService.list({
      orderColumn: 'created_at',
      orderDirection: 'DESC',
      page,
      perPage: PER_PAGE,
    })
    courses.value = response.data ?? []
    pagination.value = { ...noPagination(), ...(response.meta ?? {}) }
  }

  const fetchFree = async () => {
    const found = []
    for (let page = 1; page <= FREE_MAX_PAGES; page += 1) {
      const response = await courseService.list({
        price: 0,
        orderColumn: 'price',
        orderDirection: 'ASC',
        page,
        perPage: FREE_FETCH_SIZE,
      })
      const items = response.data ?? []
      found.push(...items.filter(isFree))
      // Ordenado por preço: passou de um curso pago, os gratuitos acabaram.
      if (items.some((course) => !isFree(course)) || page >= (response.meta?.last_page ?? 1)) break
    }
    return found
  }

  const showFreePage = (page) => {
    const total = freeCourses.length
    const lastPage = Math.max(Math.ceil(total / PER_PAGE), 1)
    const current = Math.min(Math.max(page, 1), lastPage)
    courses.value = freeCourses.slice((current - 1) * PER_PAGE, current * PER_PAGE)
    pagination.value = { current_page: current, last_page: lastPage, per_page: PER_PAGE, total }
  }

  const loadFree = async (page) => {
    if (!freeCourses) freeCourses = await fetchFree()
    showFreePage(page)
  }

  const loadPopular = async () => {
    // O ranking exige login. Visitante vê o catálogo público como está, sem ordenação por popularidade.
    if (!authStore.isAuthenticated) {
      const response = await courseService.list({ page: 1, perPage: PER_PAGE })
      courses.value = response.data ?? []
      pagination.value = noPagination()
      return
    }

    const ranking = await dashboardService.getMostAcquiredCourses(timeRange.value, POPULAR_LIMIT)
    const entries = ranking.data ?? []
    const details = await Promise.allSettled(entries.map((entry) => courseService.show(entry.id)))

    // O ranking não olha se o curso está ativo ou foi apagado: o que não carrega, ou está inativo, fica de fora.
    courses.value = details
      .map((result, index) =>
        result.status === 'fulfilled'
          ? { ...(result.value?.data ?? result.value), courses_acquired: entries[index].courses_acquired }
          : null,
      )
      .filter((course) => course && course.is_active !== false)
    pagination.value = noPagination()
  }

  const load = async (page = 1) => {
    loading.value = true
    error.value = null
    try {
      if (kind === 'new') await loadNew(page)
      else if (kind === 'free') await loadFree(page)
      else await loadPopular()
    } catch (err) {
      courses.value = []
      pagination.value = noPagination()
      error.value = err?.response?.data?.message || t('courses_collection.error_loading')
    } finally {
      loading.value = false
    }
  }

  // ─── Ações ────────────────────────────────────────────────────────────────
  const changePage = async (page) => {
    await load(page)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const setTimeRange = async (range) => {
    if (!POPULAR_RANGES.includes(range) || range === timeRange.value) return
    timeRange.value = range
    await load()
  }

  // Já matriculado → direto para a página do próprio curso, nunca de volta para a vitrine.
  const goToCourse = (course) =>
    isEnrolled(course.id)
      ? router.push({ name: 'my-course-details', params: { id: course.id } })
      : router.push({ name: 'course-details', params: { id: course.id } })

  const addToCart = (course) => {
    if (isEnrolled(course.id)) return goToCourse(course)
    cartStore.addItem(course)
    toast.success(t('courses_collection.added_to_cart', { name: course.name }))
  }

  /** Para chamar quando a tela monta. */
  const init = async () => {
    loadEnrolled()
    if (authStore.isAuthenticated) wishlistStore.fetchWishlist().catch(() => {})
    await load()
  }

  return {
    courses,
    loading,
    error,
    pagination,
    timeRange,
    hasCourses,
    showPagination,
    init,
    load,
    changePage,
    setTimeRange,
    isEnrolled,
    goToCourse,
    addToCart,
  }
}
