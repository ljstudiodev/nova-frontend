import { describe, it, expect, vi, beforeEach } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'
import { useAchievements } from '@/composables/useAchievements'
import { useAchievementStore } from '@/stores/achievement.store'

vi.mock('@/services/achievement.service', () => ({
  default: { catalog: vi.fn(), earned: vi.fn(), markSeen: vi.fn() },
}))

import achievementService from '@/services/achievement.service'

function makeAchievement(overrides = {}) {
  return {
    id: 1,
    family_key: 'maratonista',
    name: 'Maratonista Bronze',
    description: 'Conclua 10 cursos',
    icon_key: '/x.png',
    level: 'BRONZE',
    earned: false,
    earned_at: null,
    is_new: false,
    criteria: [{ metric: 'COURSES_COMPLETED', target_value: 10, current_value: 0 }],
    ...overrides,
  }
}

beforeEach(() => {
  setActivePinia(createPinia())
  vi.clearAllMocks()
})

describe('useAchievements — estado inicial', () => {
  it('achievements inicia vazio e loading false', () => {
    const { achievements, loading, error } = useAchievements()
    expect(achievements.value).toEqual([])
    expect(loading.value).toBe(false)
    expect(error.value).toBe('')
  })
})

describe('useAchievements — fetchCatalog', () => {
  it('sucesso: popula achievements e desliga loading', async () => {
    achievementService.catalog.mockResolvedValue([makeAchievement()])
    const { achievements, loading, fetchCatalog } = useAchievements()

    await fetchCatalog(1)

    expect(achievements.value).toHaveLength(1)
    expect(loading.value).toBe(false)
  })

  it('erro: seta mensagem de erro e não lança', async () => {
    achievementService.catalog.mockRejectedValue(new Error('fail'))
    const { error, fetchCatalog } = useAchievements()

    await fetchCatalog(1)

    expect(error.value).not.toBe('')
  })

  it('erro: a mensagem vem do i18n (t) quando informado', async () => {
    achievementService.catalog.mockRejectedValue(new Error('fail'))
    const t = vi.fn((key) => 'T:' + key)
    const { error, fetchCatalog } = useAchievements({ t })

    await fetchCatalog(1)

    expect(t).toHaveBeenCalledWith('achievements.error_load')
    expect(error.value).toBe('T:achievements.error_load')
  })
})

describe('useAchievements — families (agrupamento por family_key)', () => {
  it('agrupa por family_key ordenando por nível BRONZE→PLATINUM', async () => {
    achievementService.catalog.mockResolvedValue([
      makeAchievement({ id: 2, level: 'GOLD', earned: false }),
      makeAchievement({ id: 1, level: 'BRONZE', earned: true, earned_at: '2025-01-01' }),
      makeAchievement({ id: 3, level: 'SILVER', earned: true, earned_at: '2025-02-01' }),
    ])
    const { families, fetchCatalog } = useAchievements()
    await fetchCatalog(1)

    expect(families.value).toHaveLength(1)
    const family = families.value[0]
    expect(family.levels.map((l) => l.level)).toEqual(['BRONZE', 'SILVER', 'GOLD'])
    expect(family.earnedCount).toBe(2)
    expect(family.totalCount).toBe(3)
  })

  it('highestEarned é o nível mais alto conquistado; nextLocked é a próxima conquista não conquistada', async () => {
    achievementService.catalog.mockResolvedValue([
      makeAchievement({ id: 1, level: 'BRONZE', earned: true }),
      makeAchievement({ id: 2, level: 'SILVER', earned: true }),
      makeAchievement({ id: 3, level: 'GOLD', earned: false }),
    ])
    const { families, fetchCatalog } = useAchievements()
    await fetchCatalog(1)

    const family = families.value[0]
    expect(family.highestEarned.level).toBe('SILVER')
    expect(family.nextLocked.level).toBe('GOLD')
  })

  it('quando nada foi conquistado, highestEarned é null e displayAchievement é a primeira conquista', async () => {
    achievementService.catalog.mockResolvedValue([makeAchievement({ level: 'BRONZE', earned: false })])
    const { families, fetchCatalog } = useAchievements()
    await fetchCatalog(1)

    const family = families.value[0]
    expect(family.highestEarned).toBeNull()
    expect(family.displayAchievement.level).toBe('BRONZE')
  })

  it('quando todos os níveis foram conquistados, nextLocked é null', async () => {
    achievementService.catalog.mockResolvedValue([
      makeAchievement({ id: 1, level: 'BRONZE', earned: true }),
      makeAchievement({ id: 2, level: 'SILVER', earned: true }),
    ])
    const { families, fetchCatalog } = useAchievements()
    await fetchCatalog(1)

    expect(families.value[0].nextLocked).toBeNull()
  })
})

describe('useAchievements — contadores gerais', () => {
  it('earnedCount e totalCount refletem o catálogo completo', async () => {
    achievementService.catalog.mockResolvedValue([
      makeAchievement({ id: 1, earned: true }),
      makeAchievement({ id: 2, earned: false }),
    ])
    const { earnedCount, totalCount, fetchCatalog } = useAchievements()
    await fetchCatalog(1)

    expect(earnedCount.value).toBe(1)
    expect(totalCount.value).toBe(2)
  })
})

describe('useAchievements — celebração de novas conquistas', () => {
  it('newlyEarned lista apenas conquistas conquistadas e marcadas como is_new', async () => {
    achievementService.catalog.mockResolvedValue([
      makeAchievement({ id: 1, earned: true, is_new: true }),
      makeAchievement({ id: 2, earned: true, is_new: false }),
      makeAchievement({ id: 3, earned: false, is_new: true }),
    ])
    const { newlyEarned, fetchCatalog } = useAchievements()
    await fetchCatalog(1)

    expect(newlyEarned.value).toHaveLength(1)
    expect(newlyEarned.value[0].id).toBe(1)
  })

  it('dismissNewAchievement chama o seen-at, desliga is_new e guarda seen_at', async () => {
    achievementService.catalog.mockResolvedValue([makeAchievement({ id: 1, earned: true, is_new: true })])
    achievementService.markSeen.mockResolvedValue({})
    const { achievements, newlyEarned, dismissNewAchievement, fetchCatalog } = useAchievements()
    await fetchCatalog(1)

    const result = await dismissNewAchievement(1)

    expect(result).toBe(true)
    expect(achievementService.markSeen).toHaveBeenCalledWith(1)
    expect(newlyEarned.value).toHaveLength(0)
    expect(achievements.value[0].seen_at).not.toBeNull()
  })

  it('dismissNewAchievement é otimista: is_new já está desligado enquanto a chamada está pendente', async () => {
    achievementService.catalog.mockResolvedValue([makeAchievement({ id: 1, earned: true, is_new: true })])
    let resolve
    achievementService.markSeen.mockReturnValue(new Promise((r) => (resolve = r)))
    const { newlyEarned, dismissNewAchievement, fetchCatalog } = useAchievements()
    await fetchCatalog(1)

    const pending = dismissNewAchievement(1)
    expect(newlyEarned.value).toHaveLength(0)

    resolve({})
    await pending
  })

  it('dismissNewAchievement desfaz is_new quando a chamada falha (não 422)', async () => {
    achievementService.catalog.mockResolvedValue([makeAchievement({ id: 1, earned: true, is_new: true })])
    achievementService.markSeen.mockRejectedValue({ response: { status: 500 } })
    const { achievements, newlyEarned, dismissNewAchievement, fetchCatalog } = useAchievements()
    await fetchCatalog(1)

    const result = await dismissNewAchievement(1)

    expect(result).toBe(false)
    expect(newlyEarned.value).toHaveLength(1)
    expect(achievements.value[0].seen_at).toBeFalsy()
  })

  it('dismissNewAchievement desfaz is_new em erro sem resposta (rede)', async () => {
    achievementService.catalog.mockResolvedValue([makeAchievement({ id: 1, earned: true, is_new: true })])
    achievementService.markSeen.mockRejectedValue(new Error('network'))
    const { newlyEarned, dismissNewAchievement, fetchCatalog } = useAchievements()
    await fetchCatalog(1)

    await dismissNewAchievement(1)

    expect(newlyEarned.value).toHaveLength(1)
  })

  it('dismissNewAchievement com 422 não quebra: a conquista fica como vista, sem erro de tela', async () => {
    achievementService.catalog.mockResolvedValue([makeAchievement({ id: 1, earned: true, is_new: true })])
    achievementService.markSeen.mockRejectedValue({ response: { status: 422 } })
    const { error, newlyEarned, dismissNewAchievement, fetchCatalog } = useAchievements()
    await fetchCatalog(1)

    const result = await dismissNewAchievement(1)

    expect(result).toBe(false)
    expect(newlyEarned.value).toHaveLength(0)
    expect(error.value).toBe('')
  })

  it('dismissNewAchievement ignora id inexistente e conquista que já não é nova', async () => {
    achievementService.catalog.mockResolvedValue([makeAchievement({ id: 1, earned: true, is_new: false })])
    const { dismissNewAchievement, fetchCatalog } = useAchievements()
    await fetchCatalog(1)

    expect(await dismissNewAchievement(99)).toBe(false)
    expect(await dismissNewAchievement(1)).toBe(false)
    expect(achievementService.markSeen).not.toHaveBeenCalled()
  })
})

describe('useAchievements — estado compartilhado com o aviso global', () => {
  it('as conquistas novas do catálogo saem da fila do toast (o modal as celebra)', async () => {
    achievementService.catalog.mockResolvedValue([makeAchievement({ id: 1, earned: true, is_new: true })])
    const store = useAchievementStore()
    store.queue.push(makeAchievement({ id: 1, earned: true, is_new: true }))
    const { fetchCatalog } = useAchievements()

    await fetchCatalog(1)

    expect(store.queue).toEqual([])
  })

  it('abrir /achievements (fetchCatalog) some com o aviso agrupado: o modal assume sem toast duplicado', async () => {
    achievementService.catalog.mockResolvedValue([makeAchievement({ id: 1, earned: true, is_new: true })])
    const store = useAchievementStore()
    store.groupedCount = 5
    const { fetchCatalog, newlyEarned } = useAchievements()

    await fetchCatalog(1)

    expect(store.groupedCount).toBe(0)
    expect(newlyEarned.value).toHaveLength(1)
  })

  it('o catálogo vive na store: outra instância do composable enxerga o mesmo estado', async () => {
    achievementService.catalog.mockResolvedValue([makeAchievement({ id: 1 })])
    const first = useAchievements()
    await first.fetchCatalog(1)

    expect(useAchievements().achievements.value).toHaveLength(1)
  })
})

describe('useAchievements — formato do catálogo vindo do service (níveis em maiúsculas)', () => {
  it('ganha e vista não entra em newlyEarned; ganha e não vista entra', async () => {
    achievementService.catalog.mockResolvedValue([
      makeAchievement({ id: 1, level: 'BRONZE', earned: true, earned_at: '2026-10-01', seen_at: '2026-10-01', is_new: false }),
      makeAchievement({ id: 2, level: 'SILVER', earned: true, earned_at: '2026-10-02', seen_at: null, is_new: true }),
      makeAchievement({ id: 3, level: 'GOLD', earned: false }),
    ])
    const { newlyEarned, earnedCount, fetchCatalog } = useAchievements()
    await fetchCatalog(1)

    expect(newlyEarned.value.map((a) => a.id)).toEqual([2])
    expect(earnedCount.value).toBe(2)
  })

  it('família sem nenhum nível ganho mostra o primeiro nível e o progresso do próximo', async () => {
    achievementService.catalog.mockResolvedValue([
      makeAchievement({ id: 1, level: 'BRONZE', criteria: [{ metric: 'COURSES_COMPLETED', target_value: 5, current_value: 2, percent: 40 }] }),
      makeAchievement({ id: 2, level: 'SILVER' }),
    ])
    const { families, fetchCatalog } = useAchievements()
    await fetchCatalog(1)

    const family = families.value[0]
    expect(family.highestEarned).toBeNull()
    expect(family.nextLocked.criteria[0].percent).toBe(40)
  })

  it('família completa (todos os níveis ganhos) não tem próximo nível', async () => {
    achievementService.catalog.mockResolvedValue([
      makeAchievement({ id: 1, level: 'GOLD', earned: true, criteria: [] }),
    ])
    const { families, fetchCatalog } = useAchievements()
    await fetchCatalog(1)

    expect(families.value[0].nextLocked).toBeNull()
    expect(families.value[0].highestEarned.level).toBe('GOLD')
  })

  it('exams_min_score: critério só com meta (current_value nulo) é preservado', async () => {
    achievementService.catalog.mockResolvedValue([
      makeAchievement({ id: 1, level: 'GOLD', criteria: [{ metric: 'EXAMS_MIN_SCORE', target_value: 90, current_value: null, percent: null }] }),
    ])
    const { families, fetchCatalog } = useAchievements()
    await fetchCatalog(1)

    expect(families.value[0].displayAchievement.criteria[0]).toMatchObject({ target_value: 90, current_value: null })
  })
})
