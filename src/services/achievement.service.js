import api from '@/lib/axios'

/** O backend envelopa em `{ data: ... }`; sem envelope, vale o próprio corpo. */
const unwrap = (response) => response?.data?.data ?? response?.data

/** Nível e métrica chegam em minúsculas (`gold`, `exams_min_score`); a UI trabalha em maiúsculas. */
const normalizeKey = (value) => (value == null ? value : String(value).toUpperCase())

const lowerKey = (value) => (value == null ? value : String(value).toLowerCase())

/**
 * Admin → API: o backend (Enum) só aceita `level` em minúsculas e não lê `criteria` em
 * create/update da conquista (critérios são um recurso próprio, ver `createCriterion`).
 */
const toApiPayload = (payload = {}) => {
  const data = { ...payload }
  delete data.criteria
  if (data.level != null) data.level = lowerKey(data.level)
  return data
}

/** API → admin: devolve a conquista com `level` em maiúsculas. */
const fromApiAchievement = (achievement) => ({ ...achievement, level: normalizeKey(achievement.level) })

/** Critério da API → admin (`metric` em maiúsculas, como o modal usa). */
const fromApiCriterion = (criterion) => ({
  id: criterion.id,
  metric: normalizeKey(criterion.metric),
  target_value: criterion.target_value,
})

/** Corpo de create/update de critério. Só critérios por contagem: sem `course_id`, `exam_id` etc. */
const toApiCriterion = (achievementId, criterion) => ({
  achievement_id: achievementId,
  metric: lowerKey(criterion.metric),
  target_value: criterion.target_value,
})

/** Normaliza a lista do admin mantendo o formato do corpo (array, `{ data: [] }` ou `{ data: { data: [] } }`). */
function fromApiList(body) {
  if (Array.isArray(body)) return body.map(fromApiAchievement)
  if (body && typeof body === 'object' && body.data != null) return { ...body, data: fromApiList(body.data) }
  return body
}

/** Regra de progresso da API → critério da UI. Nota mínima vem sem `current`/`percent`: só a meta. */
const toCriterion = (rule) => ({
  metric: normalizeKey(rule.metric),
  target_value: rule.target ?? null,
  current_value: rule.current ?? null,
  percent: rule.percent ?? null,
})

function toCatalogItem(achievement, earnedItem, rules) {
  const earned = Boolean(earnedItem)
  const seenAt = earnedItem?.seen_at ?? null

  return {
    id: achievement.id,
    family_key: achievement.family_key,
    name: achievement.name,
    description: achievement.description,
    icon_key: achievement.icon_key,
    background_color: achievement.background_color,
    level: normalizeKey(achievement.level),
    earned,
    earned_at: earnedItem?.earned_at ?? null,
    seen_at: seenAt,
    is_new: earned && seenAt == null,
    criteria: rules.map(toCriterion),
  }
}

/**
 * Monta o catálogo do usuário a partir de três respostas da API:
 * o catálogo ativo (`/achievements/list`), as conquistas ganhas (`/users/{id}` → `achievements`)
 * e o progresso (`/user-achievements/progress`).
 *
 * `earned` e `is_new` não existem na API: ganha = id presente nas ganhas; nova = ganha com `seen_at` nulo.
 * Só o próximo nível não ganho de cada família tem regras de progresso (família completa não aparece).
 */
export function buildCatalog(catalog = [], earnedList = [], progressList = []) {
  const earnedById = new Map(earnedList.map((item) => [item.id, item]))
  const progressById = new Map(progressList.map((item) => [item.id, item]))

  return catalog.map((achievement) => {
    const earnedItem = earnedById.get(achievement.id)
    const rules = earnedItem ? [] : (progressById.get(achievement.id)?.rules ?? [])
    return toCatalogItem(achievement, earnedItem, rules)
  })
}

/** Conquistas ganhas (`/users/{id}` → `achievements`) no mesmo formato do catálogo, todas com `earned: true`. */
export function buildEarned(earnedList = []) {
  return earnedList.map((item) => toCatalogItem(item, item, []))
}

/**
 * achievementService — HTTP calls for the achievements system.
 *
 * O catálogo do usuário junta três rotas (ver `buildCatalog`).
 */
const achievementService = {
  /**
   * Catálogo do usuário: toda conquista ativa, com `earned`, `earned_at`, `seen_at`, `is_new`
   * e o progresso do próximo nível de cada família.
   */
  async catalog(userId) {
    const [catalogResponse, userResponse, progressResponse] = await Promise.all([
      api.get('/achievements/list', { params: { is_active: 1, perPage: 'all' } }),
      api.get(`/users/${userId}`),
      // Trainer, Manager e Director não têm progresso (403): o catálogo segue, sem barra de progresso.
      api.get('/user-achievements/progress', { params: { user_id: userId } }).catch((error) => {
        if (error?.response?.status === 403) return null
        throw error
      }),
    ])

    return buildCatalog(
      unwrap(catalogResponse),
      unwrap(userResponse)?.achievements ?? [],
      progressResponse ? unwrap(progressResponse) : [],
    )
  },

  /**
   * Conquistas ganhas do usuário (GET /users/{id} → `achievements`), com `seen_at`. É a consulta barata
   * que o aviso global repete depois de concluir aula ou enviar prova.
   */
  async earned(userId) {
    const response = await api.get(`/users/${userId}`)
    return buildEarned(unwrap(response)?.achievements ?? [])
  },

  /**
   * Marca a conquista como vista pelo usuário logado (PUT /achievements/{id}/seen-at, sem body: o servidor
   * grava a hora). 422 = o usuário não possui a conquista. Não é idempotente: cada chamada regrava `seen_at`.
   */
  async markSeen(id) {
    const response = await api.put(`/achievements/${id}/seen-at`)
    return response.data
  },

  // ─── Admin CRUD ─────────────────────────────────────────────────────────
  /** Listagem de administração: GET /achievements/list, sem cálculo por usuário. */
  async list() {
    const response = await api.get('/achievements/list', { params: { perPage: 'all' } })
    return fromApiList(response.data)
  },

  async create(data) {
    const response = await api.post('/achievements/create', toApiPayload(data))
    return response.data
  },

  async update(id, data) {
    const response = await api.patch(`/achievements/${id}`, toApiPayload(data))
    return response.data
  },

  async delete(id) {
    const response = await api.delete(`/achievements/${id}`)
    return response.data
  },

  // ─── Critérios da conquista (recurso separado, só Admin/Developer) ──────
  /** Critérios salvos da conquista: GET /achievements-criteria/list?achievement_id=X. */
  async listCriteria(achievementId) {
    const response = await api.get('/achievements-criteria/list', { params: { achievement_id: achievementId, perPage: 'all' } })
    const body = unwrap(response)
    const list = Array.isArray(body) ? body : (body?.data ?? [])
    return list.map(fromApiCriterion)
  },

  async createCriterion(achievementId, criterion) {
    const response = await api.post('/achievements-criteria/create', toApiCriterion(achievementId, criterion))
    return response.data
  },

  async updateCriterion(id, achievementId, criterion) {
    const response = await api.patch(`/achievements-criteria/${id}`, toApiCriterion(achievementId, criterion))
    return response.data
  },

  async deleteCriterion(id) {
    const response = await api.delete(`/achievements-criteria/${id}`)
    return response.data
  },
}

export default achievementService
