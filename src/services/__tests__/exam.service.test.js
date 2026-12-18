import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/lib/axios', () => ({
  default: { get: vi.fn(), post: vi.fn(), put: vi.fn(), patch: vi.fn(), delete: vi.fn() },
}))

import api from '@/lib/axios'
import examService from '@/services/exam.service'

beforeEach(() => vi.clearAllMocks())

describe('listByCourse', () => {
  it('chama GET /exams/list com course_id', async () => {
    api.get.mockResolvedValue({ data: [] })
    await examService.listByCourse(1)
    expect(api.get).toHaveBeenCalledWith('/exams/list', { params: { course_id: 1, perPage: 'all' } })
  })
})

describe('listByNode', () => {
  it('chama GET /exams/list com node_id', async () => {
    api.get.mockResolvedValue({ data: [] })
    await examService.listByNode(2)
    expect(api.get).toHaveBeenCalledWith('/exams/list', { params: { node_id: 2, perPage: 'all' } })
  })
})

describe('show', () => {
  it('chama GET /exams/:id', async () => {
    api.get.mockResolvedValue({ data: {} })
    await examService.show(3)
    expect(api.get).toHaveBeenCalledWith('/exams/3')
  })
})

describe('create', () => {
  it('chama POST /exams/create', async () => {
    api.post.mockResolvedValue({ data: {} })
    await examService.create({ title: 'Exam 1' })
    expect(api.post).toHaveBeenCalledWith('/exams/create', { title: 'Exam 1' })
  })
})

describe('update', () => {
  it('chama PUT /exams/:id', async () => {
    api.patch.mockResolvedValue({ data: {} })
    await examService.update(4, { title: 'Updated' })
    expect(api.patch).toHaveBeenCalledWith('/exams/4', { title: 'Updated' })
  })
})

describe('delete', () => {
  it('chama DELETE /exams/:id', async () => {
    api.delete.mockResolvedValue({ data: {} })
    await examService.delete(5)
    expect(api.delete).toHaveBeenCalledWith('/exams/5')
  })
})

describe('listByNodes', () => {
  it('chama GET /exams/list com array de node_ids', async () => {
    api.get.mockResolvedValue({ data: [] })
    await examService.listByNodes([1, 2, 3])
    expect(api.get).toHaveBeenCalledWith('/exams/list', { params: { node_id: [1, 2, 3], perPage: 'all' } })
  })

  it('retorna response.data', async () => {
    const payload = { data: [{ id: 10 }] }
    api.get.mockResolvedValue(payload)
    const result = await examService.listByNodes([10])
    expect(result).toEqual(payload.data)
  })
})
