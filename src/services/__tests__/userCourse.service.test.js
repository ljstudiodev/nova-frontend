import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/lib/axios', () => ({
  default: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() },
}))

import api from '@/lib/axios'
import userCourseService from '@/services/userCourse.service'

beforeEach(() => vi.clearAllMocks())

describe('listByUser', () => {
  it('chama GET /users/:id/courses com params e retorna data', async () => {
    const payload = { data: [{ course_id: 1 }], meta: { total: 1 } }
    api.get.mockResolvedValue({ data: payload })

    const result = await userCourseService.listByUser(7, { perPage: 500 })

    expect(api.get).toHaveBeenCalledWith('/users/7/courses', { params: { perPage: 500 } })
    expect(result).toEqual(payload)
  })

  it('usa params vazios por padrão', async () => {
    api.get.mockResolvedValue({ data: {} })
    await userCourseService.listByUser(7)
    expect(api.get).toHaveBeenCalledWith('/users/7/courses', { params: {} })
  })

  it('propaga erro de rede', async () => {
    api.get.mockRejectedValue(new Error('Network Error'))
    await expect(userCourseService.listByUser(7)).rejects.toThrow('Network Error')
  })
})
