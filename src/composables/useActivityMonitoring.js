import { ref, computed } from 'vue'
import activityService from '@/services/activity.service'
import { ACTIVITY_TYPES, useActivityDisplay } from '@/composables/useActivityLog'

export const REFRESH_INTERVAL_MS = 30_000
const RECENT_LIMIT = 10

/**
 * useActivityMonitoring — painel de monitoramento (MonitoringView): total de
 * atividades por tipo e as mais recentes, atualizados sozinhos.
 *
 * As contagens vêm do `meta.total` de uma chamada `perPage: 1` por tipo, sem
 * baixar as atividades. As mais recentes saem do fim da lista, porque o
 * backend devolve da mais antiga pra mais nova (ver `activityService.list`).
 *
 * `start()` carrega e liga a atualização automática; `stop()` a desliga (a
 * view chama no mount/unmount). Uma atualização não começa enquanto a
 * anterior ainda está em andamento.
 *
 * @param {Object}   deps
 * @param {Function} deps.t  Função de tradução do vue-i18n.
 */
export function useActivityMonitoring({ t }) {
  const counts = ref(Object.fromEntries(ACTIVITY_TYPES.map((type) => [type, 0])))
  const recent = ref([])
  const lastUpdated = ref(null)
  const isLoading = ref(false)
  const error = ref('')

  const lastUpdatedLabel = computed(() =>
    lastUpdated.value ? lastUpdated.value.toLocaleTimeString('pt-BR') : '',
  )

  const total = computed(() => Object.values(counts.value).reduce((sum, value) => sum + value, 0))

  const fetchCount = async (type) => {
    const response = await activityService.list({ activity_type: type, perPage: 1 })
    return response.meta?.total ?? 0
  }

  /**
   * As `limit` atividades mais recentes, da mais nova pra mais antiga. Vai à
   * última página e, se ela vier curta, completa com a anterior.
   */
  const fetchRecent = async (limit) => {
    const first = await activityService.list({ page: 1, perPage: limit })
    const lastPage = first.meta?.last_page ?? 1

    let rows = first.data || []
    if (lastPage > 1) {
      const last = await activityService.list({ page: lastPage, perPage: limit })
      rows = last.data || []

      if (rows.length < limit) {
        const previous = await activityService.list({ page: lastPage - 1, perPage: limit })
        rows = [...(previous.data || []), ...rows]
      }
    }

    return rows.slice(-limit).reverse()
  }

  const refresh = async () => {
    if (isLoading.value) return

    isLoading.value = true
    try {
      const [typeCounts, latest] = await Promise.all([
        Promise.all(ACTIVITY_TYPES.map(fetchCount)),
        fetchRecent(RECENT_LIMIT),
      ])

      counts.value = Object.fromEntries(ACTIVITY_TYPES.map((type, index) => [type, typeCounts[index]]))
      recent.value = latest
      lastUpdated.value = new Date()
      error.value = ''
    } catch {
      // Mantém o que já está na tela; só avisa que a atualização falhou.
      error.value = t('activity.monitoring.error_load')
    } finally {
      isLoading.value = false
    }
  }

  let timer = null

  const start = async () => {
    stop()
    timer = setInterval(refresh, REFRESH_INTERVAL_MS)
    await refresh()
  }

  function stop() {
    if (timer) {
      clearInterval(timer)
      timer = null
    }
  }

  return {
    counts,
    total,
    recent,
    lastUpdated,
    lastUpdatedLabel,
    isLoading,
    error,
    refresh,
    start,
    stop,
    ...useActivityDisplay(t),
  }
}
