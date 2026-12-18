import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/lib/axios', () => ({
  default: { get: vi.fn(), post: vi.fn(), put: vi.fn(), patch: vi.fn(), delete: vi.fn() },
}))

import api from '@/lib/axios'

beforeEach(() => {
  vi.clearAllMocks()
  vi.resetModules()
})

const CATALOG = [
  { id: 1, family_key: 'maratonista', name: 'Maratonista Bronze', level: 'bronze', icon_key: 'medal', background_color: '#1e40af', is_active: true, description: 'd1' },
  { id: 2, family_key: 'maratonista', name: 'Maratonista Prata', level: 'silver', icon_key: 'medal', background_color: '#1e40af', is_active: true, description: 'd2' },
  { id: 3, family_key: 'maratonista', name: 'Maratonista Ouro', level: 'gold', icon_key: 'medal', background_color: '#1e40af', is_active: true, description: 'd3' },
  { id: 4, family_key: 'nota', name: 'Nota Máxima', level: 'gold', icon_key: 'star', background_color: '#991b1b', is_active: true, description: 'd4' },
]

function mockApi({ earned = [], progress = [], progressError = null } = {}) {
  api.get.mockImplementation((url) => {
    if (url === '/achievements/list') return Promise.resolve({ data: { data: CATALOG } })
    if (url.startsWith('/users/')) return Promise.resolve({ data: { data: { id: 7, achievements: earned } } })
    if (url === '/user-achievements/progress') {
      return progressError ? Promise.reject(progressError) : Promise.resolve({ data: { data: progress } })
    }
    return Promise.reject(new Error('unexpected ' + url))
  })
}

async function load() {
  return (await import('@/services/achievement.service')).default
}

describe('catalog', () => {
  it('chama as três rotas do contrato real e nunca /users/:id/achievements', async () => {
    const achievementService = await load()
    mockApi()

    await achievementService.catalog(7)

    expect(api.get).toHaveBeenCalledWith('/achievements/list', { params: { is_active: 1, perPage: 'all' } })
    expect(api.get).toHaveBeenCalledWith('/users/7')
    expect(api.get).toHaveBeenCalledWith('/user-achievements/progress', { params: { user_id: 7 } })
    expect(api.get).not.toHaveBeenCalledWith('/users/7/achievements')
  })

  it('ganha e vista: earned true, is_new false, sem progresso', async () => {
    const achievementService = await load()
    mockApi({ earned: [{ id: 1, earned_at: '2026-10-01T10:00:00Z', seen_at: '2026-10-01T10:05:00Z' }] })

    const [bronze] = await achievementService.catalog(7)

    expect(bronze).toMatchObject({
      id: 1,
      earned: true,
      earned_at: '2026-10-01T10:00:00Z',
      seen_at: '2026-10-01T10:05:00Z',
      is_new: false,
      criteria: [],
    })
  })

  it('ganha e não vista: is_new true', async () => {
    const achievementService = await load()
    mockApi({ earned: [{ id: 1, earned_at: '2026-10-01T10:00:00Z', seen_at: null }] })

    const [bronze] = await achievementService.catalog(7)

    expect(bronze).toMatchObject({ earned: true, seen_at: null, is_new: true })
  })

  it('ganha sem o campo seen_at na resposta conta como não vista', async () => {
    const achievementService = await load()
    mockApi({ earned: [{ id: 1, earned_at: '2026-10-01T10:00:00Z' }] })

    const [bronze] = await achievementService.catalog(7)

    expect(bronze.is_new).toBe(true)
  })

  it('não ganha: earned false, is_new false, datas nulas', async () => {
    const achievementService = await load()
    mockApi()

    const [bronze] = await achievementService.catalog(7)

    expect(bronze).toMatchObject({ earned: false, earned_at: null, seen_at: null, is_new: false })
  })

  it('normaliza o nível para maiúsculas e mantém os demais campos do catálogo', async () => {
    const achievementService = await load()
    mockApi()

    const result = await achievementService.catalog(7)

    expect(result.map((a) => a.level)).toEqual(['BRONZE', 'SILVER', 'GOLD', 'GOLD'])
    expect(result[0]).toMatchObject({
      family_key: 'maratonista',
      name: 'Maratonista Bronze',
      description: 'd1',
      icon_key: 'medal',
      background_color: '#1e40af',
    })
  })

  it('anexa o progresso só ao próximo nível não ganho e normaliza a métrica', async () => {
    const achievementService = await load()
    mockApi({
      earned: [{ id: 1, earned_at: 'x', seen_at: 'y' }],
      progress: [{ id: 2, family_key: 'maratonista', rules: [{ metric: 'courses_completed', current: 3, target: 5, percent: 60 }] }],
    })

    const result = await achievementService.catalog(7)

    expect(result[1].criteria).toEqual([{ metric: 'COURSES_COMPLETED', target_value: 5, current_value: 3, percent: 60 }])
    expect(result[2].criteria).toEqual([])
  })

  it('família 100% ganha não aparece no progresso e fica sem critérios', async () => {
    const achievementService = await load()
    mockApi({ earned: [{ id: 4, earned_at: 'x', seen_at: 'y' }], progress: [] })

    const result = await achievementService.catalog(7)

    expect(result[3]).toMatchObject({ earned: true, criteria: [] })
  })

  it('exams_min_score vem só com a meta (current e percent nulos)', async () => {
    const achievementService = await load()
    mockApi({ progress: [{ id: 4, rules: [{ metric: 'exams_min_score', current: null, target: 90, percent: null }] }] })

    const result = await achievementService.catalog(7)

    expect(result[3].criteria).toEqual([{ metric: 'EXAMS_MIN_SCORE', target_value: 90, current_value: null, percent: null }])
  })

  it('progresso 403 (Trainer/Manager/Director): segue sem progresso', async () => {
    const achievementService = await load()
    mockApi({ progressError: { response: { status: 403 } } })

    const result = await achievementService.catalog(7)

    expect(result).toHaveLength(4)
    expect(result.every((a) => a.criteria.length === 0)).toBe(true)
  })

  it('outro erro HTTP no progresso propaga', async () => {
    const achievementService = await load()
    mockApi({ progressError: { response: { status: 500 } } })

    await expect(achievementService.catalog(7)).rejects.toBeDefined()
  })

  it('erro de rede sem resposta no progresso propaga', async () => {
    const achievementService = await load()
    mockApi({ progressError: new Error('network') })

    await expect(achievementService.catalog(7)).rejects.toThrow('network')
  })

  it('aceita respostas sem o envelope data e usuário sem achievements', async () => {
    const achievementService = await load()
    api.get.mockImplementation((url) => {
      if (url === '/achievements/list') return Promise.resolve({ data: CATALOG })
      if (url.startsWith('/users/')) return Promise.resolve({ data: { id: 7 } })
      return Promise.resolve({ data: [] })
    })

    const result = await achievementService.catalog(7)

    expect(result).toHaveLength(4)
    expect(result.every((a) => !a.earned)).toBe(true)
  })
})

describe('buildCatalog', () => {
  it('sem argumentos devolve lista vazia', async () => {
    const { buildCatalog } = await import('@/services/achievement.service')
    expect(buildCatalog()).toEqual([])
  })

  it('regra sem current/target vira critério com valores nulos', async () => {
    const { buildCatalog } = await import('@/services/achievement.service')
    const result = buildCatalog([{ id: 9, family_key: 'x' }], [], [{ id: 9, rules: [{ metric: 'video_active_days' }] }])

    expect(result[0].criteria).toEqual([{ metric: 'VIDEO_ACTIVE_DAYS', target_value: null, current_value: null, percent: null }])
  })

  it('nível nulo continua nulo', async () => {
    const { buildCatalog } = await import('@/services/achievement.service')
    expect(buildCatalog([{ id: 9, level: null }])[0].level).toBeNull()
  })

  it('progresso sem rules vira lista vazia', async () => {
    const { buildCatalog } = await import('@/services/achievement.service')
    expect(buildCatalog([{ id: 9, level: 'gold' }], [], [{ id: 9 }])[0].criteria).toEqual([])
  })
})

describe('earned', () => {
  it('chama GET /users/:id e devolve só as ganhas no formato do catálogo', async () => {
    const achievementService = await load()
    mockApi({ earned: [{ id: 1, level: 'gold', name: 'Ouro', earned_at: 'x', seen_at: null }] })

    const result = await achievementService.earned(7)

    expect(api.get).toHaveBeenCalledWith('/users/7')
    expect(result).toEqual([
      expect.objectContaining({ id: 1, level: 'GOLD', name: 'Ouro', earned: true, earned_at: 'x', seen_at: null, is_new: true }),
    ])
  })

  it('usuário sem achievements devolve lista vazia', async () => {
    const achievementService = await load()
    api.get.mockResolvedValue({ data: { data: { id: 7 } } })

    expect(await achievementService.earned(7)).toEqual([])
  })
})

describe('buildEarned', () => {
  it('sem argumentos devolve lista vazia; ganha e vista não é nova', async () => {
    const { buildEarned } = await import('@/services/achievement.service')

    expect(buildEarned()).toEqual([])
    expect(buildEarned([{ id: 1, seen_at: 'y' }])[0]).toMatchObject({ earned: true, is_new: false })
  })
})

describe('markSeen', () => {
  it('chama PUT /achievements/:id/seen-at sem body e devolve response.data', async () => {
    const achievementService = await load()
    api.put.mockResolvedValue({ data: { id: 3 } })

    const result = await achievementService.markSeen(3)

    expect(api.put).toHaveBeenCalledWith('/achievements/3/seen-at')
    expect(result).toEqual({ id: 3 })
  })

  it('propaga o erro (ex.: 422 quando o usuário não possui a conquista)', async () => {
    const achievementService = await load()
    api.put.mockRejectedValue({ response: { status: 422 } })

    await expect(achievementService.markSeen(3)).rejects.toEqual({ response: { status: 422 } })
  })
})

describe('admin CRUD', () => {
  it('list chama GET /achievements/list e devolve array vazio como veio', async () => {
    const achievementService = await load()
    api.get.mockResolvedValue({ data: [] })

    const result = await achievementService.list()

    expect(api.get).toHaveBeenCalledWith('/achievements/list', { params: { perPage: 'all' } })
    expect(result).toEqual([])
  })

  it('list normaliza level para maiúsculas (corpo em { data: [] })', async () => {
    const achievementService = await load()
    api.get.mockResolvedValue({ data: { data: [{ id: 1, name: 'A', level: 'platinum' }, { id: 2, name: 'B', level: 'bronze' }], total: 2 } })

    const result = await achievementService.list()

    expect(result.total).toBe(2)
    expect(result.data).toEqual([{ id: 1, name: 'A', level: 'PLATINUM' }, { id: 2, name: 'B', level: 'BRONZE' }])
  })

  it('list normaliza quando o corpo é um array e quando é paginado em { data: { data: [] } }', async () => {
    const achievementService = await load()
    api.get.mockResolvedValueOnce({ data: [{ id: 1, level: 'gold' }] })
    api.get.mockResolvedValueOnce({ data: { data: { data: [{ id: 2, level: 'silver' }], current_page: 1 } } })

    const plain = await achievementService.list()
    const paged = await achievementService.list()

    expect(plain[0].level).toBe('GOLD')
    expect(paged.data.data[0].level).toBe('SILVER')
    expect(paged.data.current_page).toBe(1)
  })

  it('list devolve o corpo intacto quando não há lista (null)', async () => {
    const achievementService = await load()
    api.get.mockResolvedValue({ data: null })

    expect(await achievementService.list()).toBeNull()
  })

  it('create chama POST /achievements/create com level em minúsculas e sem criteria', async () => {
    const achievementService = await load()
    api.post.mockResolvedValue({ data: { id: 1 } })
    const payload = { name: 'Maratonista', level: 'PLATINUM', criteria: [{ metric: 'COURSES_COMPLETED', target_value: 5 }] }

    const result = await achievementService.create(payload)

    expect(api.post).toHaveBeenCalledWith('/achievements/create', { name: 'Maratonista', level: 'platinum' })
    expect(payload.level).toBe('PLATINUM')
    expect(payload.criteria).toHaveLength(1)
    expect(result).toEqual({ id: 1 })
  })

  it('update chama PUT /achievements/:id com level em minúsculas e sem criteria', async () => {
    const achievementService = await load()
    api.patch.mockResolvedValue({ data: {} })

    await achievementService.update(3, { name: 'Novo nome', level: 'GOLD', criteria: [{ metric: 'VIDEO_ACTIVE_DAYS', target_value: 10 }] })

    expect(api.patch).toHaveBeenCalledWith('/achievements/3', { name: 'Novo nome', level: 'gold' })
  })

  it('create/update sem level não inventam valores', async () => {
    const achievementService = await load()
    api.post.mockResolvedValue({ data: {} })
    api.patch.mockResolvedValue({ data: {} })

    await achievementService.create({ name: 'X' })
    await achievementService.update(3, { name: 'Y', level: null })
    await achievementService.create()

    expect(api.post).toHaveBeenNthCalledWith(1, '/achievements/create', { name: 'X' })
    expect(api.patch).toHaveBeenCalledWith('/achievements/3', { name: 'Y', level: null })
    expect(api.post).toHaveBeenNthCalledWith(2, '/achievements/create', {})
  })

  it('delete chama DELETE /achievements/:id', async () => {
    const achievementService = await load()
    api.delete.mockResolvedValue({ data: {} })

    await achievementService.delete(5)

    expect(api.delete).toHaveBeenCalledWith('/achievements/5')
  })
})

describe('critérios da conquista', () => {
  it('listCriteria chama GET /achievements-criteria/list?achievement_id e normaliza a métrica', async () => {
    const achievementService = await load()
    api.get.mockResolvedValue({ data: { data: [{ id: 11, achievement_id: 3, metric: 'courses_completed', target_value: 5 }] } })

    const result = await achievementService.listCriteria(3)

    expect(api.get).toHaveBeenCalledWith('/achievements-criteria/list', { params: { achievement_id: 3, perPage: 'all' } })
    expect(result).toEqual([{ id: 11, metric: 'COURSES_COMPLETED', target_value: 5 }])
  })

  it('listCriteria aceita array puro, corpo paginado e corpo vazio', async () => {
    const achievementService = await load()
    api.get.mockResolvedValueOnce({ data: [{ id: 1, metric: 'exams_passed', target_value: 2 }] })
    api.get.mockResolvedValueOnce({ data: { data: { data: [{ id: 2, metric: 'video_active_days', target_value: 7 }] } } })
    api.get.mockResolvedValueOnce({ data: { data: {} } })
    api.get.mockResolvedValueOnce({ data: null })

    expect((await achievementService.listCriteria(1))[0].metric).toBe('EXAMS_PASSED')
    expect((await achievementService.listCriteria(1))[0].metric).toBe('VIDEO_ACTIVE_DAYS')
    expect(await achievementService.listCriteria(1)).toEqual([])
    expect(await achievementService.listCriteria(1)).toEqual([])
  })

  it('createCriterion chama POST /achievements-criteria/create só com achievement_id, metric minúsculo e target_value', async () => {
    const achievementService = await load()
    api.post.mockResolvedValue({ data: { id: 11 } })

    const result = await achievementService.createCriterion(3, { id: 99, metric: 'EXAMS_PASSED', target_value: 2, course_id: 5 })

    expect(api.post).toHaveBeenCalledWith('/achievements-criteria/create', { achievement_id: 3, metric: 'exams_passed', target_value: 2 })
    expect(result).toEqual({ id: 11 })
  })

  it('createCriterion sem métrica não inventa valor', async () => {
    const achievementService = await load()
    api.post.mockResolvedValue({ data: {} })

    await achievementService.createCriterion(3, { target_value: 2 })

    expect(api.post).toHaveBeenCalledWith('/achievements-criteria/create', { achievement_id: 3, metric: undefined, target_value: 2 })
  })

  it('updateCriterion chama PUT /achievements-criteria/:id', async () => {
    const achievementService = await load()
    api.patch.mockResolvedValue({ data: {} })

    await achievementService.updateCriterion(11, 3, { metric: 'EXAM_MIN_SCORE', target_value: 90 })

    expect(api.patch).toHaveBeenCalledWith('/achievements-criteria/11', { achievement_id: 3, metric: 'exam_min_score', target_value: 90 })
  })

  it('deleteCriterion chama DELETE /achievements-criteria/:id', async () => {
    const achievementService = await load()
    api.delete.mockResolvedValue({ data: {} })

    await achievementService.deleteCriterion(11)

    expect(api.delete).toHaveBeenCalledWith('/achievements-criteria/11')
  })

  it('propaga o erro de rede', async () => {
    const achievementService = await load()
    api.get.mockRejectedValue(new Error('network'))

    await expect(achievementService.listCriteria(3)).rejects.toThrow('network')
  })
})
