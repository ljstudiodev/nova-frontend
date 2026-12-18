import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/lib/axios', () => ({
  default: { get: vi.fn(), post: vi.fn(), put: vi.fn(), patch: vi.fn(), delete: vi.fn() },
}))

import api from '@/lib/axios'
import trainingService from '@/services/training.service'

beforeEach(() => vi.clearAllMocks())

describe('list', () => {
  it('sem filtros chama GET /trainings/list pedindo todos os itens', async () => {
    api.get.mockResolvedValue({ data: [] })
    await trainingService.list()
    expect(api.get).toHaveBeenCalledWith('/trainings/list', { params: { perPage: 'all' } })
  })

  it('inclui filtros disponíveis nos params', async () => {
    api.get.mockResolvedValue({ data: [] })
    await trainingService.list({ name: 'Vue', entity_id: 1, training_type: 'online', page: 2 })
    expect(api.get).toHaveBeenCalledWith('/trainings/list', {
      params: { name: 'Vue', entity_id: 1, training_type: 'online', page: 2 },
    })
  })

  it('entity alias: filters.entity mapeia para params.entity_id', async () => {
    api.get.mockResolvedValue({ data: [] })
    await trainingService.list({ entity: 5 })
    expect(api.get).toHaveBeenCalledWith('/trainings/list', { params: { entity_id: 5, perPage: 'all' } })
  })

  it('training_dependency_id incluído quando fornecido', async () => {
    api.get.mockResolvedValue({ data: [] })
    await trainingService.list({ training_dependency_id: 3 })
    expect(api.get).toHaveBeenCalledWith('/trainings/list', { params: { training_dependency_id: 3, perPage: 'all' } })
  })
})

describe('show', () => {
  it('chama GET /trainings/:id', async () => {
    api.get.mockResolvedValue({ data: { id: 1 } })
    const r = await trainingService.show(1)
    expect(api.get).toHaveBeenCalledWith('/trainings/1')
    expect(r).toEqual({ id: 1 })
  })
})

describe('create', () => {
  it('chama POST /trainings/create', async () => {
    api.post.mockResolvedValue({ data: { id: 1 } })
    await trainingService.create({ name: 'Vue' })
    expect(api.post).toHaveBeenCalledWith('/trainings/create', { name: 'Vue' })
  })
})

describe('update', () => {
  it('chama PUT /trainings/:id', async () => {
    api.patch.mockResolvedValue({ data: {} })
    await trainingService.update(2, { name: 'React' })
    expect(api.patch).toHaveBeenCalledWith('/trainings/2', { name: 'React' })
  })
})

describe('delete', () => {
  it('chama DELETE /trainings/:id', async () => {
    api.delete.mockResolvedValue({ data: {} })
    await trainingService.delete(3)
    expect(api.delete).toHaveBeenCalledWith('/trainings/3')
  })
})
