import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/lib/axios', () => ({
  default: { get: vi.fn(), post: vi.fn(), put: vi.fn(), patch: vi.fn() },
}))

import api from '@/lib/axios'
import userProgressService from '@/services/userProgress.service'

beforeEach(() => vi.clearAllMocks())

describe('list', () => {
  it('chama GET /users-progress/list com params', async () => {
    api.get.mockResolvedValue({ data: [] })
    await userProgressService.list({ user_id: 1 })
    expect(api.get).toHaveBeenCalledWith('/users-progress/list', { params: { user_id: 1 } })
  })
})

describe('create', () => {
  it('chama POST /users-progress/create', async () => {
    api.post.mockResolvedValue({ data: {} })
    await userProgressService.create({ user_id: 1, lesson_id: 2 })
    expect(api.post).toHaveBeenCalledWith('/users-progress/create', { user_id: 1, lesson_id: 2 })
  })
})

describe('update', () => {
  it('chama PUT /users-progress/:id', async () => {
    api.patch.mockResolvedValue({ data: {} })
    await userProgressService.update(3, { completed: true })
    expect(api.patch).toHaveBeenCalledWith('/users-progress/3', { completed: true })
  })
})
