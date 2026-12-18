import { describe, it, expect, vi, beforeEach } from 'vitest'
import { ref } from 'vue'
import { useAchievementsManage, diffCriteria } from '@/composables/useAchievementsManage'
import api from '@/lib/axios'

// O service roda de verdade: só o HTTP é simulado.
vi.mock('@/lib/axios', () => ({
  default: { get: vi.fn(), post: vi.fn(), put: vi.fn(), patch: vi.fn(), delete: vi.fn() },
}))

function make(overrides = {}) {
  const deps = {
    achievements: ref([]),
    isLoading: ref(false),
    error: ref(''),
    toast: { success: vi.fn(), error: vi.fn() },
    t: (key) => key,
    ...overrides,
  }
  return { ...useAchievementsManage(deps), ...deps }
}

const payload = (criteria) => ({ name: 'Maratonista', level: 'GOLD', is_active: true, criteria })
const saved = (...rows) => api.get.mockResolvedValue({ data: { data: rows } })
const calls = (method) => api[method].mock.calls

beforeEach(() => {
  vi.clearAllMocks()
  api.get.mockResolvedValue({ data: { data: [] } })
  api.post.mockResolvedValue({ data: { data: { id: 50 } } })
  api.patch.mockResolvedValue({ data: {} })
  api.delete.mockResolvedValue({ data: {} })
})

describe('diffCriteria', () => {
  it('separa criar, atualizar e remover', () => {
    const result = diffCriteria(
      [
        { id: 1, metric: 'EXAMS_PASSED', target_value: 2 },
        { id: 2, metric: 'COURSES_COMPLETED', target_value: 5 },
        { id: 3, metric: 'VIDEO_ACTIVE_DAYS', target_value: 9 },
      ],
      [
        { id: 1, metric: 'EXAMS_PASSED', target_value: 2 },
        { id: 2, metric: 'COURSES_COMPLETED', target_value: 8 },
        { metric: 'TRAILS_COMPLETED', target_value: 1 },
      ],
    )

    expect(result.toUpdate).toEqual([{ id: 2, metric: 'COURSES_COMPLETED', target_value: 8 }])
    expect(result.toCreate).toEqual([{ metric: 'TRAILS_COMPLETED', target_value: 1 }])
    expect(result.toDelete).toEqual([{ id: 3, metric: 'VIDEO_ACTIVE_DAYS', target_value: 9 }])
  })

  it('meta numérica em texto não conta como alteração', () => {
    const result = diffCriteria(
      [{ id: 1, metric: 'EXAMS_PASSED', target_value: 2 }],
      [{ id: 1, metric: 'EXAMS_PASSED', target_value: '2' }],
    )

    expect(result).toEqual({ toCreate: [], toUpdate: [], toDelete: [] })
  })

  it('sem id mas igual a um salvo que ninguém reivindicou: reaproveita, não duplica', () => {
    const result = diffCriteria(
      [{ id: 4, metric: 'EXAMS_PASSED', target_value: 2 }],
      [{ metric: 'EXAMS_PASSED', target_value: 2 }],
    )

    expect(result).toEqual({ toCreate: [], toUpdate: [], toDelete: [] })
  })

  it('id que já não existe no servidor: recria', () => {
    const result = diffCriteria([], [{ id: 9, metric: 'EXAMS_PASSED', target_value: 2 }])

    expect(result.toCreate).toHaveLength(1)
  })
})

describe('useAchievementsManage — fetchAchievements', () => {
  it('sucesso: popula achievements, normaliza o nível e desliga loading', async () => {
    api.get.mockResolvedValue({ data: { data: [{ id: 1, level: 'gold' }] } })
    const { achievements, isLoading, fetchAchievements } = make()

    await fetchAchievements()

    expect(calls('get')[0][0]).toBe('/achievements/list')
    expect(achievements.value).toEqual([{ id: 1, level: 'GOLD' }])
    expect(isLoading.value).toBe(false)
  })

  it('aceita o corpo como array, paginado ou vazio', async () => {
    const { achievements, fetchAchievements } = make()

    api.get.mockResolvedValueOnce({ data: [{ id: 1, level: 'gold' }] })
    await fetchAchievements()
    expect(achievements.value).toEqual([{ id: 1, level: 'GOLD' }])

    api.get.mockResolvedValueOnce({ data: { data: { data: [{ id: 2, level: 'silver' }] } } })
    await fetchAchievements()
    expect(achievements.value).toEqual([{ id: 2, level: 'SILVER' }])

    api.get.mockResolvedValueOnce({ data: null })
    await fetchAchievements()
    expect(achievements.value).toEqual([])
  })

  it('erro: seta mensagem de erro', async () => {
    api.get.mockRejectedValue(new Error('fail'))
    const { error, fetchAchievements } = make()

    await fetchAchievements()

    expect(error.value).not.toBe('')
  })
})

describe('useAchievementsManage — loadCriteria', () => {
  it('busca os critérios salvos da conquista', async () => {
    saved({ id: 11, metric: 'courses_completed', target_value: 5 })
    const { loadCriteria } = make()

    const result = await loadCriteria(3)

    expect(api.get).toHaveBeenCalledWith('/achievements-criteria/list', { params: { achievement_id: 3, perPage: 'all' } })
    expect(result).toEqual([{ id: 11, metric: 'COURSES_COMPLETED', target_value: 5 }])
  })

  it('erro: toasta e relança', async () => {
    api.get.mockRejectedValue(new Error('fail'))
    const { loadCriteria, toast } = make()

    await expect(loadCriteria(3)).rejects.toThrow('fail')
    expect(toast.error).toHaveBeenCalledWith('achievements_manage.error_load_criteria')
  })
})

describe('useAchievementsManage — criar', () => {
  it('cria a conquista sem criteria e depois um critério por regra, com o id devolvido', async () => {
    const { saveAchievement, toast } = make()

    await saveAchievement(
      payload([
        { metric: 'COURSES_COMPLETED', target_value: 5 },
        { metric: 'EXAMS_PASSED', target_value: 2 },
      ]),
    )

    expect(calls('post')).toEqual([
      ['/achievements/create', { name: 'Maratonista', level: 'gold', is_active: true }],
      ['/achievements-criteria/create', { achievement_id: 50, metric: 'courses_completed', target_value: 5 }],
      ['/achievements-criteria/create', { achievement_id: 50, metric: 'exams_passed', target_value: 2 }],
    ])
    expect(toast.success).toHaveBeenCalledWith('achievements_manage.success_create')
    expect(api.delete).not.toHaveBeenCalled()
  })

  it('aceita o id sem o envelope data', async () => {
    api.post.mockResolvedValueOnce({ data: { id: 61 } })
    const { saveAchievement } = make()

    await saveAchievement(payload([{ metric: 'EXAMS_PASSED', target_value: 1 }]))

    expect(calls('post')[1][1].achievement_id).toBe(61)
  })

  it('sem criteria no payload cria só a conquista', async () => {
    const { saveAchievement } = make()

    await saveAchievement({ name: 'X' })

    expect(calls('post')).toEqual([['/achievements/create', { name: 'X' }]])
  })

  it('falha ao criar a conquista: toasta erro e não cria critérios', async () => {
    api.post.mockRejectedValueOnce(new Error('fail'))
    const { saveAchievement, toast } = make()

    await expect(saveAchievement(payload([{ metric: 'EXAMS_PASSED', target_value: 1 }]))).rejects.toThrow('fail')

    expect(toast.error).toHaveBeenCalledWith('achievements_manage.error_create')
    expect(api.post).toHaveBeenCalledTimes(1)
    expect(api.delete).not.toHaveBeenCalled()
  })

  it('falha no meio dos critérios: desfaz com DELETE /achievements/:id e toasta erro de criação', async () => {
    api.post
      .mockResolvedValueOnce({ data: { data: { id: 50 } } })
      .mockResolvedValueOnce({ data: {} })
      .mockRejectedValueOnce(new Error('criterion failed'))
    const { saveAchievement, toast } = make()

    const error = await saveAchievement(
      payload([
        { metric: 'COURSES_COMPLETED', target_value: 5 },
        { metric: 'EXAMS_PASSED', target_value: 2 },
      ]),
    ).catch((e) => e)

    expect(error.message).toBe('criterion failed')
    expect(error.orphanAchievement).toBeUndefined()
    expect(api.delete).toHaveBeenCalledWith('/achievements/50')
    expect(toast.error).toHaveBeenCalledWith('achievements_manage.error_create')
    expect(toast.success).not.toHaveBeenCalled()
  })

  it('falha no meio e o desfazer também falha: erro claro e a conquista volta para reabrir em edição', async () => {
    api.post.mockResolvedValueOnce({ data: { data: { id: 50 } } }).mockRejectedValueOnce(new Error('criterion failed'))
    api.delete.mockRejectedValueOnce(new Error('delete failed'))
    const { saveAchievement, toast } = make()

    const error = await saveAchievement(payload([{ metric: 'COURSES_COMPLETED', target_value: 5 }])).catch((e) => e)

    expect(api.delete).toHaveBeenCalledWith('/achievements/50')
    expect(toast.error).toHaveBeenCalledTimes(1)
    expect(toast.error).toHaveBeenCalledWith('achievements_manage.error_criteria_orphan')
    expect(error.orphanAchievement).toEqual({ name: 'Maratonista', level: 'GOLD', is_active: true, id: 50 })
  })
})

describe('useAchievementsManage — editar', () => {
  it('PUT da conquista sem criteria; critério novo → POST, alterado → PUT, removido → DELETE', async () => {
    saved(
      { id: 1, metric: 'exams_passed', target_value: 2 },
      { id: 2, metric: 'courses_completed', target_value: 5 },
      { id: 3, metric: 'video_active_days', target_value: 9 },
    )
    const { saveAchievement, toast } = make()

    await saveAchievement(
      payload([
        { id: 1, metric: 'EXAMS_PASSED', target_value: 2 },
        { id: 2, metric: 'COURSES_COMPLETED', target_value: 8 },
        { metric: 'TRAILS_COMPLETED', target_value: 1 },
      ]),
      7,
    )

    expect(calls('patch')).toEqual([
      ['/achievements/7', { name: 'Maratonista', level: 'gold', is_active: true }],
      ['/achievements-criteria/2', { achievement_id: 7, metric: 'courses_completed', target_value: 8 }],
    ])
    expect(calls('post')).toEqual([
      ['/achievements-criteria/create', { achievement_id: 7, metric: 'trails_completed', target_value: 1 }],
    ])
    expect(calls('delete')).toEqual([['/achievements-criteria/3']])
    expect(toast.success).toHaveBeenCalledWith('achievements_manage.success_update')
  })

  it('nada mudou nos critérios: só o PATCH da conquista', async () => {
    saved({ id: 1, metric: 'exams_passed', target_value: 2 })
    const { saveAchievement } = make()

    await saveAchievement(payload([{ id: 1, metric: 'EXAMS_PASSED', target_value: 2 }]), 7)

    expect(api.patch).toHaveBeenCalledTimes(1)
    expect(api.post).not.toHaveBeenCalled()
    expect(api.delete).not.toHaveBeenCalled()
  })

  it('erro ao salvar a conquista: toasta erro de atualização e relança', async () => {
    api.patch.mockRejectedValueOnce(new Error('fail'))
    const { saveAchievement, toast } = make()

    await expect(saveAchievement(payload([]), 7)).rejects.toThrow('fail')

    expect(toast.error).toHaveBeenCalledWith('achievements_manage.error_update')
    expect(api.get).not.toHaveBeenCalled()
  })

  it('erro ao sincronizar um critério: toasta erro de atualização e relança', async () => {
    saved({ id: 3, metric: 'video_active_days', target_value: 9 })
    api.delete.mockRejectedValueOnce(new Error('fail'))
    const { saveAchievement, toast } = make()

    await expect(saveAchievement(payload([]), 7)).rejects.toThrow('fail')

    expect(toast.error).toHaveBeenCalledWith('achievements_manage.error_update')
    expect(toast.success).not.toHaveBeenCalled()
  })

  it('conquista reaberta após criação interrompida não duplica critérios que já existem', async () => {
    saved({ id: 4, metric: 'courses_completed', target_value: 5 })
    const { saveAchievement } = make()

    await saveAchievement(
      payload([
        { metric: 'COURSES_COMPLETED', target_value: 5 },
        { metric: 'EXAMS_PASSED', target_value: 2 },
      ]),
      50,
    )

    expect(calls('post')).toEqual([
      ['/achievements-criteria/create', { achievement_id: 50, metric: 'exams_passed', target_value: 2 }],
    ])
    expect(api.delete).not.toHaveBeenCalled()
  })
})

describe('useAchievementsManage — deleteAchievement', () => {
  it('sucesso: chama DELETE /achievements/:id sem lançar', async () => {
    const { deleteAchievement } = make()

    await expect(deleteAchievement(3)).resolves.toBeUndefined()
    expect(api.delete).toHaveBeenCalledWith('/achievements/3')
  })

  it('erro: toasta erro e lança delete_failed', async () => {
    api.delete.mockRejectedValue(new Error('fail'))
    const { deleteAchievement, toast } = make()

    await expect(deleteAchievement(3)).rejects.toThrow('delete_failed')
    expect(toast.error).toHaveBeenCalled()
  })
})
