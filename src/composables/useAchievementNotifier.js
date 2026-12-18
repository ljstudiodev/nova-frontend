import { computed, onUnmounted, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth.store'
import { useAchievementStore } from '@/stores/achievement.store'
import { onAchievementTrigger } from '@/lib/achievementEvents'

/** Só estes papéis leem o próprio usuário e marcam conquista como vista (os demais recebem 403). */
const ELIGIBLE_ROLES = ['student', 'admin', 'developer']
/** Ao trocar de rota, reconsulta no máximo uma vez por minuto. */
export const ROUTE_CHECK_INTERVAL_MS = 60_000
/**
 * A concessão no backend passa por vários saltos de fila (aula → curso concluído → métricas → concessão):
 * depois de uma conclusão, além da consulta imediata, repete nestes tempos (contados desde a conclusão).
 */
export const RETRY_DELAYS_MS = [3_000, 8_000, 15_000, 30_000]

/**
 * useAchievementNotifier — aviso global de conquista nova, montado uma vez no layout principal.
 *
 * O backend não tem tempo real, então "aparecer na hora" é reconsultar `GET /users/{id}`:
 * ao entrar no app, ao trocar de rota (no máximo 1 a cada 60 s) e depois de concluir aula ou enviar prova
 * (na hora e de novo em `RETRY_DELAYS_MS`). A sequência para ao achar conquista nova, no logout ou troca de
 * conta, e recomeça a cada nova conclusão; nunca há duas consultas ao mesmo tempo. Conquista nova = não vista
 * e ausente da lista anterior; vai para a fila da store, e o toast mostra uma de cada vez.
 *
 * Se a primeira consulta (ao entrar no app) trouxer mais de 3 conquistas antigas não vistas, mostra um aviso
 * agrupado em vez da fila: "Ver" leva a /achievements, onde o modal assume as conquistas (sem toast duplicado);
 * fechar só esconde o aviso, sem marcar nada como visto.
 *
 * @returns {{
 *   current: import('vue').ComputedRef<Object|null>,
 *   dismiss: () => Promise<boolean>,
 *   groupedCount: import('vue').ComputedRef<number>,
 *   closeToast: () => Promise<boolean|void>,
 *   openGrouped: () => void,
 * }}
 */
export function useAchievementNotifier() {
  const router = useRouter()
  const authStore = useAuthStore()
  const store = useAchievementStore()

  let lastCheckAt = 0
  let retryTimers = []
  let sequenceId = 0
  let inFlight = Promise.resolve()

  const cancelSequence = () => {
    sequenceId += 1
    retryTimers.forEach(clearTimeout)
    retryTimers = []
  }

  const eligible = computed(
    () => authStore.isAuthenticated && !!authStore.user?.id && ELIGIBLE_ROLES.includes(authStore.role),
  )

  const current = computed(() => store.queue[0] ?? null)
  const groupedCount = computed(() => store.groupedCount)

  /** Uma consulta por vez: se outra está em andamento, espera ela terminar. Devolve as conquistas novas. */
  const check = () => {
    const run = async () => {
      if (!eligible.value) return []
      lastCheckAt = Date.now()
      try {
        return await store.refreshEarned(authStore.user.id)
      } catch {
        // consulta silenciosa: o aviso é um extra, não pode atrapalhar a tela
        return []
      }
    }
    const result = inFlight.then(run)
    // `run` nunca rejeita (a falha é engolida acima), então a fila segue mesmo se uma consulta falhar.
    inFlight = result.then(() => undefined)
    return result
  }

  const checkAfterCompletion = () => {
    cancelSequence()
    const id = sequenceId
    const stillCurrent = () => id === sequenceId

    const step = async () => {
      if (!stillCurrent()) return
      if (!eligible.value) return cancelSequence()
      const fresh = await check()
      if (fresh.length > 0 && stillCurrent()) cancelSequence()
    }

    step()
    retryTimers = RETRY_DELAYS_MS.map((delay) => setTimeout(step, delay))
  }

  const checkOnRouteChange = () => {
    if (Date.now() - lastCheckAt >= ROUTE_CHECK_INTERVAL_MS) check()
  }

  const dismiss = async () => {
    const achievement = current.value
    if (!achievement) return false
    return store.dismissQueued(achievement.id)
  }

  const dismissGrouped = () => store.dismissGrouped()

  /** Fechar o toast: o agrupado só some; o individual marca a conquista como vista. */
  const closeToast = () => (store.groupedCount > 0 ? dismissGrouped() : dismiss())

  const openGrouped = () => {
    store.dismissGrouped()
    router.push({ name: 'achievements' })
  }

  watch(
    () => authStore.user?.id,
    () => {
      cancelSequence()
      store.reset()
      lastCheckAt = 0
      check()
    },
    { immediate: true },
  )

  const stopListening = onAchievementTrigger(checkAfterCompletion)
  const stopRouteHook = router.afterEach(checkOnRouteChange)

  onUnmounted(() => {
    stopListening()
    stopRouteHook()
    cancelSequence()
  })

  return { current, dismiss, groupedCount, closeToast, openGrouped }
}
