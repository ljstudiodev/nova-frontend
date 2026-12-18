import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

vi.mock('@/lib/axios', () => ({
  default: { get: vi.fn(), post: vi.fn(), delete: vi.fn() },
}))

import api from '@/lib/axios'
import entityService from '@/services/entity.service'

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

describe('list', () => {
  it('chama GET /entities/list pedindo todas as páginas', async () => {
    api.get.mockResolvedValue({ data: [] })
    await entityService.list()
    expect(api.get).toHaveBeenCalledWith('/entities/list', { params: { perPage: 'all' } })
  })
})

describe('listPaginated', () => {
  it('chama GET /entities/list com params', async () => {
    api.get.mockResolvedValue({ data: [] })
    await entityService.listPaginated({ page: 2 })
    expect(api.get).toHaveBeenCalledWith('/entities/list', { params: { page: 2 } })
  })
})

describe('show', () => {
  it('chama GET /entities/:id', async () => {
    api.get.mockResolvedValue({ data: { id: 1 } })
    const result = await entityService.show(1)
    expect(api.get).toHaveBeenCalledWith('/entities/1')
    expect(result).toEqual({ id: 1 })
  })
})

describe('create', () => {
  it('chama POST /entities/create com JSON (sem FormData, sem header multipart)', async () => {
    api.post.mockResolvedValue({ data: { data: { id: 1, name: 'Acme' } } })
    const result = await entityService.create({ name: 'Acme', dominant_color: '#fff' })
    expect(api.post).toHaveBeenCalledWith('/entities/create', { name: 'Acme', dominant_color: '#fff' })
    expect(result).toEqual({ data: { id: 1, name: 'Acme' } })
  })

  it('não inclui arquivos File no payload — upload é feito via Azure Blob SAS', async () => {
    api.post.mockResolvedValue({ data: {} })
    const payload = { name: 'X', dominant_color: '#000', secondary_color: '#fff' }
    await entityService.create(payload)
    const [, body] = api.post.mock.calls[0]
    expect(body).not.toBeInstanceOf(FormData)
    expect(body).toEqual(payload)
  })
})

describe('update', () => {
  it('chama POST /entities/:id com JSON (backend usa Route::post para update)', async () => {
    api.post.mockResolvedValue({ data: { data: { id: 3, name: 'Beta' } } })
    const result = await entityService.update(3, { name: 'Beta' })
    expect(api.post).toHaveBeenCalledWith('/entities/3', { name: 'Beta' })
    expect(result).toEqual({ data: { id: 3, name: 'Beta' } })
  })

  it('não inclui FormData nem header multipart', async () => {
    api.post.mockResolvedValue({ data: {} })
    const payload = { name: 'Y', dominant_color: '#111' }
    await entityService.update(5, payload)
    const [, body, config] = api.post.mock.calls[0]
    expect(body).not.toBeInstanceOf(FormData)
    expect(body).toEqual(payload)
    expect(config).toBeUndefined()
  })
})

describe('delete', () => {
  it('chama DELETE /entities/:id', async () => {
    api.delete.mockResolvedValue({ data: {} })
    await entityService.delete(2)
    expect(api.delete).toHaveBeenCalledWith('/entities/2')
  })
})

// ─── Catálogo público ─────────────────────────────────────────────

describe('entityService — catálogo público (visitante)', () => {
  beforeEach(() => localStorage.clear())

  it('list: chama GET /public/entities/list com perPage=all', async () => {
    api.get.mockResolvedValue({ data: { data: [{ id: 1 }] } })
    const result = await entityService.list()
    expect(api.get).toHaveBeenCalledWith('/public/entities/list', { params: { perPage: 'all' } })
    expect(result.data).toHaveLength(1)
  })

  it('listPaginated: repassa os params à rota pública', async () => {
    api.get.mockResolvedValue({ data: { data: [] } })
    await entityService.listPaginated({ perPage: 3, name: 'x' })
    expect(api.get).toHaveBeenCalledWith('/public/entities/list', { params: { perPage: 3, name: 'x' } })
  })

  it('usuário autenticado continua chamando a API real', async () => {
    login()
    api.get.mockResolvedValue({ data: [] })
    await entityService.list()
    await entityService.listPaginated({ perPage: 'all' })
    expect(api.get).toHaveBeenCalledWith('/entities/list', { params: { perPage: 'all' } })
    expect(api.get).toHaveBeenCalledWith('/entities/list', { params: { perPage: 'all' } })
  })
})
