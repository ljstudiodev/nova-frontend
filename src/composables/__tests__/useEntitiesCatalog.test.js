import { describe, it, expect, vi, beforeEach } from 'vitest'
import { useEntitiesCatalog } from '@/composables/useEntitiesCatalog'

vi.mock('@/services/entity.service', () => ({
  default: { listPaginated: vi.fn() },
}))
import entityService from '@/services/entity.service'

const t = (key) => key

beforeEach(() => vi.clearAllMocks())

describe('useEntitiesCatalog — estado inicial', () => {
  it('começa vazio, sem loading e sem erro', () => {
    const { entities, isLoading, error } = useEntitiesCatalog({ t })
    expect(entities.value).toEqual([])
    expect(isLoading.value).toBe(false)
    expect(error.value).toBe('')
  })
})

describe('useEntitiesCatalog — loadEntities', () => {
  it('pede todas as entidades numa página só', async () => {
    entityService.listPaginated.mockResolvedValue({ data: [] })
    const { loadEntities } = useEntitiesCatalog({ t })
    await loadEntities()
    expect(entityService.listPaginated).toHaveBeenCalledWith({ perPage: 'all' })
  })

  it('popula a lista a partir de response.data', async () => {
    entityService.listPaginated.mockResolvedValue({ data: [{ id: 1, name: 'A' }, { id: 2, name: 'B' }] })
    const { entities, loadEntities, error } = useEntitiesCatalog({ t })
    await loadEntities()
    expect(entities.value).toHaveLength(2)
    expect(error.value).toBe('')
  })

  it('aceita a resposta como array direto (sem .data)', async () => {
    entityService.listPaginated.mockResolvedValue([{ id: 1, name: 'A' }])
    const { entities, loadEntities } = useEntitiesCatalog({ t })
    await loadEntities()
    expect(entities.value).toEqual([{ id: 1, name: 'A' }])
  })

  it('isLoading fica true durante a chamada e volta a false no fim', async () => {
    let resolve
    entityService.listPaginated.mockReturnValue(new Promise((r) => (resolve = r)))
    const { isLoading, loadEntities } = useEntitiesCatalog({ t })

    const pending = loadEntities()
    expect(isLoading.value).toBe(true)
    resolve({ data: [] })
    await pending
    expect(isLoading.value).toBe(false)
  })

  it('erro: limpa a lista, expõe a mensagem traduzida e não lança', async () => {
    entityService.listPaginated.mockRejectedValue(new Error('rede'))
    const { entities, error, isLoading, loadEntities } = useEntitiesCatalog({ t })
    entities.value = [{ id: 1 }]

    await expect(loadEntities()).resolves.toBeUndefined()

    expect(entities.value).toEqual([])
    expect(error.value).toBe('entities_catalog.error_load')
    expect(isLoading.value).toBe(false)
  })

  it('limpa o erro anterior ao carregar de novo com sucesso', async () => {
    entityService.listPaginated.mockRejectedValueOnce(new Error('rede')).mockResolvedValueOnce({ data: [{ id: 1 }] })
    const { entities, error, loadEntities } = useEntitiesCatalog({ t })
    await loadEntities()
    expect(error.value).toBeTruthy()
    await loadEntities()
    expect(error.value).toBe('')
    expect(entities.value).toHaveLength(1)
  })
})
