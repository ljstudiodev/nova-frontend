import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { createApp, reactive, nextTick } from 'vue'
import { createPinia, setActivePinia } from 'pinia'
import {
  useAchievementNotifier,
  ROUTE_CHECK_INTERVAL_MS,
  RETRY_DELAYS_MS,
} from '@/composables/useAchievementNotifier'
import { emitAchievementTrigger } from '@/lib/achievementEvents'
import { useAchievementStore } from '@/stores/achievement.store'
import achievementService from '@/services/achievement.service'

vi.mock('@/services/achievement.service', () => ({
  default: { catalog: vi.fn(), earned: vi.fn(), markSeen: vi.fn() },
}))

const authStore = reactive({ isAuthenticated: true, user: { id: 7 }, role: 'student' })
vi.mock('@/stores/auth.store', () => ({ useAuthStore: () => authStore }))

let routeHook = null
const stopRouteHook = vi.fn()
const routerPush = vi.fn()
vi.mock('vue-router', () => ({
  useRouter: () => ({
    push: routerPush,
    afterEach: (fn) => {
      routeHook = fn
      return stopRouteHook
    },
  }),
}))

const unseen = (id) => ({ id, name: `Conquista ${id}`, level: 'GOLD', earned: true, seen_at: null, is_new: true })

const mounted = []

function mountNotifier() {
  let result
  const app = createApp({
    setup() {
      result = useAchievementNotifier()
      return () => null
    },
  })
  app.use(createPinia())
  app.mount(document.createElement('div'))
  mounted.push(app)
  return { ...result, app, store: useAchievementStore() }
}

const flush = async () => {
  for (let i = 0; i < 10; i++) await Promise.resolve()
  await nextTick()
}

beforeEach(() => {
  vi.clearAllMocks()
  vi.useFakeTimers()
  setActivePinia(createPinia())
  Object.assign(authStore, { isAuthenticated: true, user: { id: 7 }, role: 'student' })
  routeHook = null
  achievementService.earned.mockResolvedValue([])
  achievementService.markSeen.mockResolvedValue({})
})

afterEach(() => {
  // Desmonta o que sobrou (inclusive de testes que falharam) para os ouvintes globais não vazarem.
  mounted.splice(0).forEach((app) => {
    try {
      app.unmount()
    } catch {
      // já desmontado no próprio teste
    }
  })
  vi.useRealTimers()
})

describe('useAchievementNotifier — ao entrar no app', () => {
  it('consulta as conquistas ganhas do usuário e põe a não vista na fila', async () => {
    achievementService.earned.mockResolvedValue([unseen(1)])

    const { current, app } = mountNotifier()
    await flush()

    expect(achievementService.earned).toHaveBeenCalledWith(7)
    expect(current.value.id).toBe(1)
    app.unmount()
  })

  it('current é null sem conquista na fila', async () => {
    const { current, app } = mountNotifier()
    await flush()

    expect(current.value).toBeNull()
    app.unmount()
  })

  it.each(['admin', 'developer'])('papel %s também consulta', async (role) => {
    authStore.role = role

    const { app } = mountNotifier()
    await flush()

    expect(achievementService.earned).toHaveBeenCalledTimes(1)
    app.unmount()
  })

  it.each(['trainer', 'manager', 'director', null])('papel %s não consulta (403 no seen-at)', async (role) => {
    authStore.role = role

    const { app } = mountNotifier()
    await flush()

    expect(achievementService.earned).not.toHaveBeenCalled()
    app.unmount()
  })

  it('sem sessão ou sem usuário não consulta', async () => {
    authStore.isAuthenticated = false
    const first = mountNotifier()
    await flush()
    first.app.unmount()

    Object.assign(authStore, { isAuthenticated: true, user: null })
    const second = mountNotifier()
    await flush()
    second.app.unmount()

    expect(achievementService.earned).not.toHaveBeenCalled()
  })

  it('falha na consulta é silenciosa', async () => {
    achievementService.earned.mockRejectedValue(new Error('fail'))

    const { current, app } = mountNotifier()
    await flush()

    expect(current.value).toBeNull()
    app.unmount()
  })

  it('trocar de usuário limpa a fila e consulta de novo', async () => {
    achievementService.earned.mockResolvedValueOnce([unseen(1)]).mockResolvedValueOnce([])
    const { current, app } = mountNotifier()
    await flush()
    expect(current.value.id).toBe(1)

    authStore.user = { id: 8 }
    await flush()

    expect(achievementService.earned).toHaveBeenLastCalledWith(8)
    expect(current.value).toBeNull()
    app.unmount()
  })
})

describe('useAchievementNotifier — depois de concluir algo', () => {
  const calls = () => achievementService.earned.mock.calls.length

  it('as esperas são crescentes: 3 s, 8 s, 15 s e 30 s depois da conclusão', () => {
    expect(RETRY_DELAYS_MS).toEqual([3000, 8000, 15000, 30000])
  })

  it('consulta na hora e de novo em cada espera, sem nada depois da última', async () => {
    const { app } = mountNotifier()
    await flush()
    achievementService.earned.mockClear()

    emitAchievementTrigger()
    await flush()
    expect(calls()).toBe(1)

    for (const [index, elapsed] of [3000, 5000, 7000, 15000].entries()) {
      vi.advanceTimersByTime(elapsed)
      await flush()
      expect(calls()).toBe(index + 2)
    }

    vi.advanceTimersByTime(120000)
    await flush()
    expect(calls()).toBe(5)
    app.unmount()
  })

  it('uma nova conclusão reinicia a sequência em vez de acumular timers', async () => {
    const { app } = mountNotifier()
    await flush()

    emitAchievementTrigger()
    await flush()
    vi.advanceTimersByTime(2000)
    emitAchievementTrigger()
    await flush()
    achievementService.earned.mockClear()

    vi.advanceTimersByTime(2999)
    await flush()
    expect(calls()).toBe(0)

    vi.advanceTimersByTime(1)
    await flush()
    expect(calls()).toBe(1)
    app.unmount()
  })

  it('a conquista concedida só depois de vários saltos de fila aparece e a sequência para', async () => {
    const { current, app } = mountNotifier()
    await flush()
    achievementService.earned.mockClear()

    emitAchievementTrigger()
    await flush()
    vi.advanceTimersByTime(3000)
    await flush()
    expect(current.value).toBeNull()

    achievementService.earned.mockResolvedValue([unseen(5)])
    vi.advanceTimersByTime(5000)
    await flush()
    expect(current.value.id).toBe(5)
    const found = calls()

    vi.advanceTimersByTime(60000)
    await flush()
    expect(calls()).toBe(found)
    app.unmount()
  })

  it('logout limpa os timers pendentes', async () => {
    const { app } = mountNotifier()
    await flush()
    emitAchievementTrigger()
    await flush()
    achievementService.earned.mockClear()

    authStore.user = null
    await flush()
    vi.advanceTimersByTime(120000)
    await flush()

    expect(calls()).toBe(0)
    app.unmount()
  })

  it('troca de conta cancela a sequência da conta anterior', async () => {
    const { app } = mountNotifier()
    await flush()
    emitAchievementTrigger()
    await flush()
    achievementService.earned.mockClear()

    authStore.user = { id: 8 }
    await flush()
    expect(achievementService.earned).toHaveBeenCalledWith(8)
    achievementService.earned.mockClear()

    vi.advanceTimersByTime(120000)
    await flush()
    expect(calls()).toBe(0)
    app.unmount()
  })

  it('não faz duas consultas em paralelo: espera a que está em andamento', async () => {
    const { app } = mountNotifier()
    await flush()
    achievementService.earned.mockClear()
    let finish
    achievementService.earned.mockReturnValueOnce(new Promise((resolve) => (finish = resolve)))

    emitAchievementTrigger()
    await flush()
    vi.advanceTimersByTime(3000)
    await flush()
    expect(calls()).toBe(1)

    finish([])
    await flush()
    expect(calls()).toBe(2)
    app.unmount()
  })

  it('papel sem permissão não consulta nem agenda releituras', async () => {
    authStore.role = 'trainer'
    const { app } = mountNotifier()
    await flush()

    emitAchievementTrigger()
    await flush()
    vi.advanceTimersByTime(120000)
    await flush()

    expect(calls()).toBe(0)
    app.unmount()
  })

  it('perder a permissão no meio da sequência a encerra', async () => {
    const { app } = mountNotifier()
    await flush()
    emitAchievementTrigger()
    await flush()
    achievementService.earned.mockClear()

    authStore.role = 'trainer'
    vi.advanceTimersByTime(3000)
    await flush()
    authStore.role = 'student'
    vi.advanceTimersByTime(120000)
    await flush()

    expect(calls()).toBe(0)
    app.unmount()
  })
})

describe('useAchievementNotifier — ao trocar de rota', () => {
  it('consulta no máximo uma vez por minuto', async () => {
    const { app } = mountNotifier()
    await flush()
    achievementService.earned.mockClear()

    routeHook()
    await flush()
    expect(achievementService.earned).not.toHaveBeenCalled()

    vi.advanceTimersByTime(ROUTE_CHECK_INTERVAL_MS)
    routeHook()
    await flush()
    expect(achievementService.earned).toHaveBeenCalledTimes(1)

    routeHook()
    await flush()
    expect(achievementService.earned).toHaveBeenCalledTimes(1)
    app.unmount()
  })
})

describe('useAchievementNotifier — fechar o aviso', () => {
  it('dismiss marca a conquista como vista e passa para a próxima da fila', async () => {
    achievementService.earned.mockResolvedValue([unseen(1), unseen(2)])
    const { current, dismiss, app } = mountNotifier()
    await flush()
    expect(current.value.id).toBe(1)

    await dismiss()

    expect(achievementService.markSeen).toHaveBeenCalledWith(1)
    expect(current.value.id).toBe(2)
    app.unmount()
  })

  it('dismiss sem conquista na fila não faz nada', async () => {
    const { dismiss, app } = mountNotifier()
    await flush()

    expect(await dismiss()).toBe(false)
    expect(achievementService.markSeen).not.toHaveBeenCalled()
    app.unmount()
  })

  it('a mesma conquista não volta depois de fechada', async () => {
    achievementService.earned.mockResolvedValue([unseen(1)])
    const { current, dismiss, app } = mountNotifier()
    await flush()
    await dismiss()

    emitAchievementTrigger()
    await flush()

    expect(current.value).toBeNull()
    app.unmount()
  })

  it('conquista já celebrada no modal de /achievements não aparece no toast', async () => {
    achievementService.earned.mockResolvedValue([unseen(1)])
    const { current, store, app } = mountNotifier()
    store.claimForModal([1])
    await flush()

    expect(current.value).toBeNull()
    app.unmount()
  })
})

describe('useAchievementNotifier — aviso agrupado', () => {
  const unseenList = (count) => Array.from({ length: count }, (_, i) => unseen(i + 1))

  it('mais de 3 antigas não vistas ao entrar: um aviso agrupado em vez da fila', async () => {
    achievementService.earned.mockResolvedValue(unseenList(4))

    const { current, groupedCount } = mountNotifier()
    await flush()

    expect(groupedCount.value).toBe(4)
    expect(current.value).toBeNull()
  })

  it('até 3: mantém a fila de toasts individuais', async () => {
    achievementService.earned.mockResolvedValue(unseenList(3))

    const { current, groupedCount } = mountNotifier()
    await flush()

    expect(groupedCount.value).toBe(0)
    expect(current.value.id).toBe(1)
  })

  it('openGrouped esconde o aviso e leva a /achievements', async () => {
    achievementService.earned.mockResolvedValue(unseenList(4))
    const { groupedCount, openGrouped } = mountNotifier()
    await flush()

    openGrouped()

    expect(groupedCount.value).toBe(0)
    expect(routerPush).toHaveBeenCalledWith({ name: 'achievements' })
    expect(achievementService.markSeen).not.toHaveBeenCalled()
  })

  it('closeToast no agrupado só esconde, sem marcar nada como visto', async () => {
    achievementService.earned.mockResolvedValue(unseenList(4))
    const { groupedCount, closeToast } = mountNotifier()
    await flush()

    await closeToast()

    expect(groupedCount.value).toBe(0)
    expect(achievementService.markSeen).not.toHaveBeenCalled()
    expect(routerPush).not.toHaveBeenCalled()
  })

  it('closeToast no individual marca a conquista como vista', async () => {
    achievementService.earned.mockResolvedValue(unseenList(1))
    const { current, closeToast } = mountNotifier()
    await flush()

    await closeToast()

    expect(achievementService.markSeen).toHaveBeenCalledWith(1)
    expect(current.value).toBeNull()
  })

  it('conquistas ganhas depois da primeira consulta têm toast individual', async () => {
    achievementService.earned.mockResolvedValueOnce([])
    const { current, groupedCount } = mountNotifier()
    await flush()

    achievementService.earned.mockResolvedValue(unseenList(5))
    emitAchievementTrigger()
    await flush()

    expect(groupedCount.value).toBe(0)
    expect(current.value.id).toBe(1)
  })
})

describe('useAchievementNotifier — desmontar', () => {
  it('remove os ouvintes e cancela as releituras pendentes', async () => {
    const { app } = mountNotifier()
    await flush()
    emitAchievementTrigger()
    await flush()
    achievementService.earned.mockClear()

    app.unmount()
    vi.advanceTimersByTime(120000)
    emitAchievementTrigger()
    await flush()

    expect(stopRouteHook).toHaveBeenCalled()
    expect(achievementService.earned).not.toHaveBeenCalled()
  })
})
