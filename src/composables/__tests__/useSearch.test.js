import { describe, it, expect, vi, beforeEach } from 'vitest'
import { ref } from 'vue'
import { useSearch } from '../useSearch'

vi.mock('@/services/course.service', () => ({
  default: { list: vi.fn() },
}))
import courseService from '@/services/course.service'

function make(initialQuery = '') {
  const query = ref(initialQuery)
  return { ...useSearch({ query }), query }
}

beforeEach(() => vi.clearAllMocks())

// ─── estado inicial ────────────────────────────────────────────────────────

describe('useSearch — estado inicial', () => {
  it('results inicia vazio', () => {
    expect(make().results.value).toEqual([])
  })

  it('isLoading inicia como false', () => {
    expect(make().isLoading.value).toBe(false)
  })

  it('pagination inicia com valores padrão', () => {
    expect(make().pagination.value).toEqual({
      current_page: 1,
      last_page: 1,
      per_page: 12,
      total: 0,
    })
  })
})

// ─── search ────────────────────────────────────────────────────────────────

describe('useSearch — search', () => {
  it('não chama a API quando o termo é vazio', async () => {
    const { search } = make('')
    await search()
    expect(courseService.list).not.toHaveBeenCalled()
  })

  it('não chama a API quando o termo é só espaços', async () => {
    const { search } = make('   ')
    await search()
    expect(courseService.list).not.toHaveBeenCalled()
  })

  it('chama courseService.list com name, page e per_page', async () => {
    courseService.list.mockResolvedValue({ data: [] })
    const { search } = make('vue')
    await search()
    expect(courseService.list).toHaveBeenCalledWith({ name: 'vue', page: 1, per_page: 12 })
  })

  it('usa a página passada como argumento', async () => {
    courseService.list.mockResolvedValue({ data: [] })
    const { search } = make('vue')
    await search(3)
    expect(courseService.list).toHaveBeenCalledWith({ name: 'vue', page: 3, per_page: 12 })
  })

  it('popula results com response.data em caso de sucesso', async () => {
    courseService.list.mockResolvedValue({ data: [{ id: 1 }, { id: 2 }] })
    const { search, results } = make('vue')
    await search()
    expect(results.value).toHaveLength(2)
  })

  it('popula pagination a partir de response.meta', async () => {
    courseService.list.mockResolvedValue({
      data: [],
      meta: { current_page: 2, last_page: 5, per_page: 12, total: 50 },
    })
    const { search, pagination } = make('vue')
    await search()
    expect(pagination.value).toEqual({ current_page: 2, last_page: 5, per_page: 12, total: 50 })
  })

  it('zera results e mantém erro quando a API falha', async () => {
    courseService.list.mockRejectedValue({ response: { data: { message: 'Falhou' } } })
    const { search, results, hasError } = make('vue')
    await search()
    expect(results.value).toEqual([])
    expect(hasError.value).toBe('Falhou')
  })

  it('usa mensagem padrão de erro quando a API não retorna message', async () => {
    courseService.list.mockRejectedValue(new Error('network'))
    const { search, hasError } = make('vue')
    await search()
    expect(hasError.value).toBe('Erro ao buscar cursos')
  })

  it('reseta results e pagination quando o termo fica vazio após uma busca', async () => {
    courseService.list.mockResolvedValue({ data: [{ id: 1 }] })
    const { search, results, query, pagination } = make('vue')
    await search()
    expect(results.value).toHaveLength(1)

    query.value = ''
    await search()
    expect(results.value).toEqual([])
    expect(pagination.value.total).toBe(0)
  })

  it('isLoading fica true durante a busca e false ao final', async () => {
    let resolvePromise
    courseService.list.mockReturnValue(new Promise((resolve) => { resolvePromise = resolve }))
    const { search, isLoading } = make('vue')

    const promise = search()
    expect(isLoading.value).toBe(true)

    resolvePromise({ data: [] })
    await promise
    expect(isLoading.value).toBe(false)
  })
})

// ─── changePage ────────────────────────────────────────────────────────────

describe('useSearch — changePage', () => {
  it('chama search com a página informada', async () => {
    courseService.list.mockResolvedValue({ data: [] })
    const { changePage } = make('vue')
    await changePage(4)
    expect(courseService.list).toHaveBeenCalledWith({ name: 'vue', page: 4, per_page: 12 })
  })
})
