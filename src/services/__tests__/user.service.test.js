import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/lib/axios', () => ({
  default: { get: vi.fn(), post: vi.fn(), put: vi.fn(), patch: vi.fn(), delete: vi.fn() },
}))

import api from '@/lib/axios'
import userService from '@/services/user.service'

beforeEach(() => vi.clearAllMocks())

describe('listInstructors', () => {
  it('chama GET /users/list', () => {
    api.get.mockResolvedValue({ data: [] })
    userService.listInstructors()
    expect(api.get).toHaveBeenCalledWith('/users/list', { params: { perPage: 'all' } })
  })
})

describe('list', () => {
  it('chama GET /users/list sem params por padrão', () => {
    api.get.mockResolvedValue({ data: [] })
    userService.list()
    expect(api.get).toHaveBeenCalledWith('/users/list', { params: {} })
  })

  it('chama GET /users/list com filtro de groups', () => {
    api.get.mockResolvedValue({ data: [] })
    userService.list({ groups: [3] })
    expect(api.get).toHaveBeenCalledWith('/users/list', { params: { groups: [3] } })
  })
})

describe('create', () => {
  it('chama POST /users/create com data', () => {
    api.post.mockResolvedValue({ data: {} })
    userService.create({ name: 'Alice' })
    expect(api.post).toHaveBeenCalledWith('/users/create', { name: 'Alice' })
  })
})

describe('update', () => {
  it('chama PUT /users/:id com data', () => {
    api.patch.mockResolvedValue({ data: {} })
    userService.update(5, { role: 'admin' })
    expect(api.patch).toHaveBeenCalledWith('/users/5', { role: 'admin' })
  })
})

describe('getUser', () => {
  it('chama GET /users/:id', () => {
    api.get.mockResolvedValue({ data: {} })
    userService.getUser(3)
    expect(api.get).toHaveBeenCalledWith('/users/3')
  })
})

describe('delete', () => {
  it('chama DELETE /users/:id', () => {
    api.delete.mockResolvedValue({ data: {} })
    userService.delete(2)
    expect(api.delete).toHaveBeenCalledWith('/users/2')
  })
})
