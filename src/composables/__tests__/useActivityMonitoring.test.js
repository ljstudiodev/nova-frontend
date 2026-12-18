import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { useActivityMonitoring, REFRESH_INTERVAL_MS } from '@/composables/useActivityMonitoring'

vi.mock('@/services/activity.service', () => ({
  default: { list: vi.fn() },
}))
import activityService from '@/services/activity.service'

const t = (key) => key
const rows = (from, to) => Array.from({ length: to - from + 1 }, (_, i) => ({ id: from + i }))

// Simula a API: contagem por tipo (perPage 1) e listagem paginada de `total` linhas.
function mockApi({ counts = {}, total = 0 } = {}) {
  activityService.list.mockImplementation(async (params) => {
    if (params.perPage === 1) {
      return { data: [], meta: { total: counts[params.activity_type] ?? 0 } }
    }
    const perPage = params.perPage
    const lastPage = Math.max(Math.ceil(total / perPage), 1)
    const start = (params.page - 1) * perPage + 1
    const end = Math.min(params.page * perPage, total)
    return { data: end >= start ? rows(start, end) : [], meta: { current_page: params.page, last_page: lastPage, total } }
  })
}

beforeEach(() => {
  vi.clearAllMocks()
  vi.useFakeTimers()
})

afterEach(() => vi.useRealTimers())

describe('useActivityMonitoring — estado inicial', () => {
  it('contagens zeradas, sem atividades, sem erro e sem hora de atualização', () => {
    const m = useActivityMonitoring({ t })
    expect(m.counts.value).toEqual({ CREATE: 0, UPDATE: 0, DELETE: 0 })
    expect(m.total.value).toBe(0)
    expect(m.recent.value).toEqual([])
    expect(m.error.value).toBe('')
    expect(m.lastUpdated.value).toBeNull()
    expect(m.lastUpdatedLabel.value).toBe('')
    expect(m.isLoading.value).toBe(false)
  })
})

describe('useActivityMonitoring — refresh', () => {
  it('conta cada tipo pelo meta.total (perPage 1) e soma o total', async () => {
    mockApi({ counts: { CREATE: 25, UPDATE: 10, DELETE: 5 }, total: 40 })
    const m = useActivityMonitoring({ t })

    await m.refresh()

    expect(m.counts.value).toEqual({ CREATE: 25, UPDATE: 10, DELETE: 5 })
    expect(m.total.value).toBe(40)
    for (const type of ['CREATE', 'UPDATE', 'DELETE']) {
      expect(activityService.list).toHaveBeenCalledWith({ activity_type: type, perPage: 1 })
    }
  })

  it('as recentes vêm do fim da lista, da mais nova pra mais antiga (limite 10)', async () => {
    mockApi({ total: 45 })
    const m = useActivityMonitoring({ t })

    await m.refresh()

    // 45 linhas, páginas de 10: última página tem 5 → completa com a anterior.
    expect(m.recent.value.map((r) => r.id)).toEqual([45, 44, 43, 42, 41, 40, 39, 38, 37, 36])
  })

  it('quando a última página vem cheia, não busca a anterior', async () => {
    mockApi({ total: 30 })
    const m = useActivityMonitoring({ t })

    await m.refresh()

    expect(m.recent.value.map((r) => r.id)).toEqual([30, 29, 28, 27, 26, 25, 24, 23, 22, 21])
    const listCalls = activityService.list.mock.calls.filter(([p]) => p.perPage === 10)
    expect(listCalls.map(([p]) => p.page)).toEqual([1, 3])
  })

  it('com uma única página usa só ela', async () => {
    mockApi({ total: 4 })
    const m = useActivityMonitoring({ t })

    await m.refresh()

    expect(m.recent.value.map((r) => r.id)).toEqual([4, 3, 2, 1])
    const listCalls = activityService.list.mock.calls.filter(([p]) => p.perPage === 10)
    expect(listCalls).toHaveLength(1)
  })

  it('sem nenhuma atividade, a lista de recentes fica vazia', async () => {
    mockApi({ total: 0 })
    const m = useActivityMonitoring({ t })
    await m.refresh()
    expect(m.recent.value).toEqual([])
  })

  it('marca a hora da atualização e limpa o erro', async () => {
    mockApi({ total: 1 })
    const m = useActivityMonitoring({ t })
    m.error.value = 'erro antigo'

    await m.refresh()

    expect(m.lastUpdated.value).toBeInstanceOf(Date)
    expect(m.lastUpdatedLabel.value).toMatch(/\d{2}:\d{2}:\d{2}/)
    expect(m.error.value).toBe('')
    expect(m.isLoading.value).toBe(false)
  })

  it('erro: mantém os dados já carregados, avisa e volta isLoading pra false', async () => {
    mockApi({ counts: { CREATE: 3 }, total: 3 })
    const m = useActivityMonitoring({ t })
    await m.refresh()

    activityService.list.mockRejectedValue(new Error('rede'))
    await m.refresh()

    expect(m.error.value).toBe('activity.monitoring.error_load')
    expect(m.counts.value.CREATE).toBe(3)
    expect(m.recent.value).toHaveLength(3)
    expect(m.isLoading.value).toBe(false)
  })

  it('não começa outra atualização enquanto a anterior está em andamento', async () => {
    let resolve
    activityService.list.mockReturnValue(new Promise((r) => (resolve = r)))
    const m = useActivityMonitoring({ t })

    const first = m.refresh()
    expect(m.isLoading.value).toBe(true)
    const callsDuring = activityService.list.mock.calls.length

    await m.refresh()
    expect(activityService.list.mock.calls.length).toBe(callsDuring)

    resolve({ data: [], meta: { total: 0, last_page: 1 } })
    await first
    expect(m.isLoading.value).toBe(false)
  })
})

describe('useActivityMonitoring — atualização automática', () => {
  it('start carrega na hora e repete a cada intervalo', async () => {
    mockApi({ total: 1 })
    const m = useActivityMonitoring({ t })

    await m.start()
    const afterStart = activityService.list.mock.calls.length
    expect(afterStart).toBeGreaterThan(0)

    await vi.advanceTimersByTimeAsync(REFRESH_INTERVAL_MS)
    expect(activityService.list.mock.calls.length).toBeGreaterThan(afterStart)

    m.stop()
  })

  it('stop interrompe a atualização automática', async () => {
    mockApi({ total: 1 })
    const m = useActivityMonitoring({ t })
    await m.start()
    m.stop()
    const afterStop = activityService.list.mock.calls.length

    await vi.advanceTimersByTimeAsync(REFRESH_INTERVAL_MS * 3)

    expect(activityService.list.mock.calls.length).toBe(afterStop)
  })

  it('chamar start de novo não duplica o intervalo', async () => {
    mockApi({ total: 1 })
    const m = useActivityMonitoring({ t })
    await m.start()
    await m.start()
    const before = activityService.list.mock.calls.length

    await vi.advanceTimersByTimeAsync(REFRESH_INTERVAL_MS)
    const perTick = activityService.list.mock.calls.length - before

    // Uma única atualização por tick (3 contagens + 1 recente, com 1 página).
    expect(perTick).toBe(4)
    m.stop()
  })

  it('stop sem start é inofensivo', () => {
    const m = useActivityMonitoring({ t })
    expect(() => m.stop()).not.toThrow()
  })
})
