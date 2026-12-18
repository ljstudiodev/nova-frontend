import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { useHeaderSearch } from '../useHeaderSearch'

vi.mock('@/services/course.service', () => ({
  default: { list: vi.fn() },
}))
vi.mock('@/services/dashboard.service', () => ({
  default: { getMostAcquiredCourses: vi.fn() },
}))

import courseService from '@/services/course.service'
import dashboardService from '@/services/dashboard.service'

beforeEach(() => {
  vi.clearAllMocks()
  vi.useFakeTimers()
})

afterEach(() => {
  vi.useRealTimers()
})

// ─── estado inicial ────────────────────────────────────────────────────────

describe('useHeaderSearch — estado inicial', () => {
  it('suggestions inicia vazio', () => {
    expect(useHeaderSearch().suggestions.value).toEqual([])
  })

  it('isLoadingSuggestions inicia como false', () => {
    expect(useHeaderSearch().isLoadingSuggestions.value).toBe(false)
  })
})

// ─── handleFocus ───────────────────────────────────────────────────────────

describe('useHeaderSearch — handleFocus', () => {
  it('busca cursos populares quando o campo está vazio', async () => {
    dashboardService.getMostAcquiredCourses.mockResolvedValue({ data: [{ id: 1 }] })
    const { handleFocus, suggestions } = useHeaderSearch()

    await handleFocus('')

    expect(dashboardService.getMostAcquiredCourses).toHaveBeenCalledWith('month', 5)
    expect(courseService.list).not.toHaveBeenCalled()
    expect(suggestions.value).toEqual([{ id: 1 }])
  })

  it('busca cursos que combinam quando já há texto digitado', async () => {
    courseService.list.mockResolvedValue({ data: [{ id: 2 }] })
    const { handleFocus, suggestions } = useHeaderSearch()

    await handleFocus('vue')

    expect(courseService.list).toHaveBeenCalledWith({ name: 'vue', per_page: 5 })
    expect(dashboardService.getMostAcquiredCourses).not.toHaveBeenCalled()
    expect(suggestions.value).toEqual([{ id: 2 }])
  })

  it('trata termo só com espaços como vazio (mostra populares)', async () => {
    dashboardService.getMostAcquiredCourses.mockResolvedValue({ data: [] })
    const { handleFocus } = useHeaderSearch()

    await handleFocus('   ')

    expect(dashboardService.getMostAcquiredCourses).toHaveBeenCalled()
    expect(courseService.list).not.toHaveBeenCalled()
  })
})

// ─── handleInput (debounce) ──────────────────────────────────────────────

describe('useHeaderSearch — handleInput', () => {
  it('não chama a API antes do debounce', () => {
    const { handleInput } = useHeaderSearch()
    handleInput('vue')
    expect(courseService.list).not.toHaveBeenCalled()
  })

  it('chama a API depois do debounce', async () => {
    courseService.list.mockResolvedValue({ data: [] })
    const { handleInput } = useHeaderSearch()
    handleInput('vue')

    await vi.advanceTimersByTimeAsync(300)

    expect(courseService.list).toHaveBeenCalledWith({ name: 'vue', per_page: 5 })
  })

  it('só a última chamada dentro da janela de debounce dispara a busca', async () => {
    courseService.list.mockResolvedValue({ data: [] })
    const { handleInput } = useHeaderSearch()

    handleInput('v')
    handleInput('vu')
    handleInput('vue')

    await vi.advanceTimersByTimeAsync(300)

    expect(courseService.list).toHaveBeenCalledTimes(1)
    expect(courseService.list).toHaveBeenCalledWith({ name: 'vue', per_page: 5 })
  })
})

// ─── erros ─────────────────────────────────────────────────────────────────

describe('useHeaderSearch — erros', () => {
  it('zera suggestions e não lança quando a API falha (ex.: 401 de visitante)', async () => {
    courseService.list.mockRejectedValue({ response: { status: 401 } })
    const { handleFocus, suggestions } = useHeaderSearch()

    await expect(handleFocus('vue')).resolves.toBeUndefined()
    expect(suggestions.value).toEqual([])
  })

  it('isLoadingSuggestions volta a false depois de um erro', async () => {
    courseService.list.mockRejectedValue(new Error('network'))
    const { handleFocus, isLoadingSuggestions } = useHeaderSearch()

    await handleFocus('vue')

    expect(isLoadingSuggestions.value).toBe(false)
  })
})

// ─── condição de corrida ───────────────────────────────────────────────────

describe('useHeaderSearch — respostas fora de ordem', () => {
  it('ignora uma resposta antiga que chega depois de uma busca mais nova', async () => {
    let resolveFirst
    courseService.list
      .mockImplementationOnce(() => new Promise((resolve) => { resolveFirst = resolve }))
      .mockResolvedValueOnce({ data: [{ id: 99 }] })

    const { handleFocus, suggestions } = useHeaderSearch()

    const firstCall = handleFocus('a')
    const secondCall = handleFocus('b')

    await secondCall
    expect(suggestions.value).toEqual([{ id: 99 }])

    resolveFirst({ data: [{ id: 1 }] })
    await firstCall

    // a resposta da primeira busca (mais antiga) não deve sobrescrever a segunda
    expect(suggestions.value).toEqual([{ id: 99 }])
  })
})

// ─── clearSuggestions ──────────────────────────────────────────────────────

describe('useHeaderSearch — clearSuggestions', () => {
  it('zera suggestions imediatamente', async () => {
    courseService.list.mockResolvedValue({ data: [{ id: 1 }] })
    const { handleFocus, suggestions, clearSuggestions } = useHeaderSearch()
    await handleFocus('vue')
    expect(suggestions.value).toHaveLength(1)

    clearSuggestions()
    expect(suggestions.value).toEqual([])
  })

  it('cancela uma busca debounced pendente', async () => {
    const { handleInput, clearSuggestions } = useHeaderSearch()
    handleInput('vue')
    clearSuggestions()

    await vi.advanceTimersByTimeAsync(300)

    expect(courseService.list).not.toHaveBeenCalled()
  })
})
