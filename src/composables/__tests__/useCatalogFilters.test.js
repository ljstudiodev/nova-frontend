import { describe, it, expect, vi, beforeEach } from 'vitest'
import { nextTick } from 'vue'
import { useCatalogFilters } from '../useCatalogFilters'

vi.mock('@/lib/logger', () => ({ default: { error: vi.fn(), warn: vi.fn() } }))
vi.stubGlobal('scrollTo', vi.fn())

const t = (key) => key

const course = (id, name, extra = {}) => ({
  id,
  name,
  price: 0,
  training: { id: 10, name: 'Programa B', entity: { id: 100, name: 'Beta Corp' } },
  instructor: { id: 1000, name: 'Ana Souza' },
  ...extra,
})

const CATALOG = [
  course(1, 'Redes básicas', { price: 50 }),
  course(2, 'Árvores e grafos', { price: 120, training: { id: 11, name: 'Programa A', entity: { id: 101, name: 'Alfa Corp' } }, instructor: { id: 1001, name: 'Bruno Lima' } }),
  course(3, 'Vue avançado', { price: 0, training: { id: 11, name: 'Programa A', entity: { id: 101, name: 'Alfa Corp' } }, instructor: { id: 1001, name: 'Bruno Lima' } }),
  course(4, 'Fibra óptica', { price: 300, description: 'Instalação e testes' }),
]

const make = async ({ data = CATALOG, owned = [] } = {}) => {
  const courseService = { list: vi.fn().mockResolvedValue({ data, meta: { last_page: 1 } }) }
  const catalog = useCatalogFilters({ courseService, t, isOwned: (id) => owned.includes(id) })
  await catalog.load()
  return { ...catalog, courseService }
}

const ids = (list) => list.map((c) => c.id)

beforeEach(() => vi.clearAllMocks())

describe('useCatalogFilters — carga', () => {
  it('carrega o catálogo e mostra tudo, de A a Z', async () => {
    const { mainCourses, isLoading } = await make()
    expect(isLoading.value).toBe(false)
    expect(ids(mainCourses.value)).toEqual([2, 4, 1, 3])
  })

  it('percorre todas as páginas da API', async () => {
    const courseService = {
      list: vi
        .fn()
        .mockResolvedValueOnce({ data: [CATALOG[0]], meta: { last_page: 2 } })
        .mockResolvedValueOnce({ data: [CATALOG[1]], meta: { last_page: 2 } }),
    }
    const catalog = useCatalogFilters({ courseService, t })
    await catalog.load()
    expect(courseService.list).toHaveBeenCalledTimes(2)
    expect(catalog.pagination.value.total).toBe(2)
  })

  it('resposta sem meta é uma página só', async () => {
    const courseService = { list: vi.fn().mockResolvedValue({ data: [CATALOG[0]] }) }
    const catalog = useCatalogFilters({ courseService, t })
    await catalog.load()
    expect(courseService.list).toHaveBeenCalledTimes(1)
  })

  it('erro da API vira mensagem, sem lançar', async () => {
    const courseService = { list: vi.fn().mockRejectedValue({ response: { data: { message: 'Falhou' } } }) }
    const catalog = useCatalogFilters({ courseService, t })
    await catalog.load()
    expect(catalog.error.value).toBe('Falhou')
    expect(catalog.isLoading.value).toBe(false)
  })

  it('erro sem mensagem usa o texto padrão', async () => {
    const courseService = { list: vi.fn().mockRejectedValue(new Error('x')) }
    const catalog = useCatalogFilters({ courseService, t })
    await catalog.load()
    expect(catalog.error.value).toBe('courses_catalog.error_loading')
  })

  it('cursos que o usuário já tem não são oferecidos', async () => {
    const { mainCourses, totalOffered } = await make({ owned: [1, 2] })
    expect(ids(mainCourses.value)).toEqual([4, 3])
    expect(totalOffered.value).toBe(2)
  })
})

describe('useCatalogFilters — filtros', () => {
  it('busca por nome, sem depender de acento nem de maiúsculas', async () => {
    const { filters, mainCourses } = await make()
    filters.value.search = 'ARVORES'
    expect(ids(mainCourses.value)).toEqual([2])
  })

  it('a busca também acha pela descrição, categoria, entidade e instrutor', async () => {
    const { filters, mainCourses } = await make()
    filters.value.search = 'instalacao'
    expect(ids(mainCourses.value)).toEqual([4])
    filters.value.search = 'alfa corp'
    expect(ids(mainCourses.value)).toEqual([2, 3])
    filters.value.search = 'bruno'
    expect(ids(mainCourses.value)).toEqual([2, 3])
  })

  it('só gratuitos', async () => {
    const { filters, mainCourses } = await make()
    filters.value.freeOnly = true
    expect(ids(mainCourses.value)).toEqual([3])
  })

  it('faixa de preço, com os dois extremos incluídos', async () => {
    const { filters, mainCourses } = await make()
    filters.value.priceRange = [50, 120]
    expect(ids(mainCourses.value)).toEqual([2, 1])
    filters.value.priceRange = [0, 50]
    expect(ids(mainCourses.value)).toEqual([1, 3])
  })

  it('"só gratuitos" vale mais que a faixa', async () => {
    const { filters, mainCourses } = await make()
    filters.value.freeOnly = true
    filters.value.priceRange = [100, 300]
    expect(ids(mainCourses.value)).toEqual([3])
  })

  it('categoria, entidade e instrutor aceitam várias escolhas (OU dentro do grupo)', async () => {
    const { filters, mainCourses } = await make()
    filters.value.trainings = [10, 11]
    expect(mainCourses.value).toHaveLength(4)
    filters.value.trainings = [11]
    expect(ids(mainCourses.value)).toEqual([2, 3])
    filters.value.entities = [101]
    filters.value.instructors = [1001]
    expect(ids(mainCourses.value)).toEqual([2, 3])
  })

  it('grupos diferentes se combinam (E entre grupos)', async () => {
    const { filters, mainCourses } = await make()
    filters.value.trainings = [11]
    filters.value.freeOnly = true
    expect(ids(mainCourses.value)).toEqual([3])
  })

  it('curso sem categoria, entidade ou instrutor some quando o grupo é filtrado', async () => {
    const { filters, mainCourses } = await make({ data: [course(1, 'A', { training: null, instructor: null })] })
    expect(mainCourses.value).toHaveLength(1)
    filters.value.trainings = [10]
    expect(mainCourses.value).toHaveLength(0)
    filters.value.trainings = []
    filters.value.instructors = [1000]
    expect(mainCourses.value).toHaveLength(0)
  })
})

describe('useCatalogFilters — ordenação', () => {
  it.each([
    ['name_desc', [3, 1, 4, 2]],
    ['price_asc', [3, 1, 2, 4]],
    ['price_desc', [4, 2, 1, 3]],
    ['name_asc', [2, 4, 1, 3]],
    ['desconhecida', [2, 4, 1, 3]],
  ])('ordena por %s', async (sort, expected) => {
    const { filters, mainCourses } = await make()
    filters.value.sort = sort
    expect(ids(mainCourses.value)).toEqual(expected)
  })

  it('lista as opções de ordenação', async () => {
    expect((await make()).sortOptions.value.map((o) => o.value)).toEqual([
      'name_asc',
      'name_desc',
      'price_asc',
      'price_desc',
    ])
  })
})

describe('useCatalogFilters — opções e contagens', () => {
  it('conta os cursos de cada categoria, entidade e instrutor, do maior para o menor', async () => {
    const { trainingOptions, entityOptions, instructorOptions } = await make()
    expect(trainingOptions.value.map((o) => [o.label, o.count])).toEqual([['Programa A', 2], ['Programa B', 2]])
    expect(entityOptions.value.map((o) => o.label)).toEqual(['Alfa Corp', 'Beta Corp'])
    expect(instructorOptions.value.map((o) => o.value)).toEqual([1000, 1001])
  })

  it('a contagem de um grupo ignora o filtro do próprio grupo', async () => {
    const { filters, trainingOptions } = await make()
    filters.value.trainings = [11]
    expect(trainingOptions.value.find((o) => o.value === 10).count).toBe(2)
  })

  it('a contagem de um grupo respeita os filtros dos outros grupos', async () => {
    const { filters, trainingOptions } = await make()
    filters.value.freeOnly = true
    expect(trainingOptions.value.map((o) => [o.value, o.count])).toEqual([[11, 1], [10, 0]])
  })

  it('opção sem nenhum curso continua na lista, com 0, no fim', async () => {
    const { filters, entityOptions } = await make()
    filters.value.trainings = [11]
    expect(entityOptions.value.map((o) => [o.label, o.count])).toEqual([['Alfa Corp', 2], ['Beta Corp', 0]])
  })

  it('a opção escolhida continua na lista mesmo com zero cursos', async () => {
    const { filters, trainingOptions } = await make()
    filters.value.trainings = [10]
    filters.value.freeOnly = true
    expect(trainingOptions.value.find((o) => o.value === 10).count).toBe(0)
  })

  it('opção escolhida que não existe mais no catálogo é ignorada', async () => {
    const { filters, trainingOptions } = await make()
    filters.value.trainings = [999]
    expect(trainingOptions.value.some((o) => o.value === 999)).toBe(false)
  })

  it('o interruptor de gratuitos mostra quantos há com os outros filtros', async () => {
    const { filters, freeCount } = await make()
    expect(freeCount.value).toBe(1)
    filters.value.trainings = [10]
    expect(freeCount.value).toBe(0)
  })

  it('os limites da faixa vão de 0 ao curso mais caro, arredondado para cima', async () => {
    const { priceBounds, priceStep } = await make()
    expect(priceBounds.value).toEqual({ min: 0, max: 300 })
    expect(priceStep.value).toBe(5)
  })

  it.each([
    [[{ price: 40 }], { min: 0, max: 40 }, 1],
    [[{ price: 1500 }], { min: 0, max: 1500 }, 10],
    [[{ price: 0 }], { min: 0, max: 0 }, 1],
    [[], { min: 0, max: 0 }, 1],
  ])('limites e passo para preços %j', async (prices, bounds, step) => {
    const { priceBounds, priceStep } = await make({ data: prices.map((p, i) => course(i + 1, 'C' + i, p)) })
    expect(priceBounds.value).toEqual(bounds)
    expect(priceStep.value).toBe(step)
  })

  it('setPriceRange guarda a faixa e corrige a ordem e os limites', async () => {
    const { filters, setPriceRange } = await make()
    setPriceRange(120, 50)
    expect(filters.value.priceRange).toEqual([50, 120])
    setPriceRange(-10, 120)
    expect(filters.value.priceRange).toEqual([0, 120])
    setPriceRange(50, 9999)
    expect(filters.value.priceRange).toEqual([50, 300])
  })

  it('faixa que cobre tudo é o mesmo que sem filtro', async () => {
    const { filters, setPriceRange } = await make()
    setPriceRange(50, 100)
    setPriceRange(0, 300)
    expect(filters.value.priceRange).toBeNull()
  })
})

describe('useCatalogFilters — paginação', () => {
  const many = Array.from({ length: 30 }, (_, i) => course(i + 1, `Curso ${String(i + 1).padStart(2, '0')}`))

  it('mostra 12 por página', async () => {
    const { mainCourses, pagination } = await make({ data: many })
    expect(mainCourses.value).toHaveLength(12)
    expect(pagination.value).toEqual({ current_page: 1, last_page: 3, per_page: 12, total: 30 })
  })

  it('troca de página e sobe a tela', async () => {
    const { changePage, mainCourses, pagination } = await make({ data: many })
    changePage(3)
    expect(pagination.value.current_page).toBe(3)
    expect(mainCourses.value).toHaveLength(6)
    expect(window.scrollTo).toHaveBeenCalledWith({ top: 0, behavior: 'smooth' })
  })

  it('página fora do limite é corrigida', async () => {
    const { changePage, pagination } = await make({ data: many })
    changePage(99)
    expect(pagination.value.current_page).toBe(3)
    changePage(-4)
    expect(pagination.value.current_page).toBe(1)
  })

  it('mudar um filtro volta para a primeira página', async () => {
    const { changePage, filters, pagination } = await make({ data: many })
    changePage(2)
    filters.value.search = 'curso'
    await nextTick()
    expect(pagination.value.current_page).toBe(1)
  })

  it('catálogo vazio tem uma página só', async () => {
    const { pagination } = await make({ data: [] })
    expect(pagination.value).toMatchObject({ last_page: 1, total: 0 })
  })
})

describe('useCatalogFilters — filtros aplicados', () => {
  it('sem filtro, não há chips nem contador', async () => {
    const { chips, activeCount, hasActiveFilters } = await make()
    expect(chips.value).toEqual([])
    expect(activeCount.value).toBe(0)
    expect(hasActiveFilters.value).toBe(false)
  })

  it('cada filtro vira um chip com o nome certo', async () => {
    const { filters, chips, activeCount } = await make()
    filters.value.search = '  rede '
    filters.value.freeOnly = true
    filters.value.trainings = [11]
    filters.value.entities = [100]
    filters.value.instructors = [1001]
    expect(chips.value.map((c) => c.label)).toEqual([
      '“rede”',
      'courses_catalog.price_free',
      'Programa A',
      'Beta Corp',
      'Bruno Lima',
    ])
    expect(activeCount.value).toBe(5)
  })

  it('a faixa de preço vira um chip (e some se só gratuitos estiver ligado)', async () => {
    const { filters, chips } = await make()
    filters.value.priceRange = [50, 120]
    expect(chips.value.map((c) => c.key)).toEqual(['priceRange'])
    filters.value.freeOnly = true
    expect(chips.value.map((c) => c.key)).toEqual(['freeOnly'])
  })

  it('busca só com espaços não conta como filtro', async () => {
    const { filters, hasActiveFilters } = await make()
    filters.value.search = '   '
    expect(hasActiveFilters.value).toBe(false)
  })

  it('remover um chip tira só aquele filtro', async () => {
    const { filters, chips, removeChip } = await make()
    filters.value.search = 'a'
    filters.value.priceRange = [50, 120]
    filters.value.trainings = [10, 11]
    removeChip(chips.value.find((c) => c.group === 'search'))
    removeChip(chips.value.find((c) => c.group === 'priceRange'))
    removeChip(chips.value.find((c) => c.value === 10))
    expect(filters.value.search).toBe('')
    expect(filters.value.priceRange).toBeNull()
    expect(filters.value.trainings).toEqual([11])
    filters.value.freeOnly = true
    removeChip(chips.value.find((c) => c.group === 'freeOnly'))
    expect(filters.value.freeOnly).toBe(false)
  })

  it('limpar tira os filtros e mantém a ordenação', async () => {
    const { filters, resetFilters } = await make()
    filters.value.sort = 'price_desc'
    filters.value.search = 'a'
    filters.value.entities = [100]
    resetFilters()
    expect(filters.value).toEqual({
      search: '',
      sort: 'price_desc',
      freeOnly: false,
      priceRange: null,
      trainings: [],
      entities: [],
      instructors: [],
    })
  })
})
