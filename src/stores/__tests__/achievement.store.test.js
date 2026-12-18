import { describe, it, expect, vi, beforeEach } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'
import { useAchievementStore, GROUP_THRESHOLD } from '@/stores/achievement.store'
import achievementService from '@/services/achievement.service'

vi.mock('@/services/achievement.service', () => ({
  default: { catalog: vi.fn(), earned: vi.fn(), markSeen: vi.fn() },
}))

const item = (overrides = {}) => ({
  id: 1,
  name: 'Maratonista Bronze',
  level: 'BRONZE',
  earned: true,
  earned_at: '2026-10-01T10:00:00Z',
  seen_at: null,
  is_new: true,
  criteria: [],
  ...overrides,
})

beforeEach(() => {
  setActivePinia(createPinia())
  vi.clearAllMocks()
})

describe('useAchievementStore — fetchCatalog', () => {
  it('guarda o catálogo e separa as ganhas', async () => {
    achievementService.catalog.mockResolvedValue([item({ id: 1 }), item({ id: 2, earned: false, is_new: false })])
    const store = useAchievementStore()

    await store.fetchCatalog(7)

    expect(achievementService.catalog).toHaveBeenCalledWith(7)
    expect(store.achievements).toHaveLength(2)
    expect(store.earned.map((a) => a.id)).toEqual([1])
    expect(store.earnedLoaded).toBe(true)
  })

  it('propaga o erro do service', async () => {
    achievementService.catalog.mockRejectedValue(new Error('fail'))
    const store = useAchievementStore()

    await expect(store.fetchCatalog(7)).rejects.toThrow('fail')
  })
})

describe('useAchievementStore — refreshEarned', () => {
  it('primeira consulta: toda conquista não vista entra na fila', async () => {
    achievementService.earned.mockResolvedValue([item({ id: 1 }), item({ id: 2, is_new: false, seen_at: 'x' })])
    const store = useAchievementStore()

    const fresh = await store.refreshEarned(7)

    expect(fresh.map((a) => a.id)).toEqual([1])
    expect(store.queue.map((a) => a.id)).toEqual([1])
    expect(store.earned).toHaveLength(2)
  })

  it('consultas seguintes: só entra na fila o que estava ausente da lista anterior', async () => {
    achievementService.earned
      .mockResolvedValueOnce([item({ id: 1, is_new: false, seen_at: 'x' })])
      .mockResolvedValueOnce([item({ id: 1, is_new: false, seen_at: 'x' }), item({ id: 2 })])
    const store = useAchievementStore()

    await store.refreshEarned(7)
    const fresh = await store.refreshEarned(7)

    expect(fresh.map((a) => a.id)).toEqual([2])
    expect(store.queue.map((a) => a.id)).toEqual([2])
  })

  it('não anuncia de novo uma conquista não vista que já era conhecida', async () => {
    achievementService.earned.mockResolvedValue([item({ id: 1 })])
    const store = useAchievementStore()

    await store.refreshEarned(7)
    store.queue = []
    const fresh = await store.refreshEarned(7)

    expect(fresh).toEqual([])
    expect(store.queue).toEqual([])
  })

  it('não duplica na fila uma conquista que já está lá', async () => {
    achievementService.earned.mockResolvedValue([item({ id: 1 })])
    const store = useAchievementStore()
    store.queue.push(item({ id: 1 }))

    await store.refreshEarned(7)

    expect(store.queue).toHaveLength(1)
  })

  it('ignora conquista que a tela de conquistas já celebra no modal', async () => {
    achievementService.earned.mockResolvedValue([item({ id: 1 })])
    const store = useAchievementStore()
    store.claimForModal([1])

    const fresh = await store.refreshEarned(7)

    expect(fresh).toEqual([])
  })

  it('atualiza no catálogo as conquistas ganhas depois do carregamento', async () => {
    achievementService.catalog.mockResolvedValue([item({ id: 2, earned: false, earned_at: null, is_new: false })])
    achievementService.earned.mockResolvedValue([item({ id: 2, earned_at: '2026-10-02T00:00:00Z' })])
    const store = useAchievementStore()

    await store.fetchCatalog(7)
    await store.refreshEarned(7)

    expect(store.achievements[0]).toMatchObject({ earned: true, earned_at: '2026-10-02T00:00:00Z', is_new: true })
  })

  it('propaga o erro do service', async () => {
    achievementService.earned.mockRejectedValue(new Error('fail'))
    const store = useAchievementStore()

    await expect(store.refreshEarned(7)).rejects.toThrow('fail')
  })
})

describe('useAchievementStore — aviso agrupado na primeira consulta', () => {
  const unseen = (count, startId = 1) => Array.from({ length: count }, (_, i) => item({ id: startId + i }))

  it('o limite é 3', () => {
    expect(GROUP_THRESHOLD).toBe(3)
  })

  it('primeira consulta com mais de 3 novas: um aviso agrupado e fila vazia', async () => {
    achievementService.earned.mockResolvedValue(unseen(4))
    const store = useAchievementStore()

    const fresh = await store.refreshEarned(7)

    expect(fresh).toHaveLength(4)
    expect(store.groupedCount).toBe(4)
    expect(store.queue).toEqual([])
  })

  it('primeira consulta com até 3 novas: fila individual, sem agrupado', async () => {
    achievementService.earned.mockResolvedValue(unseen(3))
    const store = useAchievementStore()

    await store.refreshEarned(7)

    expect(store.groupedCount).toBe(0)
    expect(store.queue).toHaveLength(3)
  })

  it('só as não vistas contam para o limite', async () => {
    achievementService.earned.mockResolvedValue([
      ...unseen(3),
      ...Array.from({ length: 5 }, (_, i) => item({ id: 10 + i, is_new: false, seen_at: 'x' })),
    ])
    const store = useAchievementStore()

    await store.refreshEarned(7)

    expect(store.groupedCount).toBe(0)
    expect(store.queue).toHaveLength(3)
  })

  it('consultas seguintes: conquistas novas continuam com toast individual, mesmo mais de 3', async () => {
    achievementService.earned.mockResolvedValueOnce([]).mockResolvedValueOnce(unseen(5))
    const store = useAchievementStore()

    await store.refreshEarned(7)
    await store.refreshEarned(7)

    expect(store.groupedCount).toBe(0)
    expect(store.queue).toHaveLength(5)
  })

  it('catálogo carregado antes conta como consulta já feita: não agrupa', async () => {
    achievementService.catalog.mockResolvedValue([])
    achievementService.earned.mockResolvedValue(unseen(4))
    const store = useAchievementStore()

    await store.fetchCatalog(7)
    await store.refreshEarned(7)

    expect(store.groupedCount).toBe(0)
    expect(store.queue).toHaveLength(4)
  })

  it('dismissGrouped esconde o aviso sem marcar nada como visto', async () => {
    achievementService.earned.mockResolvedValue(unseen(4))
    const store = useAchievementStore()
    await store.refreshEarned(7)

    store.dismissGrouped()

    expect(store.groupedCount).toBe(0)
    expect(achievementService.markSeen).not.toHaveBeenCalled()
  })

  it('claimForModal (a tela de conquistas assume) também some com o agrupado', async () => {
    achievementService.earned.mockResolvedValue(unseen(4))
    const store = useAchievementStore()
    await store.refreshEarned(7)

    store.claimForModal([1, 2, 3, 4])

    expect(store.groupedCount).toBe(0)
  })

  it('as novas do agrupado não voltam em consultas seguintes', async () => {
    achievementService.earned.mockResolvedValue(unseen(4))
    const store = useAchievementStore()
    await store.refreshEarned(7)
    store.dismissGrouped()

    await store.refreshEarned(7)

    expect(store.groupedCount).toBe(0)
    expect(store.queue).toEqual([])
  })

  it('reset zera o agrupado', async () => {
    achievementService.earned.mockResolvedValue(unseen(4))
    const store = useAchievementStore()
    await store.refreshEarned(7)

    store.reset()

    expect(store.groupedCount).toBe(0)
  })
})

describe('useAchievementStore — claimForModal', () => {
  it('tira da fila os ids que o modal assume, sem repetir ids já registrados', () => {
    const store = useAchievementStore()
    store.queue.push(item({ id: 1 }), item({ id: 2 }))

    store.claimForModal([1])
    store.claimForModal([1])

    expect(store.queue.map((a) => a.id)).toEqual([2])
  })
})

describe('useAchievementStore — markSeen', () => {
  async function loaded() {
    achievementService.catalog.mockResolvedValue([item({ id: 1 })])
    const store = useAchievementStore()
    await store.fetchCatalog(7)
    return store
  }

  it('sucesso: zera is_new e guarda seen_at no catálogo e nas ganhas', async () => {
    achievementService.markSeen.mockResolvedValue({})
    const store = await loaded()

    expect(await store.markSeen(1)).toBe(true)

    expect(achievementService.markSeen).toHaveBeenCalledWith(1)
    expect(store.achievements[0].is_new).toBe(false)
    expect(store.achievements[0].seen_at).not.toBeNull()
    expect(store.earned[0].seen_at).not.toBeNull()
  })

  it('é otimista: is_new já está desligado com a chamada pendente', async () => {
    let resolve
    achievementService.markSeen.mockReturnValue(new Promise((r) => (resolve = r)))
    const store = await loaded()

    const pending = store.markSeen(1)
    expect(store.achievements[0].is_new).toBe(false)

    resolve({})
    await pending
  })

  it('falha (não 422): desfaz is_new', async () => {
    achievementService.markSeen.mockRejectedValue({ response: { status: 500 } })
    const store = await loaded()

    expect(await store.markSeen(1)).toBe(false)

    expect(store.achievements[0].is_new).toBe(true)
  })

  it('falha sem resposta (rede): desfaz is_new', async () => {
    achievementService.markSeen.mockRejectedValue(new Error('network'))
    const store = await loaded()

    await store.markSeen(1)

    expect(store.achievements[0].is_new).toBe(true)
  })

  it('422: segue como vista, sem desfazer', async () => {
    achievementService.markSeen.mockRejectedValue({ response: { status: 422 } })
    const store = await loaded()

    expect(await store.markSeen(1)).toBe(false)

    expect(store.achievements[0].is_new).toBe(false)
  })

  it('id inexistente ou que já não é novo: não chama a API', async () => {
    const store = await loaded()
    store.achievements[0].is_new = false
    store.earned[0].is_new = false

    expect(await store.markSeen(99)).toBe(false)
    expect(await store.markSeen(1)).toBe(false)
    expect(achievementService.markSeen).not.toHaveBeenCalled()
  })
})

describe('useAchievementStore — dismissQueued e reset', () => {
  it('dismissQueued tira da fila e marca como vista', async () => {
    achievementService.earned.mockResolvedValue([item({ id: 1 })])
    achievementService.markSeen.mockResolvedValue({})
    const store = useAchievementStore()
    await store.refreshEarned(7)

    expect(await store.dismissQueued(1)).toBe(true)

    expect(store.queue).toEqual([])
    expect(achievementService.markSeen).toHaveBeenCalledWith(1)
  })

  it('dismissQueued mantém a conquista fora da fila mesmo se a gravação falhar', async () => {
    achievementService.earned.mockResolvedValue([item({ id: 1 })])
    achievementService.markSeen.mockRejectedValue({ response: { status: 500 } })
    const store = useAchievementStore()
    await store.refreshEarned(7)

    await store.dismissQueued(1)
    await store.refreshEarned(7)

    expect(store.queue).toEqual([])
  })

  it('reset limpa todo o estado', async () => {
    achievementService.earned.mockResolvedValue([item({ id: 1 })])
    const store = useAchievementStore()
    await store.refreshEarned(7)

    store.reset()

    expect(store.achievements).toEqual([])
    expect(store.earned).toEqual([])
    expect(store.queue).toEqual([])
    expect(store.earnedLoaded).toBe(false)
  })
})
