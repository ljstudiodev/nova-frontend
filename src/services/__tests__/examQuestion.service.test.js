import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/lib/axios', () => ({
  default: { get: vi.fn(), post: vi.fn(), put: vi.fn(), patch: vi.fn(), delete: vi.fn() },
}))

import api from '@/lib/axios'
import examQuestionService from '@/services/examQuestion.service'

beforeEach(() => vi.clearAllMocks())

describe('listByExam', () => {
  it('chama GET /exam-questions/list com exam_id', async () => {
    api.get.mockResolvedValue({ data: [] })
    await examQuestionService.listByExam(1)
    expect(api.get).toHaveBeenCalledWith('/exam-questions/list', { params: { exam_id: 1, perPage: 'all' } })
  })
})

describe('show', () => {
  it('chama GET /exam-questions/:id', async () => {
    api.get.mockResolvedValue({ data: {} })
    await examQuestionService.show(2)
    expect(api.get).toHaveBeenCalledWith('/exam-questions/2')
  })
})

describe('create', () => {
  it('chama POST /exam-questions/create', async () => {
    api.post.mockResolvedValue({ data: {} })
    await examQuestionService.create({ question: 'Q?' })
    expect(api.post).toHaveBeenCalledWith('/exam-questions/create', { question: 'Q?' })
  })
})

describe('update', () => {
  it('chama PUT /exam-questions/:id', async () => {
    api.patch.mockResolvedValue({ data: {} })
    await examQuestionService.update(3, { question: 'Updated?' })
    expect(api.patch).toHaveBeenCalledWith('/exam-questions/3', { question: 'Updated?' })
  })
})

describe('delete', () => {
  it('chama DELETE /exam-questions/:id', async () => {
    api.delete.mockResolvedValue({ data: {} })
    await examQuestionService.delete(4)
    expect(api.delete).toHaveBeenCalledWith('/exam-questions/4')
  })
})
