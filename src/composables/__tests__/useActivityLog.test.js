import { describe, it, expect, vi, beforeEach } from 'vitest'
import { ref } from 'vue'
import {
  useActivityLog,
  useActivityDisplay,
  activitySource,
  formatDuration,
  ACTIVITY_TYPES,
} from '@/composables/useActivityLog'

vi.mock('@/services/activity.service', () => ({
  default: { list: vi.fn() },
}))
import activityService from '@/services/activity.service'

// t devolve a chave com os parâmetros, pra os testes conferirem a chave e os valores.
const t = (key, params) => (params ? `${key}:${JSON.stringify(params)}` : key)

function makeLog(filters = {}) {
  const items = ref([])
  const isLoading = ref(false)
  const error = ref('')
  const filtersRef = ref({ activity_type: '', ip_address: '', ...filters })
  const setPaginationFromMeta = vi.fn()
  const log = useActivityLog({ items, isLoading, error, filters: filtersRef, setPaginationFromMeta, t })
  return { ...log, items, isLoading, error, filtersRef, setPaginationFromMeta }
}

const rows = (from, to) => Array.from({ length: to - from + 1 }, (_, i) => ({ id: from + i }))

beforeEach(() => vi.clearAllMocks())

// ─── formatDuration ───────────────────────────────────────────────────────────

describe('formatDuration', () => {
  it('formata segundos como m:ss', () => {
    expect(formatDuration(125)).toBe('2:05')
    expect(formatDuration(59)).toBe('0:59')
    expect(formatDuration(3600)).toBe('60:00')
  })

  it('valor inválido ou negativo vira 0:00', () => {
    expect(formatDuration(null)).toBe('0:00')
    expect(formatDuration('abc')).toBe('0:00')
    expect(formatDuration(-5)).toBe('0:00')
  })

  it('aceita string numérica e ignora decimais', () => {
    expect(formatDuration('65')).toBe('1:05')
    expect(formatDuration(65.9)).toBe('1:05')
  })
})

// ─── helpers de exibição ──────────────────────────────────────────────────────

describe('useActivityDisplay', () => {
  const { typeLabel, typeBadgeClass, sourceLabel, describeActivity } = useActivityDisplay(t)

  it('typeLabel traduz os tipos conhecidos', () => {
    for (const type of ACTIVITY_TYPES) {
      expect(typeLabel(type)).toBe(`activity.types.${type}`)
    }
  })

  it('typeLabel devolve o valor cru pra tipo desconhecido', () => {
    expect(typeLabel('OUTRO')).toBe('OUTRO')
  })

  it('typeBadgeClass tem uma cor por tipo e um padrão pro desconhecido', () => {
    const classes = ACTIVITY_TYPES.map(typeBadgeClass)
    expect(new Set(classes).size).toBe(ACTIVITY_TYPES.length)
    expect(typeBadgeClass('OUTRO')).toContain('bg-zinc-100')
  })

  it('describeActivity de prova usa a tentativa (id e nota)', () => {
    const text = describeActivity({ exam_attempt: { id: 12, score: 85 }, user_progress: null })
    expect(text).toBe('activity.ref_exam:{"id":12,"score":85}')
  })

  it('describeActivity de aula usa o progresso (aula e tempo formatado)', () => {
    const text = describeActivity({ exam_attempt: null, user_progress: { lesson_id: 7, progress_time: 125 } })
    expect(text).toBe('activity.ref_lesson:{"id":7,"time":"2:05"}')
  })

  it('a tentativa de prova tem prioridade quando há os dois', () => {
    const text = describeActivity({ exam_attempt: { id: 1, score: 10 }, user_progress: { lesson_id: 2, progress_time: 5 } })
    expect(text).toContain('ref_exam')
  })

  it('describeActivity de pagamento usa transação, método e status', () => {
    const text = describeActivity({
      exam_attempt: null,
      user_progress: null,
      payment: { transaction_id: 'txn_1', payment_method: 'credit_card', status: 'paid' },
    })
    expect(text).toBe('activity.ref_payment:{"id":"txn_1","method":"credit_card","status":"paid"}')
  })

  it('sem tentativa, progresso nem pagamento mostra o texto vazio', () => {
    expect(describeActivity({ exam_attempt: null, user_progress: null, payment: null })).toBe('activity.ref_none')
    expect(describeActivity({})).toBe('activity.ref_none')
  })

  it('sourceLabel traduz a origem da atividade', () => {
    expect(sourceLabel({ payment: { transaction_id: 'x' } })).toBe('activity.sources.payment')
    expect(sourceLabel({ user_progress: { lesson_id: 1 } })).toBe('activity.sources.lesson')
    expect(sourceLabel({ exam_attempt: { id: 1 } })).toBe('activity.sources.exam')
    expect(sourceLabel({})).toBe('activity.sources.none')
  })
})

// ─── activitySource ───────────────────────────────────────────────────────────

describe('activitySource', () => {
  it('identifica a origem pela relação preenchida', () => {
    expect(activitySource({ exam_attempt: { id: 1 } })).toBe('exam')
    expect(activitySource({ user_progress: { lesson_id: 1 } })).toBe('lesson')
    expect(activitySource({ payment: { transaction_id: 'x' } })).toBe('payment')
  })

  it('prova tem prioridade sobre aula, e aula sobre pagamento', () => {
    expect(activitySource({ exam_attempt: { id: 1 }, user_progress: { lesson_id: 1 }, payment: {} })).toBe('exam')
    expect(activitySource({ user_progress: { lesson_id: 1 }, payment: {} })).toBe('lesson')
  })

  it('sem relação (ou sem atividade) devolve null', () => {
    expect(activitySource({ exam_attempt: null, user_progress: null, payment: null })).toBeNull()
    expect(activitySource(undefined)).toBeNull()
  })

  it('os tipos agora são CREATE, UPDATE e DELETE', () => {
    expect(ACTIVITY_TYPES).toEqual(['CREATE', 'UPDATE', 'DELETE'])
  })
})

// ─── loadActivities ───────────────────────────────────────────────────────────

describe('useActivityLog — loadActivities', () => {
  it('sem página, abre na ÚLTIMA página e mostra do mais novo pro mais antigo', async () => {
    activityService.list
      .mockResolvedValueOnce({ data: rows(1, 20), meta: { current_page: 1, last_page: 3, total: 45 } })
      .mockResolvedValueOnce({ data: rows(41, 45), meta: { current_page: 3, last_page: 3, total: 45 } })
    const { loadActivities, items, setPaginationFromMeta } = makeLog()

    await loadActivities()

    expect(activityService.list).toHaveBeenNthCalledWith(1, { page: 1, perPage: 20 })
    expect(activityService.list).toHaveBeenNthCalledWith(2, { page: 3, perPage: 20 })
    expect(items.value.map((i) => i.id)).toEqual([45, 44, 43, 42, 41])
    expect(setPaginationFromMeta).toHaveBeenCalledWith({ current_page: 3, last_page: 3, total: 45 })
  })

  it('com uma única página não faz segunda chamada', async () => {
    activityService.list.mockResolvedValue({ data: rows(1, 3), meta: { current_page: 1, last_page: 1, total: 3 } })
    const { loadActivities, items } = makeLog()

    await loadActivities()

    expect(activityService.list).toHaveBeenCalledTimes(1)
    expect(items.value.map((i) => i.id)).toEqual([3, 2, 1])
  })

  it('com página explícita carrega só ela, também invertida', async () => {
    activityService.list.mockResolvedValue({ data: rows(21, 40), meta: { current_page: 2, last_page: 3, total: 45 } })
    const { loadActivities, items } = makeLog()

    await loadActivities(2)

    expect(activityService.list).toHaveBeenCalledTimes(1)
    expect(activityService.list).toHaveBeenCalledWith({ page: 2, perPage: 20 })
    expect(items.value[0].id).toBe(40)
    expect(items.value).toHaveLength(20)
  })

  it('não altera o array que veio da API ao inverter', async () => {
    const original = rows(1, 3)
    activityService.list.mockResolvedValue({ data: original, meta: { last_page: 1 } })
    const { loadActivities } = makeLog()
    await loadActivities()
    expect(original.map((i) => i.id)).toEqual([1, 2, 3])
  })

  it('envia os filtros preenchidos e ignora os vazios', async () => {
    activityService.list.mockResolvedValue({ data: [], meta: { last_page: 1 } })
    const { loadActivities } = makeLog({ activity_type: 'UPDATE', ip_address: '  10.0.0.1  ' })

    await loadActivities()

    expect(activityService.list).toHaveBeenCalledWith({
      page: 1,
      perPage: 20,
      activity_type: 'UPDATE',
      ip_address: '10.0.0.1',
    })
  })

  it('filtro de IP só com espaços não é enviado', async () => {
    activityService.list.mockResolvedValue({ data: [], meta: { last_page: 1 } })
    const { loadActivities } = makeLog({ ip_address: '   ' })
    await loadActivities()
    expect(activityService.list.mock.calls[0][0]).not.toHaveProperty('ip_address')
  })

  it('resposta sem data/meta vira lista vazia', async () => {
    activityService.list.mockResolvedValue({})
    const { loadActivities, items, setPaginationFromMeta } = makeLog()
    await loadActivities()
    expect(items.value).toEqual([])
    expect(setPaginationFromMeta).toHaveBeenCalledWith({})
  })

  it('isLoading fica true durante a carga e volta a false', async () => {
    let resolve
    activityService.list.mockReturnValue(new Promise((r) => (resolve = r)))
    const { loadActivities, isLoading } = makeLog()

    const pending = loadActivities()
    expect(isLoading.value).toBe(true)
    resolve({ data: [], meta: { last_page: 1 } })
    await pending
    expect(isLoading.value).toBe(false)
  })

  it('erro 422 (IP inválido): mensagem de filtro inválido, lista vazia, sem lançar', async () => {
    activityService.list.mockRejectedValue({ response: { status: 422 } })
    const { loadActivities, error, items, isLoading } = makeLog()
    items.value = [{ id: 1 }]

    await expect(loadActivities()).resolves.toBeUndefined()

    expect(error.value).toBe('activity.logs.error_filter')
    expect(items.value).toEqual([])
    expect(isLoading.value).toBe(false)
  })

  it('erro já normalizado com status 422 também vira mensagem de filtro', async () => {
    activityService.list.mockRejectedValue({ status: 422 })
    const { loadActivities, error } = makeLog()
    await loadActivities()
    expect(error.value).toBe('activity.logs.error_filter')
  })

  it('outro erro: mensagem genérica de carga', async () => {
    activityService.list.mockRejectedValue(new Error('rede'))
    const { loadActivities, error } = makeLog()
    await loadActivities()
    expect(error.value).toBe('activity.logs.error_load')
  })

  it('limpa o erro anterior numa nova carga bem-sucedida', async () => {
    activityService.list.mockRejectedValueOnce(new Error('rede')).mockResolvedValueOnce({ data: [], meta: { last_page: 1 } })
    const { loadActivities, error } = makeLog()
    await loadActivities()
    expect(error.value).toBeTruthy()
    await loadActivities()
    expect(error.value).toBe('')
  })

  it('expõe os helpers de exibição junto', () => {
    const log = makeLog()
    expect(typeof log.typeLabel).toBe('function')
    expect(typeof log.typeBadgeClass).toBe('function')
    expect(typeof log.describeActivity).toBe('function')
  })
})
