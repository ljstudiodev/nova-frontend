import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/lib/axios', () => ({
  default: { get: vi.fn(), post: vi.fn(), put: vi.fn(), patch: vi.fn(), delete: vi.fn() },
}))

import api from '@/lib/axios'
import tenantService from '@/services/tenant.service'

beforeEach(() => {
  vi.clearAllMocks()
  localStorage.clear()
})

describe('getDefault', () => {
  it('chama GET /tenant/default e retorna data.data quando presente', async () => {
    api.get.mockResolvedValue({ data: { data: { id: 1 } } })
    const result = await tenantService.getDefault()
    expect(api.get).toHaveBeenCalledWith('/tenant/default')
    expect(result).toEqual({ id: 1 })
  })

  it('retorna data diretamente quando data.data ausente', async () => {
    api.get.mockResolvedValue({ data: { id: 2 } })
    const result = await tenantService.getDefault()
    expect(result).toEqual({ id: 2 })
  })
})

describe('getMyTenant', () => {
  it('lança erro quando usuário não está no localStorage', async () => {
    await expect(tenantService.getMyTenant()).rejects.toThrow('Usuário não encontrado')
  })

  it('chama GET /users/:id com o id do usuário e retorna o tenant aninhado', async () => {
    localStorage.setItem('user', JSON.stringify({ id: 7 }))
    api.get.mockResolvedValue({ data: { id: 7, tenant: { id: 10 } } })
    const result = await tenantService.getMyTenant()
    expect(api.get).toHaveBeenCalledWith('/users/7')
    expect(result).toEqual({ id: 10 })
  })

  it('retorna o tenant de data.data quando presente', async () => {
    localStorage.setItem('user', JSON.stringify({ id: 7 }))
    api.get.mockResolvedValue({ data: { data: { id: 7, tenant: { name: 'Acme' } } } })
    const result = await tenantService.getMyTenant()
    expect(result).toEqual({ name: 'Acme' })
  })
})

describe('list', () => {
  it('chama GET /tenants/list com filtros', async () => {
    api.get.mockResolvedValue({ data: [] })
    await tenantService.list({ page: 1 })
    expect(api.get).toHaveBeenCalledWith('/tenants/list', { params: { page: 1 } })
  })
})

describe('show', () => {
  it('chama GET /tenants/:id', async () => {
    api.get.mockResolvedValue({ data: { id: 3 } })
    await tenantService.show(3)
    expect(api.get).toHaveBeenCalledWith('/tenants/3')
  })
})

describe('create', () => {
  it('chama POST /tenants/create com JSON (sem FormData, sem header multipart)', async () => {
    api.post.mockResolvedValue({ data: { data: { id: 1, name: 'Acme' } } })
    const result = await tenantService.create({ name: 'Acme', dominant_color: '#fff' })
    expect(api.post).toHaveBeenCalledWith('/tenants/create', { name: 'Acme', dominant_color: '#fff' })
    expect(result).toEqual({ data: { id: 1, name: 'Acme' } })
  })

  it('não inclui arquivos File no payload — upload é feito via Azure Blob SAS', async () => {
    api.post.mockResolvedValue({ data: {} })
    const payload = { name: 'X', dominant_color: '#000', secondary_color: '#fff' }
    await tenantService.create(payload)
    const [, body] = api.post.mock.calls[0]
    expect(body).not.toBeInstanceOf(FormData)
    expect(body).toEqual(payload)
  })
})

describe('update', () => {
  it('chama PUT /tenants/:id com JSON', async () => {
    api.patch.mockResolvedValue({ data: { data: { id: 5, name: 'Beta' } } })
    const result = await tenantService.update(5, { name: 'Beta' })
    expect(api.patch).toHaveBeenCalledWith('/tenants/5', { name: 'Beta' })
    expect(result).toEqual({ data: { id: 5, name: 'Beta' } })
  })
})

describe('delete', () => {
  it('chama DELETE /tenants/:id', async () => {
    api.delete.mockResolvedValue({ data: {} })
    await tenantService.delete(9)
    expect(api.delete).toHaveBeenCalledWith('/tenants/9')
  })
})
