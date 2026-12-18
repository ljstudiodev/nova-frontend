import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

vi.mock('@/services/examAttempt.service', () => ({
  default: { show: vi.fn() },
}))

import examAttemptService from '@/services/examAttempt.service'
import { useExamResult } from '../useExamResult'

const makeRoute = (query = {}) => ({ query })
const makeRouter = () => ({ push: vi.fn() })

function make(overrides = {}) {
  return useExamResult({
    route: overrides.route ?? makeRoute(),
    router: overrides.router ?? makeRouter(),
  })
}

let historyStateSpy

beforeEach(() => {
  vi.clearAllMocks()
  historyStateSpy = vi.spyOn(window.history, 'state', 'get').mockReturnValue(null)
})

afterEach(() => {
  historyStateSpy.mockRestore()
})

describe('useExamResult — estado inicial', () => {
  it('começa com isLoading true e sem resultado', () => {
    const { isLoading, result } = make()
    expect(isLoading.value).toBe(true)
    expect(result.value).toBeNull()
  })
})

describe('useExamResult — caminho rápido (router state)', () => {
  it('usa o resultado de window.history.state sem chamar a API', async () => {
    historyStateSpy.mockReturnValue({ result: { score: 90, passed: true } })
    const { loadResult, result, isLoading } = make()
    await loadResult()
    expect(result.value).toEqual({ score: 90, passed: true })
    expect(isLoading.value).toBe(false)
    expect(examAttemptService.show).not.toHaveBeenCalled()
  })
})

describe('useExamResult — fallback via API (state ausente)', () => {
  it('busca o resultado via examAttemptService.show usando attemptId da query', async () => {
    examAttemptService.show.mockResolvedValue({
      data: {
        score: 85,
        passed: true,
        attempt_number: 2,
        exam: { name: 'Prova Final', passing_score: 70, max_attempts: 3, node_id: null, course: { name: 'Curso X' } },
      },
    })
    const route = makeRoute({ attemptId: '55' })
    const { loadResult, result, isLoading } = make({ route })
    await loadResult()
    expect(examAttemptService.show).toHaveBeenCalledWith('55')
    expect(result.value).toEqual({
      score: 85,
      passed: true,
      examName: 'Prova Final',
      passingScore: 70,
      isNodeExam: false,
      courseName: 'Curso X',
      attemptNumber: 2,
      maxAttempts: 3,
    })
    expect(isLoading.value).toBe(false)
  })

  it('identifica prova de módulo pelo node_id da prova', async () => {
    examAttemptService.show.mockResolvedValue({
      data: { score: 50, passed: false, attempt_number: 1, exam: { name: 'Prova do módulo', node_id: 7 } },
    })
    const { loadResult, result } = make({ route: makeRoute({ attemptId: '1' }) })
    await loadResult()
    expect(result.value.isNodeExam).toBe(true)
  })

  it('redireciona para my-courses se não houver attemptId nem state', async () => {
    const router = makeRouter()
    const { loadResult, result } = make({ route: makeRoute(), router })
    await loadResult()
    expect(router.push).toHaveBeenCalledWith({ name: 'my-courses' })
    expect(result.value).toBeNull()
    expect(examAttemptService.show).not.toHaveBeenCalled()
  })

  it('redireciona para my-courses se a busca pela API falhar', async () => {
    examAttemptService.show.mockRejectedValue(new Error('not found'))
    const router = makeRouter()
    const route = makeRoute({ attemptId: '999' })
    const { loadResult } = make({ route, router })
    await loadResult()
    expect(router.push).toHaveBeenCalledWith({ name: 'my-courses' })
  })
})
