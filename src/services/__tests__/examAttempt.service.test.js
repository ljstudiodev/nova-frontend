import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/lib/axios', () => ({
  default: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() },
}))

import api from '@/lib/axios'
import examAttemptService from '@/services/examAttempt.service'

beforeEach(() => vi.clearAllMocks())

describe('examAttemptService.create', () => {
  it('chama POST /exam-attempts/create com os dados', async () => {
    api.post.mockResolvedValue({ data: { id: 1, score: 80 } })
    const data = { user_id: 1, exam_id: 2, attempt_number: 1, score: 80, passed: true, answers: '{}', started_at: '2026-01-01', completed_at: '2026-01-01' }
    const result = await examAttemptService.create(data)
    expect(api.post).toHaveBeenCalledWith('/exam-attempts/create', data)
    expect(result).toEqual({ id: 1, score: 80 })
  })

  it('propaga erro de rede', async () => {
    api.post.mockRejectedValue(new Error('network'))
    await expect(examAttemptService.create({})).rejects.toThrow('network')
  })
})

describe('examAttemptService.listByExam', () => {
  it('chama GET /exam-attempts/list com exam_id', async () => {
    api.get.mockResolvedValue({ data: [] })
    await examAttemptService.listByExam(5)
    expect(api.get).toHaveBeenCalledWith('/exam-attempts/list', { params: { exam_id: 5, perPage: 'all' } })
  })
})

describe('examAttemptService.listByUser', () => {
  it('chama GET /exam-attempts/list com user_id', async () => {
    api.get.mockResolvedValue({ data: [] })
    await examAttemptService.listByUser(3)
    expect(api.get).toHaveBeenCalledWith('/exam-attempts/list', { params: { user_id: 3 } })
  })

  it('mescla params extras (paginação/ordenação) com user_id', async () => {
    api.get.mockResolvedValue({ data: [] })
    await examAttemptService.listByUser(3, { page: 2, perPage: 10, orderColumn: 'completed_at', orderDirection: 'DESC' })
    expect(api.get).toHaveBeenCalledWith('/exam-attempts/list', {
      params: { user_id: 3, page: 2, perPage: 10, orderColumn: 'completed_at', orderDirection: 'DESC' },
    })
  })
})

describe('examAttemptService.show', () => {
  it('chama GET /exam-attempts/:id', async () => {
    api.get.mockResolvedValue({ data: { id: 7 } })
    await examAttemptService.show(7)
    expect(api.get).toHaveBeenCalledWith('/exam-attempts/7')
  })
})
