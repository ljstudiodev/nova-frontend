import { describe, it, expect, vi, beforeEach } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'
import { useTrailStore } from '@/stores/trail.store'
import trailService from '@/services/trail.service'

vi.mock('@/services/trail.service')

const raw = (id, over = {}) => ({
  id,
  name: `Trilha ${id}`,
  is_public: false,
  created_by: { id: 7 },
  created_at: '09/10/2026 10:00:00',
  updated_at: '09/10/2026 10:00:00',
  courses: [{ id: 1 }, { id: 2, course_dependency_id: 1 }],
  ...over,
})

beforeEach(() => {
  setActivePinia(createPinia())
  vi.clearAllMocks()
})

describe('trail.store — estado inicial', () => {
  it('começa com listas vazias, sem carregar e sem erro', () => {
    const store = useTrailStore()
    expect(store.trails).toEqual([])
    expect(store.trailsList).toEqual([])
    expect(store.currentTrail).toBeNull()
    expect(store.isLoading).toBe(false)
    expect(store.hasError).toBeNull()
  })
})

describe('trail.store — fetchTrails', () => {
  it('busca privadas (0) e públicas (1), junta, normaliza e ordena da mais nova para a mais antiga', async () => {
    trailService.list
      .mockResolvedValueOnce({ data: [raw(1, { created_at: '01/10/2026 10:00:00' })] })
      .mockResolvedValueOnce({ data: [raw(2, { created_at: '05/10/2026 10:00:00', is_public: true })] })
    const store = useTrailStore()
    await store.fetchTrails()

    expect(trailService.list).toHaveBeenCalledWith({ is_public: 0, perPage: 'all' })
    expect(trailService.list).toHaveBeenCalledWith({ is_public: 1, perPage: 'all' })
    expect(store.trailsList.map((t) => t.id)).toEqual([2, 1])
    expect(store.trailsList[0].created_at).toBe('2026-10-05T10:00:00')
    expect(store.trailsList[1].courses[1].dependency).toEqual({ id: 1 })
  })

  it('a mesma trilha vinda nas duas listas aparece uma vez', async () => {
    trailService.list.mockResolvedValue({ data: [raw(1)] })
    const store = useTrailStore()
    await store.fetchTrails()
    expect(store.trailsList).toHaveLength(1)
  })

  it('respostas sem data viram lista vazia', async () => {
    trailService.list.mockResolvedValue({})
    const store = useTrailStore()
    await store.fetchTrails()
    expect(store.trailsList).toEqual([])
  })

  it('liga e desliga o carregamento', async () => {
    let during
    trailService.list.mockImplementation(async () => {
      during = useTrailStore().isLoading
      return { data: [] }
    })
    const store = useTrailStore()
    await store.fetchTrails()
    expect(during).toBe(true)
    expect(store.isLoading).toBe(false)
  })

  it('propaga o erro, guarda a mensagem do servidor e desliga o carregamento', async () => {
    trailService.list.mockRejectedValue({ response: { data: { message: 'Falhou' } } })
    const store = useTrailStore()
    await expect(store.fetchTrails()).rejects.toBeTruthy()
    expect(store.hasError).toBe('Falhou')
    expect(store.isLoading).toBe(false)
  })

  it('sem mensagem do servidor usa o texto padrão', async () => {
    trailService.list.mockRejectedValue(new Error('rede'))
    const store = useTrailStore()
    await expect(store.fetchTrails()).rejects.toThrow('rede')
    expect(store.hasError).toBe('Erro ao buscar trilhas')
  })
})

describe('trail.store — fetchTrail', () => {
  it('busca a trilha, normaliza e guarda em currentTrail', async () => {
    trailService.show.mockResolvedValue({ data: raw(4) })
    const store = useTrailStore()
    const result = await store.fetchTrail(4)
    expect(trailService.show).toHaveBeenCalledWith(4)
    expect(result.data.id).toBe(4)
    expect(store.currentTrail.courses.map((c) => c.order)).toEqual([1, 2])
  })

  it('propaga erro (ex.: 404) e guarda a mensagem', async () => {
    trailService.show.mockRejectedValue({ response: { data: { message: 'Não encontrada' } } })
    const store = useTrailStore()
    await expect(store.fetchTrail(9)).rejects.toBeTruthy()
    expect(store.hasError).toBe('Não encontrada')
  })

  it('erro sem mensagem usa o texto padrão', async () => {
    trailService.show.mockRejectedValue(new Error('x'))
    const store = useTrailStore()
    await expect(store.fetchTrail(9)).rejects.toThrow()
    expect(store.hasError).toBe('Erro ao buscar trilha')
  })
})

describe('trail.store — createTrail', () => {
  it('envia o corpo da API (course_id e order) e põe a nova trilha no topo da lista', async () => {
    trailService.create.mockResolvedValue({ data: raw(10) })
    const store = useTrailStore()
    store.trails = [{ id: 1 }]
    const result = await store.createTrail({ name: 'Nova', is_public: false, courses: [{ id: 5 }] })

    expect(trailService.create).toHaveBeenCalledWith({
      name: 'Nova',
      is_public: false,
      courses: [{ course_id: 5, order: 1 }],
    })
    expect(result.data.id).toBe(10)
    expect(store.trailsList.map((t) => t.id)).toEqual([10, 1])
  })

  it('sem cursos não envia o campo courses', async () => {
    trailService.create.mockResolvedValue({ data: raw(10) })
    const store = useTrailStore()
    await store.createTrail({ name: 'Nova', is_public: false })
    expect(trailService.create).toHaveBeenCalledWith({ name: 'Nova', is_public: false })
  })

  it('propaga o erro original (o wizard lê os erros por campo dele) e não altera a lista', async () => {
    const failure = { response: { status: 422, data: { message: 'Inválido' } } }
    trailService.create.mockRejectedValue(failure)
    const store = useTrailStore()
    await expect(store.createTrail({ name: 'X' })).rejects.toBe(failure)
    expect(store.trailsList).toEqual([])
    expect(store.hasError).toBe('Inválido')
  })
})

describe('trail.store — updateTrail', () => {
  it('atualiza na API, na lista e em currentTrail', async () => {
    trailService.update.mockResolvedValue({ data: raw(1, { name: 'Renomeada' }) })
    const store = useTrailStore()
    store.trails = [raw(1), raw(2)]
    store.currentTrail = raw(1)

    const result = await store.updateTrail(1, { name: 'Renomeada', is_public: false })

    expect(trailService.update).toHaveBeenCalledWith(1, { name: 'Renomeada', is_public: false })
    expect(result.data.name).toBe('Renomeada')
    expect(store.trailsList.find((t) => t.id === 1).name).toBe('Renomeada')
    expect(store.currentTrail.name).toBe('Renomeada')
  })

  it('não mexe em currentTrail de outra trilha nem inventa item na lista', async () => {
    trailService.update.mockResolvedValue({ data: raw(8) })
    const store = useTrailStore()
    store.currentTrail = raw(1)
    await store.updateTrail(8, { name: 'x' })
    expect(store.currentTrail.id).toBe(1)
    expect(store.trailsList).toEqual([])
  })

  it('propaga erro e guarda a mensagem', async () => {
    trailService.update.mockRejectedValue(new Error('x'))
    const store = useTrailStore()
    await expect(store.updateTrail(1, {})).rejects.toThrow()
    expect(store.hasError).toBe('Erro ao atualizar trilha')
  })
})

describe('trail.store — deleteTrail', () => {
  it('apaga na API e tira da lista (id numérico ou texto)', async () => {
    trailService.delete.mockResolvedValue('')
    const store = useTrailStore()
    store.trails = [raw(1), raw(2)]
    store.currentTrail = raw(2)
    expect(await store.deleteTrail('2')).toBe(true)
    expect(trailService.delete).toHaveBeenCalledWith('2')
    expect(store.trailsList.map((t) => t.id)).toEqual([1])
    expect(store.currentTrail).toBeNull()
  })

  it('propaga erro e mantém a lista', async () => {
    trailService.delete.mockRejectedValue(new Error('x'))
    const store = useTrailStore()
    store.trails = [raw(1)]
    await expect(store.deleteTrail(1)).rejects.toThrow()
    expect(store.trailsList).toHaveLength(1)
    expect(store.hasError).toBe('Erro ao deletar trilha')
  })
})

describe('trail.store — utilitários', () => {
  it('clearError limpa o erro', async () => {
    trailService.show.mockRejectedValue(new Error('x'))
    const store = useTrailStore()
    await expect(store.fetchTrail(1)).rejects.toThrow()
    store.clearError()
    expect(store.hasError).toBeNull()
  })

  it('resetCurrentTrail zera a trilha atual', () => {
    const store = useTrailStore()
    store.currentTrail = raw(1)
    store.resetCurrentTrail()
    expect(store.currentTrail).toBeNull()
  })

  it('não lê mais trilhas do localStorage (a simulação antiga)', () => {
    localStorage.setItem('user_trails', JSON.stringify([{ id: 99, name: 'antiga' }]))
    expect(useTrailStore().trailsList).toEqual([])
    localStorage.removeItem('user_trails')
  })
})
