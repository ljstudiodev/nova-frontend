import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

vi.mock('@/lib/axios', () => ({
  default: { get: vi.fn(), post: vi.fn(), delete: vi.fn() },
}))

import api from '@/lib/axios'
import lessonService from '@/services/lesson.service'

const login = () => {
  localStorage.setItem('auth_token', 'token')
  localStorage.setItem('token_expiry', String(Date.now() + 60_000))
}

// Sem token o usuário é visitante e lê as rotas públicas; os testes abaixo, salvo os de visitante, rodam logados.
beforeEach(() => {
  vi.clearAllMocks()
  login()
})
afterEach(() => localStorage.clear())

describe('listByNode', () => {
  it('chama GET /lessons/list com node_id', async () => {
    api.get.mockResolvedValue({ data: [] })
    await lessonService.listByNode(4)
    expect(api.get).toHaveBeenCalledWith('/lessons/list', { params: { node_id: 4, perPage: 'all' } })
  })
})

describe('show', () => {
  it('chama GET /lessons/:id', async () => {
    api.get.mockResolvedValue({ data: { id: 1 } })
    await lessonService.show(1)
    expect(api.get).toHaveBeenCalledWith('/lessons/1')
  })
})

describe('create', () => {
  it('chama POST /lessons/create com data', async () => {
    api.post.mockResolvedValue({ data: {} })
    await lessonService.create({ title: 'Intro' })
    expect(api.post).toHaveBeenCalledWith('/lessons/create', { title: 'Intro' })
  })
})

describe('update', () => {
  it('chama POST /lessons/:id com data', async () => {
    api.post.mockResolvedValue({ data: {} })
    await lessonService.update(2, { title: 'Updated' })
    expect(api.post).toHaveBeenCalledWith('/lessons/2', { title: 'Updated' })
  })
})

describe('delete', () => {
  it('chama DELETE /lessons/:id', async () => {
    api.delete.mockResolvedValue({ data: {} })
    await lessonService.delete(3)
    expect(api.delete).toHaveBeenCalledWith('/lessons/3')
  })
})

describe('markAsCompleted', () => {
  it('chama POST /lessons/:id com is_completed true', async () => {
    api.post.mockResolvedValue({ data: {} })
    await lessonService.markAsCompleted(5)
    expect(api.post).toHaveBeenCalledWith('/lessons/5', { is_completed: true })
  })
})

// ─── Catálogo público ─────────────────────────────────────────────

describe('lessonService — catálogo público (visitante)', () => {
  beforeEach(() => localStorage.clear())

  it('listByNode: visitante não tem rota de aulas, devolve lista vazia sem chamar a API', async () => {
    const result = await lessonService.listByNode(11)
    expect(api.get).not.toHaveBeenCalled()
    expect(result.data).toEqual([])
  })

  it('listByNode: usuário autenticado continua chamando a API real', async () => {
    login()
    api.get.mockResolvedValue({ data: [] })
    await lessonService.listByNode(11)
    expect(api.get).toHaveBeenCalledWith('/lessons/list', { params: { node_id: 11, perPage: 'all' } })
  })
})
