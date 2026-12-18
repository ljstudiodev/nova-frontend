import { describe, it, expect, vi, beforeEach } from 'vitest'
import { ref } from 'vue'
import { usePublicProfile } from '@/composables/usePublicProfile'
import api from '@/lib/axios'

// O service roda de verdade: só o HTTP é simulado.
vi.mock('@/lib/axios', () => ({ default: { get: vi.fn() } }))

const PROFILE = {
  id: 7,
  name: 'Ana Souza',
  courses: [{ id: 1, name: 'Vue', price: 10, lessons_count: 3 }],
  newsletters: [{ id: 2, title: 'N1', content: 'c', media_path: null }],
}

function make({ userId = 7, authenticated = true, canFollow = true, followingIds = [] } = {}) {
  const following = {
    ensureLoaded: vi.fn().mockResolvedValue(),
    canFollow: vi.fn(() => canFollow),
    isFollowing: vi.fn((id) => followingIds.includes(id)),
    isPending: vi.fn(() => false),
    isAutomatic: vi.fn(() => false),
    toggleFollow: vi.fn().mockResolvedValue(true),
  }
  const id = ref(userId)
  const composable = usePublicProfile({ userId: id, following, authStore: { isAuthenticated: authenticated } })
  return { ...composable, following, id }
}

beforeEach(() => {
  vi.clearAllMocks()
  api.get.mockResolvedValue({ data: { data: PROFILE } })
})

describe('usePublicProfile — estado inicial', () => {
  it('começa vazio e sem seguir', () => {
    const { profile, courses, newsletters, isLoading, notFound, hasError, showFollow, isFollowing, isPending, isLocked } = make()

    expect(profile.value).toBeNull()
    expect(courses.value).toEqual([])
    expect(newsletters.value).toEqual([])
    expect(isLoading.value).toBe(false)
    expect(notFound.value).toBe(false)
    expect(hasError.value).toBe(false)
    expect(showFollow.value).toBe(false)
    expect(isFollowing.value).toBe(false)
    expect(isPending.value).toBe(false)
    expect(isLocked.value).toBe(false)
  })
})

describe('usePublicProfile — load', () => {
  it('carrega o perfil de /users/profile/:id, com cursos e newsletters', async () => {
    const { load, profile, courses, newsletters, isLoading, following } = make()

    await load()

    expect(api.get).toHaveBeenCalledWith('/users/profile/7')
    expect(profile.value.name).toBe('Ana Souza')
    expect(courses.value).toHaveLength(1)
    expect(newsletters.value).toHaveLength(1)
    expect(isLoading.value).toBe(false)
    expect(following.ensureLoaded).toHaveBeenCalled()
  })

  it('aceita o corpo sem o envelope data', async () => {
    api.get.mockResolvedValue({ data: PROFILE })
    const { load, profile } = make()

    await load()

    expect(profile.value.id).toBe(7)
  })

  it('visitante não carrega a lista de quem segue', async () => {
    const { load, following } = make({ authenticated: false })

    await load()

    expect(following.ensureLoaded).not.toHaveBeenCalled()
  })

  it('corpo vazio vira "não encontrado"', async () => {
    api.get.mockResolvedValue({ data: null })
    const { load, notFound, profile } = make()

    await load()

    expect(profile.value).toBeNull()
    expect(notFound.value).toBe(true)
  })

  it('404 e 403 viram "não encontrado"', async () => {
    const { load, notFound, hasError } = make()

    api.get.mockRejectedValueOnce({ response: { status: 404 } })
    await load()
    expect(notFound.value).toBe(true)

    api.get.mockRejectedValueOnce({ response: { status: 403 } })
    await load()
    expect(notFound.value).toBe(true)
    expect(hasError.value).toBe(false)
  })

  it('outro erro (500 ou rede) vira hasError e limpa o "não encontrado" anterior', async () => {
    const { load, notFound, hasError } = make()
    api.get.mockRejectedValueOnce({ response: { status: 404 } })
    await load()

    api.get.mockRejectedValueOnce({ response: { status: 500 } })
    await load()
    expect(hasError.value).toBe(true)
    expect(notFound.value).toBe(false)

    api.get.mockRejectedValueOnce(new Error('network'))
    await load()
    expect(hasError.value).toBe(true)
  })

  it('resposta antiga de outro usuário não sobrescreve a mais recente', async () => {
    let resolveFirst
    api.get
      .mockReturnValueOnce(new Promise((resolve) => (resolveFirst = resolve)))
      .mockResolvedValueOnce({ data: { data: { ...PROFILE, id: 8, name: 'Bruno' } } })
    const { load, profile, id, isLoading } = make()

    const first = load()
    id.value = 8
    await load()
    resolveFirst({ data: { data: PROFILE } })
    await first

    expect(api.get).toHaveBeenNthCalledWith(2, '/users/profile/8')
    expect(profile.value.name).toBe('Bruno')
    expect(isLoading.value).toBe(false)
  })

  it('erro de uma requisição antiga é ignorado', async () => {
    let rejectFirst
    api.get
      .mockReturnValueOnce(new Promise((_, reject) => (rejectFirst = reject)))
      .mockResolvedValueOnce({ data: { data: PROFILE } })
    const { load, hasError, profile } = make()

    const first = load()
    await load()
    rejectFirst({ response: { status: 500 } })
    await first

    expect(hasError.value).toBe(false)
    expect(profile.value.id).toBe(7)
  })
})

describe('usePublicProfile — seguir', () => {
  it('mostra o botão e reflete quem o usuário segue', async () => {
    const { load, showFollow, isFollowing, isPending, isLocked } = make({ followingIds: [7] })

    await load()

    expect(showFollow.value).toBe(true)
    expect(isFollowing.value).toBe(true)
    expect(isPending.value).toBe(false)
    expect(isLocked.value).toBe(false)
  })

  it('não mostra o botão no próprio perfil', async () => {
    const { load, showFollow } = make({ canFollow: false })

    await load()

    expect(showFollow.value).toBe(false)
  })

  it('toggleFollow chama useFollowing com o id do perfil', async () => {
    const { load, toggleFollow, following } = make()
    await load()

    await toggleFollow()

    expect(following.toggleFollow).toHaveBeenCalledWith(7)
  })

  it('toggleFollow sem perfil carregado não faz nada', async () => {
    const { toggleFollow, following } = make()

    expect(await toggleFollow()).toBe(false)
    expect(following.toggleFollow).not.toHaveBeenCalled()
  })
})

// — campos novos do perfil público (UserProfileResource)
describe('usePublicProfile — dados do cabeçalho', () => {
  it('expõe registro profissional, contato público e totais do backend', async () => {
    api.get.mockResolvedValue({
      data: {
        data: {
          ...PROFILE,
          professional_register: 'CRM 123',
          email: 'ana@x.com',
          phone: '11999990000',
          courses_total: 12,
          newsletters_total: 4,
        },
      },
    })
    const { load, details, hasContact } = make()
    await load()
    expect(details.value).toEqual({
      professionalRegister: 'CRM 123',
      email: 'ana@x.com',
      phone: '11999990000',
      coursesTotal: 12,
      newslettersTotal: 4,
    })
    expect(hasContact.value).toBe(true)
  })

  it('contato privado (null no backend): sem contato', async () => {
    api.get.mockResolvedValue({ data: { data: { ...PROFILE, email: null, phone: null, professional_register: null } } })
    const { load, details, hasContact } = make()
    await load()
    expect(details.value.email).toBe('')
    expect(details.value.phone).toBe('')
    expect(details.value.professionalRegister).toBe('')
    expect(hasContact.value).toBe(false)
  })

  it('backend antigo sem totais: usa o tamanho das listas', async () => {
    const { load, details } = make()
    await load()
    expect(details.value.coursesTotal).toBe(1)
    expect(details.value.newslettersTotal).toBe(1)
  })

  it('antes de carregar, tudo vazio', () => {
    const { details, hasContact } = make()
    expect(details.value).toEqual({ professionalRegister: '', email: '', phone: '', coursesTotal: 0, newslettersTotal: 0 })
    expect(hasContact.value).toBe(false)
  })
});
