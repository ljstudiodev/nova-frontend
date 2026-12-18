import { ref, computed } from 'vue'
import { groupForRole } from '@/composables/useHomeCarousel'
import { TOURS } from '@/config/tours'
import { isTourPending, completeTour } from '@/lib/tourProgress'

/**
 * useTour — o tutorial guiado da role logada: qual roteiro, em que passo está
 * e quando ele deve aparecer (uma vez, logo depois das preferências).
 *
 * @param {Object} deps
 * @param {Object} deps.authStore  Precisa de `role` e `user.id`.
 */
export function useTour({ authStore }) {
  const active = ref(false)
  const index = ref(0)

  const group = computed(() => groupForRole(authStore.role))
  const steps = computed(() => TOURS[group.value] ?? [])
  const total = computed(() => steps.value.length)
  const hasTour = computed(() => total.value > 0)
  const current = computed(() => (active.value ? (steps.value[index.value] ?? null) : null))
  const isFirst = computed(() => index.value === 0)
  const isLast = computed(() => index.value === total.value - 1)

  const userId = () => authStore.user?.id

  /** Abre o tutorial do começo — não faz nada se a role não tem roteiro. */
  const start = () => {
    if (!hasTour.value) return
    index.value = 0
    active.value = true
  }

  /** Abre o tutorial só se ele estiver agendado (ainda não foi visto). */
  const startIfPending = () => {
    if (hasTour.value && isTourPending(userId())) start()
  }

  /** Fecha o tutorial e registra que ele já foi visto (concluído ou pulado). */
  const finish = () => {
    active.value = false
    completeTour(userId())
  }

  const next = () => {
    if (!active.value) return
    if (isLast.value) finish()
    else index.value += 1
  }

  const prev = () => {
    if (active.value && index.value > 0) index.value -= 1
  }

  return {
    active,
    index,
    steps,
    total,
    hasTour,
    current,
    isFirst,
    isLast,
    start,
    startIfPending,
    next,
    prev,
    finish,
  }
}
