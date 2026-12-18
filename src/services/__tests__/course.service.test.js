import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

vi.mock('@/lib/axios', () => ({
  default: { get: vi.fn(), post: vi.fn(), put: vi.fn(), patch: vi.fn(), delete: vi.fn() },
}))

import api from '@/lib/axios'
import courseService from '@/services/course.service'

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

// ─── list ──────────────────────────────────────────────────────────────────────

describe('list', () => {
  it('chama GET /courses/list sem params quando filters vazio', async () => {
    api.get.mockResolvedValue({ data: [] })
    await courseService.list()
    expect(api.get).toHaveBeenCalledWith('/courses/list', { params: {} })
  })

  it('inclui apenas os filtros fornecidos nos params', async () => {
    api.get.mockResolvedValue({ data: [] })
    await courseService.list({ name: 'Vue', page: 2 })
    expect(api.get).toHaveBeenCalledWith('/courses/list', { params: { name: 'Vue', page: 2 } })
  })

  it('inclui training_id, course_dependency_id e per_page (enviado como perPage) quando fornecidos', async () => {
    api.get.mockResolvedValue({ data: [] })
    await courseService.list({ training_id: 1, course_dependency_id: 2, per_page: 10 })
    expect(api.get).toHaveBeenCalledWith('/courses/list', {
      params: { training_id: 1, course_dependency_id: 2, perPage: 10 },
    })
  })

  it('repassa orderColumn e orderDirection para ordenar no servidor', async () => {
    api.get.mockResolvedValue({ data: [] })
    await courseService.list({ orderColumn: 'created_at', orderDirection: 'DESC', page: 1, perPage: 12 })
    expect(api.get).toHaveBeenCalledWith('/courses/list', {
      params: { orderColumn: 'created_at', orderDirection: 'DESC', page: 1, perPage: 12 },
    })
  })

  it('repassa price inclusive quando é 0, e ignora vazio', async () => {
    api.get.mockResolvedValue({ data: [] })
    await courseService.list({ price: 0 })
    expect(api.get).toHaveBeenLastCalledWith('/courses/list', { params: { price: 0 } })
    await courseService.list({ price: '' })
    expect(api.get).toHaveBeenLastCalledWith('/courses/list', { params: {} })
    await courseService.list({ price: null })
    expect(api.get).toHaveBeenLastCalledWith('/courses/list', { params: {} })
  })

  it('inclui instructor_id, supervisor_id e perPage quando fornecidos', async () => {
    api.get.mockResolvedValue({ data: [] })
    await courseService.list({ instructor_id: 7, supervisor_id: 8, perPage: 'all' })
    expect(api.get).toHaveBeenCalledWith('/courses/list', {
      params: { instructor_id: 7, supervisor_id: 8, perPage: 'all' },
    })
  })

  it('inclui is_published quando fornecido, mesmo quando false', async () => {
    api.get.mockResolvedValue({ data: [] })
    await courseService.list({ is_published: false })
    expect(api.get).toHaveBeenCalledWith('/courses/list', {
      params: { is_published: false },
    })
  })

  it('retorna response.data', async () => {
    api.get.mockResolvedValue({ data: [{ id: 1 }] })
    const result = await courseService.list()
    expect(result).toEqual([{ id: 1 }])
  })
})

// ─── show ─────────────────────────────────────────────────────────────────────

describe('show', () => {
  it('chama GET /courses/:id', async () => {
    api.get.mockResolvedValue({ data: { id: 5 } })
    const result = await courseService.show(5)
    expect(api.get).toHaveBeenCalledWith('/courses/5')
    expect(result).toEqual({ id: 5 })
  })
})

// ─── create ───────────────────────────────────────────────────────────────────

describe('create', () => {
  it('inclui supervisor_id quando informado', async () => {
    api.post.mockResolvedValue({ data: {} })
    await courseService.create({ name: 'X', training_id: 1, instructor_id: 1, supervisor_id: 4 })
    expect(api.post).toHaveBeenCalledWith(
      '/courses/create',
      expect.objectContaining({ supervisor_id: 4 }),
    )
  })

  it('chama POST /courses/create com payload correto', async () => {
    api.post.mockResolvedValue({ data: { id: 1 } })
    await courseService.create({ name: 'Vue', training_id: 2, instructor_id: 3, price: 99 })
    expect(api.post).toHaveBeenCalledWith('/courses/create', {
      name: 'Vue', training_id: 2, instructor_id: 3, price: 99,
    })
  })

  it('usa price 0 como padrão', async () => {
    api.post.mockResolvedValue({ data: {} })
    await courseService.create({ name: 'X', training_id: 1, instructor_id: 1 })
    expect(api.post).toHaveBeenCalledWith('/courses/create', expect.objectContaining({ price: 0 }))
  })

  it('inclui course_dependency_id apenas quando fornecido', async () => {
    api.post.mockResolvedValue({ data: {} })
    await courseService.create({ name: 'X', training_id: 1, instructor_id: 1, course_dependency_id: 7 })
    expect(api.post).toHaveBeenCalledWith('/courses/create', expect.objectContaining({ course_dependency_id: 7 }))
  })

  it('não inclui course_dependency_id quando ausente', async () => {
    api.post.mockResolvedValue({ data: {} })
    await courseService.create({ name: 'X', training_id: 1, instructor_id: 1 })
    const payload = api.post.mock.calls[0][1]
    expect(payload).not.toHaveProperty('course_dependency_id')
  })

  it('não inclui instructor_id quando ausente (Trainer — backend preenche sozinho)', async () => {
    api.post.mockResolvedValue({ data: {} })
    await courseService.create({ name: 'X', training_id: 1, price: 10 })
    const payload = api.post.mock.calls[0][1]
    expect(payload).not.toHaveProperty('instructor_id')
  })
})

// ─── update ───────────────────────────────────────────────────────────────────

describe('update', () => {
  it('chama PUT /courses/:id com payload correto', async () => {
    api.patch.mockResolvedValue({ data: {} })
    await courseService.update(3, { name: 'Vue2', training_id: 1, instructor_id: 2, supervisor_id: 6, price: 50 })
    expect(api.patch).toHaveBeenCalledWith('/courses/3', {
      name: 'Vue2', training_id: 1, instructor_id: 2, supervisor_id: 6, price: 50,
    })
  })

  it('inclui course_dependency_id quando fornecido', async () => {
    api.patch.mockResolvedValue({ data: {} })
    await courseService.update(1, { name: 'X', training_id: 1, instructor_id: 1, supervisor_id: 1, course_dependency_id: 5 })
    expect(api.patch).toHaveBeenCalledWith('/courses/1', expect.objectContaining({ course_dependency_id: 5 }))
  })

  it('não inclui price quando não fornecido (evita zerar o valor já salvo)', async () => {
    api.patch.mockResolvedValue({ data: {} })
    await courseService.update(2, { name: 'X', training_id: 1 })
    const payload = api.patch.mock.calls[0][1]
    expect(payload).not.toHaveProperty('price')
  })

  it('inclui price quando explicitamente 0', async () => {
    api.patch.mockResolvedValue({ data: {} })
    await courseService.update(2, { name: 'X', training_id: 1, price: 0 })
    const payload = api.patch.mock.calls[0][1]
    expect(payload.price).toBe(0)
  })

  it('inclui is_active quando booleano, inclusive false', async () => {
    api.patch.mockResolvedValue({ data: {} })
    await courseService.update(2, { name: 'X', training_id: 1, is_active: false })
    expect(api.patch.mock.calls[0][1].is_active).toBe(false)
    await courseService.update(2, { name: 'X', training_id: 1, is_active: true })
    expect(api.patch.mock.calls[1][1].is_active).toBe(true)
  })

  it('não inclui is_active quando ausente ou null (não altera o estado do curso)', async () => {
    api.patch.mockResolvedValue({ data: {} })
    await courseService.update(2, { name: 'X', training_id: 1 })
    await courseService.update(2, { name: 'X', training_id: 1, is_active: null })
    expect(api.patch.mock.calls[0][1]).not.toHaveProperty('is_active')
    expect(api.patch.mock.calls[1][1]).not.toHaveProperty('is_active')
  })
})

// ─── delete ───────────────────────────────────────────────────────────────────

describe('delete', () => {
  it('chama DELETE /courses/:id', async () => {
    api.delete.mockResolvedValue({ data: {} })
    await courseService.delete(4)
    expect(api.delete).toHaveBeenCalledWith('/courses/4')
  })
})

// ─── getByUserPreferences ─────────────────────────────────────────────────────

describe('getByUserPreferences', () => {
  it('chama GET com params padrão quando nenhum fornecido', async () => {
    api.get.mockResolvedValue({ data: [] })
    await courseService.getByUserPreferences(10)
    expect(api.get).toHaveBeenCalledWith('/courses/by-user-preferences', {
      params: { user_id: 10, perPage: 20, orderColumn: 'name', orderDirection: 'ASC' },
    })
  })

  it('sobrescreve params quando fornecidos', async () => {
    api.get.mockResolvedValue({ data: [] })
    await courseService.getByUserPreferences(5, { perPage: 5, orderColumn: 'id', orderDirection: 'DESC' })
    expect(api.get).toHaveBeenCalledWith('/courses/by-user-preferences', {
      params: { user_id: 5, perPage: 5, orderColumn: 'id', orderDirection: 'DESC' },
    })
  })
})

// ─── Catálogo público ─────────────────────────────────────────────

describe('courseService — catálogo público (visitante)', () => {
  beforeEach(() => localStorage.clear())

  it('list: chama GET /public/courses/list e troca instructor_name por instructor', async () => {
    api.get.mockResolvedValue({
      data: { data: [{ id: 1, name: 'A', instructor_name: 'Ana', supervisor_name: null }], meta: { total: 1 } },
    })
    const result = await courseService.list({ name: 'A', page: 2 })
    expect(api.get).toHaveBeenCalledWith('/public/courses/list', { params: { name: 'A', page: 2 } })
    expect(result.meta.total).toBe(1)
    expect(result.data[0]).toEqual({ id: 1, name: 'A', instructor: { name: 'Ana' }, supervisor: null })
  })

  it('list: perPage é limitado a 50, per_page vira perPage e "all" cai no máximo', async () => {
    api.get.mockResolvedValue({ data: { data: [] } })
    await courseService.list({ perPage: 9999 })
    await courseService.list({ per_page: 12 })
    await courseService.list({ perPage: 'all' })
    await courseService.list({ perPage: 0 })
    expect(api.get.mock.calls.map((call) => call[1].params.perPage)).toEqual([50, 12, 50, 1])
  })

  it('list: repassa só os filtros que a rota pública conhece', async () => {
    api.get.mockResolvedValue({ data: { data: [] } })
    await courseService.list({
      training_id: 1, course_dependency_id: 2, entity_id: 3, price: 0,
      orderColumn: 'name', orderDirection: 'ASC', instructor_id: 9, is_published: true,
    })
    expect(api.get).toHaveBeenCalledWith('/public/courses/list', {
      params: { training_id: 1, course_dependency_id: 2, entity_id: 3, price: 0, orderColumn: 'name', orderDirection: 'ASC' },
    })
  })

  it('show: chama GET /public/courses/{id}', async () => {
    api.get.mockResolvedValue({ data: { data: { id: 2, name: 'B', instructor_name: 'Bia' } } })
    const result = await courseService.show(2)
    expect(api.get).toHaveBeenCalledWith('/public/courses/2')
    expect(result.data.instructor).toEqual({ name: 'Bia' })
  })

  it('show: curso inativo (404) propaga o erro', async () => {
    api.get.mockRejectedValue({ response: { status: 404 } })
    await expect(courseService.show(999)).rejects.toMatchObject({ response: { status: 404 } })
  })

  it('usuário autenticado continua chamando a API real', async () => {
    login()
    api.get.mockResolvedValue({ data: { data: [] } })
    await courseService.list({})
    await courseService.show(1)
    expect(api.get).toHaveBeenCalledWith('/courses/list', { params: {} })
    expect(api.get).toHaveBeenCalledWith('/courses/1')
  })
})
