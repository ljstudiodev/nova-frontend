import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/lib/axios', () => ({
  default: { get: vi.fn(), post: vi.fn(), delete: vi.fn() },
}))

import api from '@/lib/axios'
import wishlistService from '@/services/wishlist.service'

beforeEach(() => vi.clearAllMocks())

describe('list', () => {
  it('chama GET /user-wish-lists/list com params', async () => {
    api.get.mockResolvedValue({ data: [] })
    await wishlistService.list({ user_id: 1 })
    expect(api.get).toHaveBeenCalledWith('/user-wish-lists/list', { params: { user_id: 1 } })
  })
})

describe('show', () => {
  it('chama GET /user-wish-lists/:id', async () => {
    api.get.mockResolvedValue({ data: {} })
    await wishlistService.show(2)
    expect(api.get).toHaveBeenCalledWith('/user-wish-lists/2')
  })
})

describe('create', () => {
  it('chama POST /user-wish-lists/create', async () => {
    api.post.mockResolvedValue({ data: {} })
    await wishlistService.create({ course_id: 3 })
    expect(api.post).toHaveBeenCalledWith('/user-wish-lists/create', { course_id: 3 })
  })
})

describe('delete', () => {
  it('chama DELETE /user-wish-lists/:id', async () => {
    api.delete.mockResolvedValue({ data: {} })
    await wishlistService.delete(4)
    expect(api.delete).toHaveBeenCalledWith('/user-wish-lists/4')
  })
})
