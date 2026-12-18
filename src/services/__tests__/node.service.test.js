import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

vi.mock('@/lib/axios', () => ({
  default: { get: vi.fn(), post: vi.fn(), put: vi.fn(), patch: vi.fn(), delete: vi.fn() },
}))

import api from '@/lib/axios'
import nodeService from '@/services/node.service'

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

describe('listByCourse', () => {
  it('chama GET /nodes/list com course_id', async () => {
    api.get.mockResolvedValue({ data: [] })
    await nodeService.listByCourse(2)
    expect(api.get).toHaveBeenCalledWith('/nodes/list', { params: { course_id: 2, perPage: 'all' } })
  })
})

describe('show', () => {
  it('chama GET /nodes/:id', async () => {
    api.get.mockResolvedValue({ data: {} })
    await nodeService.show(5)
    expect(api.get).toHaveBeenCalledWith('/nodes/5')
  })
})

describe('create', () => {
  it('chama POST /nodes/create', async () => {
    api.post.mockResolvedValue({ data: {} })
    await nodeService.create({ name: 'Node 1' })
    expect(api.post).toHaveBeenCalledWith('/nodes/create', { name: 'Node 1' })
  })
})

describe('update', () => {
  it('chama PUT /nodes/:id', async () => {
    api.patch.mockResolvedValue({ data: {} })
    await nodeService.update(3, { name: 'Node Updated' })
    expect(api.patch).toHaveBeenCalledWith('/nodes/3', { name: 'Node Updated' })
  })
})

describe('delete', () => {
  it('chama DELETE /nodes/:id', async () => {
    api.delete.mockResolvedValue({ data: {} })
    await nodeService.delete(4)
    expect(api.delete).toHaveBeenCalledWith('/nodes/4')
  })
})

// ─── Catálogo público ─────────────────────────────────────────────

describe('nodeService — catálogo público (visitante)', () => {
  beforeEach(() => localStorage.clear())

  it('listByCourse: pega os módulos de dentro do curso público', async () => {
    api.get.mockResolvedValue({ data: { data: { id: 1, nodes: [{ id: 10 }, { id: 11 }] } } })
    const result = await nodeService.listByCourse(1)
    expect(api.get).toHaveBeenCalledWith('/public/courses/1')
    expect(result.data).toEqual([{ id: 10 }, { id: 11 }])
  })

  it('listByCourse: curso sem módulos devolve lista vazia', async () => {
    api.get.mockResolvedValue({ data: {} })
    expect((await nodeService.listByCourse(1)).data).toEqual([])
  })

  it('listByCourse: usuário autenticado continua chamando a API real', async () => {
    login()
    api.get.mockResolvedValue({ data: [] })
    await nodeService.listByCourse(1)
    expect(api.get).toHaveBeenCalledWith('/nodes/list', { params: { course_id: 1, perPage: 'all' } })
  })
})
