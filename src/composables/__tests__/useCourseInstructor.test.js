import { describe, it, expect, vi, beforeEach } from 'vitest'
import { ref } from 'vue'
import { useCourseInstructor } from '@/composables/useCourseInstructor'

function makeFollowing(overrides = {}) {
  return {
    canFollow: vi.fn((id) => id !== 7),
    isFollowing: vi.fn(() => false),
    isPending: vi.fn(() => false),
    isAutomatic: vi.fn(() => false),
    ensureLoaded: vi.fn().mockResolvedValue(undefined),
    toggleFollow: vi.fn().mockResolvedValue(true),
    ...overrides,
  }
}

function make({ course = { instructor: { id: 20, name: 'Ana' } }, auth = true, following = makeFollowing() } = {}) {
  const deps = {
    course: ref(course),
    authStore: { isAuthenticated: auth },
    following,
    route: { fullPath: '/courses/3' },
    router: { push: vi.fn() },
  }
  return { ...useCourseInstructor(deps), deps }
}

beforeEach(() => vi.clearAllMocks())

describe('useCourseInstructor — instructor', () => {
  it('extrai id, nome e foto do instrutor', () => {
    const { instructor } = make({ course: { instructor: { id: 20, name: 'Ana', photo: 'p.png' } } })
    expect(instructor.value).toEqual({ id: 20, name: 'Ana', photo: 'p.png' })
  })

  it('usa avatar como fallback e string vazia sem foto', () => {
    expect(make({ course: { instructor: { id: 1, name: 'A', avatar: 'a.png' } } }).instructor.value.photo).toBe('a.png')
    expect(make().instructor.value.photo).toBe('')
  })

  it.each([
    ['sem curso', null],
    ['sem instrutor', {}],
    ['instrutor sem nome', { instructor: { id: 1 } }],
    ['instrutor sem id', { instructor: { name: 'X' } }],
  ])('%s: instructor é null e nada aparece', (_, course) => {
    const c = make({ course })
    expect(c.instructor.value).toBeNull()
    expect(c.showFollow.value).toBe(false)
    expect(c.isFollowing.value).toBe(false)
    expect(c.isPending.value).toBe(false)
    expect(c.isLocked.value).toBe(false)
  })
})

describe('useCourseInstructor — showFollow', () => {
  it('mostra o botão para outro instrutor', () => {
    expect(make().showFollow.value).toBe(true)
  })

  it('esconde o botão no curso do próprio usuário', () => {
    expect(make({ course: { instructor: { id: 7, name: 'Eu' } } }).showFollow.value).toBe(false)
  })

  it('visitante vê o botão (para ser levado ao login)', () => {
    const following = makeFollowing({ canFollow: vi.fn(() => false) })
    expect(make({ auth: false, following }).showFollow.value).toBe(true)
  })
})

describe('useCourseInstructor — estado do seguir', () => {
  it('reflete following, pending e mandatory do instrutor', () => {
    const following = makeFollowing({
      isFollowing: vi.fn(() => true),
      isPending: vi.fn(() => true),
      isAutomatic: vi.fn(() => true),
    })
    const c = make({ following })
    expect(c.isFollowing.value).toBe(true)
    expect(c.isPending.value).toBe(true)
    expect(c.isLocked.value).toBe(true)
    expect(following.isFollowing).toHaveBeenCalledWith(20)
  })
})

describe('useCourseInstructor — load', () => {
  it('autenticado: carrega quem o usuário segue', async () => {
    const { load, deps } = make()
    await load()
    expect(deps.following.ensureLoaded).toHaveBeenCalled()
  })

  it('visitante: não chama a API', async () => {
    const { load, deps } = make({ auth: false })
    await load()
    expect(deps.following.ensureLoaded).not.toHaveBeenCalled()
  })
})

describe('useCourseInstructor — toggle', () => {
  it('autenticado: alterna o seguir do instrutor', async () => {
    const { toggle, deps } = make()
    expect(await toggle()).toBe(true)
    expect(deps.following.toggleFollow).toHaveBeenCalledWith(20)
  })

  it('visitante: vai para o login voltando para o curso', async () => {
    const { toggle, deps } = make({ auth: false })
    expect(await toggle()).toBe(false)
    expect(deps.router.push).toHaveBeenCalledWith({ name: 'login', query: { redirect: '/courses/3' } })
    expect(deps.following.toggleFollow).not.toHaveBeenCalled()
  })

  it('sem instrutor: não faz nada', async () => {
    const { toggle, deps } = make({ course: {} })
    expect(await toggle()).toBe(false)
    expect(deps.router.push).not.toHaveBeenCalled()
    expect(deps.following.toggleFollow).not.toHaveBeenCalled()
  })
})
