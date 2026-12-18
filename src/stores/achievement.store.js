import { defineStore } from 'pinia'
import { ref } from 'vue'
import achievementService from '@/services/achievement.service'

/** Na primeira consulta, mais que isto de conquistas antigas não vistas vira um aviso só. */
export const GROUP_THRESHOLD = 3

/**
 * Conquistas do usuário logado, compartilhadas entre `/achievements` (catálogo e modal) e o aviso global.
 *
 * - `achievements`: catálogo completo (carregado por `/achievements`).
 * - `earned`: conquistas ganhas, reconsultadas em `GET /users/{id}` depois de concluir aula ou prova.
 * - `queue`: conquistas novas (ganhas e não vistas) à espera de aviso.
 * - `groupedCount`: na primeira consulta com mais de `GROUP_THRESHOLD` novas, em vez da fila há um aviso
 *   agrupado ("Você tem N conquistas novas"), cuja ação leva a /achievements, onde o modal assume a fila.
 */
export const useAchievementStore = defineStore('achievement', () => {
  const achievements = ref([])
  const earned = ref([])
  const earnedLoaded = ref(false)
  const queue = ref([])
  const groupedCount = ref(0)
  /** Ids que a tela de conquistas já celebra no modal: o aviso global não repete. */
  const claimedIds = ref([])

  const sameId = (id) => (item) => item.id === id

  async function fetchCatalog(userId) {
    const catalog = await achievementService.catalog(userId)
    achievements.value = catalog
    earned.value = catalog.filter((item) => item.earned)
    earnedLoaded.value = true
  }

  /**
   * Reconsulta as conquistas ganhas e avisa as novas: não vistas e ausentes da lista anterior (na primeira
   * consulta, toda conquista não vista conta como nova). Até `GROUP_THRESHOLD` novas vão para a fila de toasts
   * individuais; mais que isso na primeira consulta vira um aviso agrupado. Devolve as novas encontradas.
   */
  async function refreshEarned(userId) {
    const list = await achievementService.earned(userId)
    const firstLoad = !earnedLoaded.value
    const knownIds = firstLoad ? null : new Set(earned.value.map((item) => item.id))

    const fresh = list.filter(
      (item) =>
        item.is_new &&
        !(knownIds && knownIds.has(item.id)) &&
        !claimedIds.value.includes(item.id) &&
        !queue.value.some(sameId(item.id)),
    )

    earned.value = list
    earnedLoaded.value = true
    if (firstLoad && fresh.length > GROUP_THRESHOLD) groupedCount.value = fresh.length
    else queue.value.push(...fresh)

    for (const item of list) {
      const entry = achievements.value.find(sameId(item.id))
      if (entry) Object.assign(entry, { earned: true, earned_at: item.earned_at, seen_at: item.seen_at, is_new: item.is_new })
    }

    return fresh
  }

  /** Fecha o aviso agrupado sem marcar nada como visto: o modal de /achievements continua disponível. */
  function dismissGrouped() {
    groupedCount.value = 0
  }

  /** A tela de conquistas assume a celebração destes ids (modal): saem da fila do aviso global. */
  function claimForModal(ids) {
    claimedIds.value.push(...ids.filter((id) => !claimedIds.value.includes(id)))
    queue.value = queue.value.filter((item) => !ids.includes(item.id))
    groupedCount.value = 0
  }

  const setNew = (id, isNew) => {
    for (const list of [achievements.value, earned.value, queue.value]) {
      for (const item of list.filter(sameId(id))) item.is_new = isNew
    }
  }

  /**
   * Grava no servidor que a conquista foi vista (PUT /achievements/{id}/seen-at). Otimista: zera `is_new` na hora
   * e desfaz se falhar. 422 (conquista que o usuário não possui) não é erro de tela.
   */
  async function markSeen(id) {
    const pending = [achievements.value, earned.value, queue.value].some((list) =>
      list.some((item) => item.id === id && item.is_new),
    )
    if (!pending) return false

    setNew(id, false)
    try {
      await achievementService.markSeen(id)
      const seenAt = new Date().toISOString()
      for (const list of [achievements.value, earned.value]) {
        for (const item of list.filter(sameId(id))) item.seen_at = seenAt
      }
      return true
    } catch (error) {
      if (error?.response?.status === 422) return false
      setNew(id, true)
      return false
    }
  }

  /** Fecha o aviso da conquista: sai da fila e é marcada como vista. */
  async function dismissQueued(id) {
    queue.value = queue.value.filter((item) => !sameId(id)(item))
    claimedIds.value.push(id)
    return markSeen(id)
  }

  function reset() {
    achievements.value = []
    earned.value = []
    earnedLoaded.value = false
    queue.value = []
    groupedCount.value = 0
    claimedIds.value = []
  }

  return {
    achievements,
    earned,
    earnedLoaded,
    queue,
    groupedCount,
    fetchCatalog,
    refreshEarned,
    claimForModal,
    dismissGrouped,
    markSeen,
    dismissQueued,
    reset,
  }
})
