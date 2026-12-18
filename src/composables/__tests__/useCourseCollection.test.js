import { describe, it, expect, vi, beforeEach } from 'vitest'
import { useCourseCollection, COLLECTION_KINDS, POPULAR_RANGES } from '@/composables/useCourseCollection'

const t = (key, params) => (params ? `${key}:${JSON.stringify(params)}` : key)

const course = (id, price = 100, extra = {}) => ({ id, name: `Curso ${id}`, price, ...extra })
const page = (data, meta = {}) => ({
  data,
  meta: { current_page: 1, last_page: 1, per_page: 12, total: data.length, ...meta },
})

let deps

beforeEach(() => {
  window.scrollTo = vi.fn()
  deps = {
    courseService: { list: vi.fn(), show: vi.fn() },
    dashboardService: { getMostAcquiredCourses: vi.fn() },
    userCourseService: { listByUser: vi.fn().mockResolvedValue({ data: [] }) },
    authStore: { isAuthenticated: true, user: { id: 7 } },
    cartStore: { addItem: vi.fn() },
    wishlistStore: { fetchWishlist: vi.fn().mockResolvedValue() },
    toast: { success: vi.fn() },
    router: { push: vi.fn() },
    t,
  }
})

const make = (kind) => useCourseCollection({ kind, ...deps })

describe('constantes', () => {
  it('expõe os três tipos e os períodos aceitos pelo backend', () => {
    expect(COLLECTION_KINDS).toEqual(['popular', 'new', 'free'])
    expect(POPULAR_RANGES).toEqual(['day', 'week', 'month'])
  })
})

describe('estado inicial', () => {
  it('começa carregando, sem cursos nem erro', () => {
    const c = make('new')
    expect(c.loading.value).toBe(true)
    expect(c.courses.value).toEqual([])
    expect(c.error.value).toBeNull()
    expect(c.hasCourses.value).toBe(false)
    expect(c.timeRange.value).toBe('month')
  })
})

describe('new — mais recentes, paginado pelo servidor', () => {
  it('pede a lista ordenada por created_at DESC, 12 por página', async () => {
    deps.courseService.list.mockResolvedValue(page([course(1), course(2)], { total: 2 }))
    const c = make('new')
    await c.load()
    expect(deps.courseService.list).toHaveBeenCalledWith({
      orderColumn: 'created_at',
      orderDirection: 'DESC',
      page: 1,
      perPage: 12,
    })
    expect(c.courses.value).toHaveLength(2)
    expect(c.loading.value).toBe(false)
  })

  it('usa a paginação do servidor e pede a página escolhida', async () => {
    deps.courseService.list.mockResolvedValue(page([course(1)], { current_page: 1, last_page: 3, total: 30 }))
    const c = make('new')
    await c.load()
    expect(c.pagination.value).toMatchObject({ last_page: 3, total: 30 })
    expect(c.showPagination.value).toBe(true)
    await c.changePage(2)
    expect(deps.courseService.list).toHaveBeenLastCalledWith(expect.objectContaining({ page: 2 }))
    expect(window.scrollTo).toHaveBeenCalledWith({ top: 0, behavior: 'smooth' })
  })

  it('resposta sem data vira lista vazia', async () => {
    deps.courseService.list.mockResolvedValue({})
    const c = make('new')
    await c.load()
    expect(c.courses.value).toEqual([])
    expect(c.hasCourses.value).toBe(false)
  })
})

describe('free — preço zero, filtrado e paginado aqui', () => {
  it('pede ordenado por preço e mantém só os gratuitos (0, nulo ou "0.00")', async () => {
    deps.courseService.list.mockResolvedValue(
      page([course(1, 0), course(2, null), course(3, '0.00'), course(4, 50), course(5, 90)]),
    )
    const c = make('free')
    await c.load()
    expect(deps.courseService.list).toHaveBeenCalledWith({
      price: 0,
      orderColumn: 'price',
      orderDirection: 'ASC',
      page: 1,
      perPage: 100,
    })
    expect(c.courses.value.map((x) => x.id)).toEqual([1, 2, 3])
  })

  it('para de buscar páginas ao encontrar o primeiro curso pago', async () => {
    deps.courseService.list.mockResolvedValue(
      page([course(1, 0), course(2, 10)], { last_page: 5 }),
    )
    await make('free').load()
    expect(deps.courseService.list).toHaveBeenCalledTimes(1)
  })

  it('continua nas próximas páginas enquanto só vierem gratuitos', async () => {
    deps.courseService.list
      .mockResolvedValueOnce(page([course(1, 0), course(2, 0)], { current_page: 1, last_page: 2 }))
      .mockResolvedValueOnce(page([course(3, 0), course(4, 20)], { current_page: 2, last_page: 2 }))
    const c = make('free')
    await c.load()
    expect(deps.courseService.list).toHaveBeenCalledTimes(2)
    expect(c.courses.value.map((x) => x.id)).toEqual([1, 2, 3])
  })

  it('limita o número de páginas buscadas', async () => {
    deps.courseService.list.mockResolvedValue(page([course(1, 0)], { last_page: 99 }))
    await make('free').load()
    expect(deps.courseService.list).toHaveBeenCalledTimes(5)
  })

  it('pagina em memória, 12 por página, sem nova chamada ao servidor', async () => {
    deps.courseService.list.mockResolvedValue(page(Array.from({ length: 30 }, (_, i) => course(i + 1, 0))))
    const c = make('free')
    await c.load()
    expect(c.courses.value).toHaveLength(12)
    expect(c.pagination.value).toMatchObject({ current_page: 1, last_page: 3, total: 30 })
    await c.changePage(3)
    expect(c.courses.value.map((x) => x.id)).toEqual(Array.from({ length: 6 }, (_, i) => 25 + i))
    expect(c.pagination.value.current_page).toBe(3)
    expect(deps.courseService.list).toHaveBeenCalledTimes(1)
  })

  it('página fora do intervalo é ajustada', async () => {
    deps.courseService.list.mockResolvedValue(page([course(1, 0)]))
    const c = make('free')
    await c.load()
    await c.changePage(99)
    expect(c.pagination.value.current_page).toBe(1)
  })

  it('sem nenhum gratuito, lista vazia', async () => {
    deps.courseService.list.mockResolvedValue(page([course(1, 40)]))
    const c = make('free')
    await c.load()
    expect(c.hasCourses.value).toBe(false)
    expect(c.pagination.value.last_page).toBe(1)
  })
})

describe('popular — ranking por período', () => {
  const ranking = (...ids) => ({ data: ids.map((id, i) => ({ id, name: `Curso ${id}`, courses_acquired: 10 - i })) })

  it('busca o ranking do mês e os dados completos de cada curso, na ordem do ranking', async () => {
    deps.dashboardService.getMostAcquiredCourses.mockResolvedValue(ranking(3, 1))
    deps.courseService.show.mockImplementation(async (id) => ({ data: course(id) }))
    const c = make('popular')
    await c.load()
    expect(deps.dashboardService.getMostAcquiredCourses).toHaveBeenCalledWith('month', 24)
    expect(c.courses.value.map((x) => x.id)).toEqual([3, 1])
    expect(c.courses.value[0].courses_acquired).toBe(10)
    expect(c.pagination.value.last_page).toBe(1)
  })

  it('curso que não carrega (apagado) ou está inativo fica de fora', async () => {
    deps.dashboardService.getMostAcquiredCourses.mockResolvedValue(ranking(1, 2, 3))
    deps.courseService.show.mockImplementation(async (id) => {
      if (id === 2) throw new Error('404')
      return { data: course(id, 100, { is_active: id !== 3 }) }
    })
    const c = make('popular')
    await c.load()
    expect(c.courses.value.map((x) => x.id)).toEqual([1])
  })

  it('aceita o show devolvendo o curso direto, sem o envelope data', async () => {
    deps.dashboardService.getMostAcquiredCourses.mockResolvedValue(ranking(1))
    deps.courseService.show.mockResolvedValue(course(1))
    const c = make('popular')
    await c.load()
    expect(c.courses.value[0]).toMatchObject({ id: 1, courses_acquired: 10 })
  })

  it('ranking vazio vira lista vazia', async () => {
    deps.dashboardService.getMostAcquiredCourses.mockResolvedValue({ data: [] })
    const c = make('popular')
    await c.load()
    expect(c.hasCourses.value).toBe(false)
    expect(deps.courseService.show).not.toHaveBeenCalled()
  })

  it('setTimeRange recarrega com o período novo', async () => {
    deps.dashboardService.getMostAcquiredCourses.mockResolvedValue({ data: [] })
    const c = make('popular')
    await c.setTimeRange('week')
    expect(c.timeRange.value).toBe('week')
    expect(deps.dashboardService.getMostAcquiredCourses).toHaveBeenCalledWith('week', 24)
  })

  it('setTimeRange ignora período inválido ou o mesmo já selecionado', async () => {
    const c = make('popular')
    await c.setTimeRange('year')
    await c.setTimeRange('month')
    expect(c.timeRange.value).toBe('month')
    expect(deps.dashboardService.getMostAcquiredCourses).not.toHaveBeenCalled()
  })

  it('visitante vê o catálogo público, sem ranking', async () => {
    deps.authStore.isAuthenticated = false
    deps.courseService.list.mockResolvedValue(page([course(1), course(2)]))
    const c = make('popular')
    await c.load()
    expect(deps.dashboardService.getMostAcquiredCourses).not.toHaveBeenCalled()
    expect(deps.courseService.list).toHaveBeenCalledWith({ page: 1, perPage: 12 })
    expect(c.courses.value).toHaveLength(2)
  })
})

describe('erros', () => {
  it('mostra a mensagem do servidor e zera a lista', async () => {
    deps.courseService.list.mockRejectedValue({ response: { data: { message: 'Falhou no servidor' } } })
    const c = make('new')
    await c.load()
    expect(c.error.value).toBe('Falhou no servidor')
    expect(c.courses.value).toEqual([])
    expect(c.loading.value).toBe(false)
  })

  it('sem mensagem do servidor usa o texto padrão traduzido', async () => {
    deps.courseService.list.mockRejectedValue(new Error('rede'))
    const c = make('free')
    await c.load()
    expect(c.error.value).toBe('courses_collection.error_loading')
  })

  it('falha no ranking também vira erro de tela, sem lançar', async () => {
    deps.dashboardService.getMostAcquiredCourses.mockRejectedValue(new Error('500'))
    const c = make('popular')
    await expect(c.load()).resolves.toBeUndefined()
    expect(c.error.value).toBe('courses_collection.error_loading')
  })

  it('uma nova carga limpa o erro anterior', async () => {
    deps.courseService.list.mockRejectedValueOnce(new Error('x')).mockResolvedValueOnce(page([course(1)]))
    const c = make('new')
    await c.load()
    expect(c.error.value).not.toBeNull()
    await c.load()
    expect(c.error.value).toBeNull()
  })
})

describe('ações dos cards', () => {
  it('curso não comprado abre os detalhes públicos', () => {
    make('new').goToCourse(course(5))
    expect(deps.router.push).toHaveBeenCalledWith({ name: 'course-details', params: { id: 5 } })
  })

  it('curso já matriculado abre a página do próprio curso', async () => {
    deps.userCourseService.listByUser.mockResolvedValue({ data: [{ course_id: 5 }] })
    deps.courseService.list.mockResolvedValue(page([]))
    const c = make('new')
    await c.init()
    await Promise.resolve()
    c.goToCourse(course(5))
    expect(deps.router.push).toHaveBeenCalledWith({ name: 'my-course-details', params: { id: 5 } })
  })

  it('addToCart coloca no carrinho e avisa', () => {
    const c = make('new')
    c.addToCart(course(5))
    expect(deps.cartStore.addItem).toHaveBeenCalledWith(expect.objectContaining({ id: 5 }))
    expect(deps.toast.success).toHaveBeenCalledWith('courses_collection.added_to_cart:{"name":"Curso 5"}')
  })

  it('addToCart de curso já matriculado leva ao curso em vez de comprar de novo', async () => {
    deps.userCourseService.listByUser.mockResolvedValue({ data: [{ course_id: 5 }] })
    deps.courseService.list.mockResolvedValue(page([]))
    const c = make('new')
    await c.init()
    await Promise.resolve()
    c.addToCart(course(5))
    expect(deps.cartStore.addItem).not.toHaveBeenCalled()
    expect(deps.router.push).toHaveBeenCalledWith({ name: 'my-course-details', params: { id: 5 } })
  })
})

describe('init', () => {
  it('logado: carrega matrículas, lista de desejos e os cursos', async () => {
    deps.courseService.list.mockResolvedValue(page([course(1)]))
    const c = make('new')
    await c.init()
    expect(deps.userCourseService.listByUser).toHaveBeenCalledWith(7, { perPage: 500 })
    expect(deps.wishlistStore.fetchWishlist).toHaveBeenCalled()
    expect(c.courses.value).toHaveLength(1)
  })

  it('visitante não busca a lista de desejos', async () => {
    deps.authStore.isAuthenticated = false
    deps.authStore.user = null
    deps.courseService.list.mockResolvedValue(page([course(1)]))
    await make('new').init()
    expect(deps.wishlistStore.fetchWishlist).not.toHaveBeenCalled()
  })

  it('falha na lista de desejos não derruba a tela', async () => {
    deps.wishlistStore.fetchWishlist.mockRejectedValue(new Error('x'))
    deps.courseService.list.mockResolvedValue(page([course(1)]))
    const c = make('new')
    await c.init()
    expect(c.courses.value).toHaveLength(1)
  })
})
