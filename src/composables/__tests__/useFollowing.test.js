import { describe, it, expect, vi, beforeEach } from 'vitest'
import { useFollowing, isAutomaticSubscription } from '@/composables/useFollowing'

vi.mock('@/services/subscription.service', () => ({
  default: { list: vi.fn(), create: vi.fn(), delete: vi.fn() },
}))

import subscriptionService from '@/services/subscription.service'
import { FOLLOW_REASON } from '@/composables/useFollowing'

const t = (key) => key
const SUBS = [
  {
    id: 1,
    publisher: { id: 20, name: 'Ana', email: 'ana@x.com' },
    reason: 'user_follow',
    is_mandatory: false,
    created_at: '01/10/2026 10:00:00',
  },
  { id: 2, publisher: { id: 21, name: 'Beto' }, reason: 'instance_admin' },
]

function make(authStore = { user: { id: 7 } }) {
  return useFollowing({ authStore, t })
}

beforeEach(() => {
  vi.clearAllMocks()
  subscriptionService.list.mockResolvedValue({ data: SUBS })
  subscriptionService.delete.mockResolvedValue({})
})

describe('useFollowing — estado inicial', () => {
  it('começa vazio e sem erro', () => {
    const f = make()
    expect(f.following.value).toEqual([])
    expect(f.loading.value).toBe(false)
    expect(f.error.value).toBe('')
    expect(f.removingId.value).toBeNull()
  })
})

describe('useFollowing — load', () => {
  it('lista as subscriptions do próprio usuário e normaliza os campos', async () => {
    const f = make()
    await f.load()
    expect(subscriptionService.list).toHaveBeenCalledWith({ subscriber_id: 7, perPage: 100 })
    expect(f.following.value[0]).toEqual({
      id: 1,
      publisherId: 20,
      name: 'Ana',
      email: 'ana@x.com',
      reason: 'user_follow',
      isAutomatic: false,
      since: '01/10/2026 10:00:00',
    })
    expect(f.following.value[1]).toMatchObject({
      name: 'Beto',
      email: '',
      reason: 'instance_admin',
      isAutomatic: true,
      since: '',
    })
    expect(f.loading.value).toBe(false)
  })

  it('aceita resposta em array puro', async () => {
    subscriptionService.list.mockResolvedValue(SUBS)
    const f = make()
    await f.load()
    expect(f.following.value).toHaveLength(2)
  })

  it('resposta inesperada vira lista vazia', async () => {
    subscriptionService.list.mockResolvedValue({ data: null })
    const f = make()
    await f.load()
    expect(f.following.value).toEqual([])
  })

  it('assinatura sem publisher não quebra', async () => {
    subscriptionService.list.mockResolvedValue({ data: [{ id: 3 }] })
    const f = make()
    await f.load()
    expect(f.following.value[0]).toMatchObject({ publisherId: null, name: '' })
  })

  it('sem usuário não chama a API', async () => {
    const f = make({ user: null })
    await f.load()
    expect(subscriptionService.list).not.toHaveBeenCalled()
  })

  it('erro: expõe mensagem e encerra o loading', async () => {
    subscriptionService.list.mockRejectedValue(new Error('x'))
    const f = make()
    await f.load()
    expect(f.error.value).toBe('profile.following_error_load')
    expect(f.loading.value).toBe(false)
  })
})

describe('useFollowing — ensureLoaded', () => {
  it('só carrega na primeira chamada', async () => {
    const f = make()
    await f.ensureLoaded()
    await f.ensureLoaded()
    expect(subscriptionService.list).toHaveBeenCalledTimes(1)
  })

  it('não dispara outra carga enquanto uma está em andamento', async () => {
    const f = make()
    const first = f.ensureLoaded()
    await f.ensureLoaded()
    await first
    expect(subscriptionService.list).toHaveBeenCalledTimes(1)
  })

  it('tenta de novo se a primeira carga falhou', async () => {
    subscriptionService.list.mockRejectedValueOnce(new Error('x'))
    const f = make()
    await f.ensureLoaded()
    await f.ensureLoaded()
    expect(subscriptionService.list).toHaveBeenCalledTimes(2)
    expect(f.following.value).toHaveLength(2)
  })
})

describe('useFollowing — consultas por autor', () => {
  it('isFollowing / isAutomatic refletem as subscriptions carregadas', async () => {
    const f = make()
    await f.load()
    expect(f.isFollowing(20)).toBe(true)
    expect(f.isFollowing(99)).toBe(false)
    expect(f.isAutomatic(20)).toBe(false)
    expect(f.isAutomatic(21)).toBe(true)
    expect(f.isAutomatic(99)).toBe(false)
  })

  it('canFollow: não permite seguir a si mesmo, id vazio ou sem usuário', () => {
    const f = make()
    expect(f.canFollow(20)).toBe(true)
    expect(f.canFollow(7)).toBe(false)
    expect(f.canFollow(undefined)).toBe(false)
    expect(make({ user: null }).canFollow(20)).toBe(false)
  })
})

describe('useFollowing — follow', () => {
  beforeEach(() => {
    subscriptionService.create.mockResolvedValue({ data: { id: 50, publisher: { id: 30, name: 'Caio' } } })
  })

  it('cria a subscription com subscriber, publisher e reason voluntária', async () => {
    const f = make()
    await f.load()
    expect(await f.follow(30)).toBe(true)
    expect(subscriptionService.create).toHaveBeenCalledWith({
      subscriber_id: 7,
      publisher_id: 30,
      reason: FOLLOW_REASON,
    })
    expect(f.isFollowing(30)).toBe(true)
    expect(f.isPending(30)).toBe(false)
  })

  it('aceita resposta sem envelope e completa o publisher', async () => {
    subscriptionService.create.mockResolvedValue({ id: 51 })
    const f = make()
    await f.load()
    await f.follow(31)
    expect(f.isFollowing(31)).toBe(true)
  })

  it('não segue a si mesmo nem quem já segue', async () => {
    const f = make()
    await f.load()
    expect(await f.follow(7)).toBe(false)
    expect(await f.follow(20)).toBe(false)
    expect(subscriptionService.create).not.toHaveBeenCalled()
  })

  it('erro: não adiciona, expõe mensagem e libera o pending', async () => {
    subscriptionService.create.mockRejectedValue(new Error('422'))
    const f = make()
    await f.load()
    expect(await f.follow(30)).toBe(false)
    expect(f.isFollowing(30)).toBe(false)
    expect(f.actionError.value).toBe('follow.error_follow')
    expect(f.isPending(30)).toBe(false)
  })

  it('não executa dois follows ao mesmo tempo', async () => {
    const f = make()
    await f.load()
    const first = f.follow(30)
    expect(f.isPending(30)).toBe(true)
    expect(await f.follow(31)).toBe(false)
    await first
    expect(subscriptionService.create).toHaveBeenCalledTimes(1)
  })
})

describe('useFollowing — toggleFollow', () => {
  beforeEach(() => {
    subscriptionService.create.mockResolvedValue({ data: { id: 50, publisher: { id: 30 } } })
  })

  it('segue quando ainda não segue', async () => {
    const f = make()
    await f.load()
    expect(await f.toggleFollow(30)).toBe(true)
    expect(f.isFollowing(30)).toBe(true)
  })

  it('deixa de seguir quando já segue', async () => {
    const f = make()
    await f.load()
    expect(await f.toggleFollow(20)).toBe(true)
    expect(subscriptionService.delete).toHaveBeenCalledWith(1)
    expect(f.isFollowing(20)).toBe(false)
    expect(f.isPending(20)).toBe(false)
  })

  it('não remove assinatura obrigatória', async () => {
    const f = make()
    await f.load()
    expect(await f.toggleFollow(21)).toBe(false)
    expect(subscriptionService.delete).not.toHaveBeenCalled()
  })

  it('ignora toggle enquanto outra ação está pendente', async () => {
    const f = make()
    await f.load()
    const first = f.toggleFollow(30)
    expect(await f.toggleFollow(20)).toBe(false)
    await first
    expect(subscriptionService.delete).not.toHaveBeenCalled()
  })
})

describe('useFollowing — unfollow', () => {
  it('remove a assinatura da lista após sucesso', async () => {
    const f = make()
    await f.load()
    expect(await f.unfollow(1)).toBe(true)
    expect(subscriptionService.delete).toHaveBeenCalledWith(1)
    expect(f.following.value.map((x) => x.id)).toEqual([2])
    expect(f.removingId.value).toBeNull()
  })

  it('não permite deixar de seguir assinatura obrigatória', async () => {
    const f = make()
    await f.load()
    expect(await f.unfollow(2)).toBe(false)
    expect(subscriptionService.delete).not.toHaveBeenCalled()
  })

  it('ignora id inexistente', async () => {
    const f = make()
    await f.load()
    expect(await f.unfollow(999)).toBe(false)
    expect(subscriptionService.delete).not.toHaveBeenCalled()
  })

  it('erro: mantém o item e expõe mensagem', async () => {
    subscriptionService.delete.mockRejectedValue(new Error('x'))
    const f = make()
    await f.load()
    expect(await f.unfollow(1)).toBe(false)
    expect(f.following.value).toHaveLength(2)
    expect(f.actionError.value).toBe('profile.following_error_unfollow')
    expect(f.removingId.value).toBeNull()
  })

  it('limpa o erro anterior na próxima tentativa', async () => {
    subscriptionService.delete.mockRejectedValueOnce(new Error('x'))
    const f = make()
    await f.load()
    await f.unfollow(1)
    await f.unfollow(1)
    expect(f.actionError.value).toBe('')
  })

  it('não executa duas remoções ao mesmo tempo', async () => {
    subscriptionService.list.mockResolvedValue({
      data: [
        { id: 1, publisher: { id: 20 }, reason: 'user_follow' },
        { id: 3, publisher: { id: 22 }, reason: 'user_follow' },
      ],
    })
    const f = make()
    await f.load()
    const first = f.unfollow(1)
    expect(await f.unfollow(3)).toBe(false)
    await first
    expect(subscriptionService.delete).toHaveBeenCalledTimes(1)
  })
})

describe('useFollowing — assinaturas automáticas', () => {
  const AUTO = ['admin_global', 'instance_admin', 'course_enrollment']

  beforeEach(() => {
    subscriptionService.delete.mockResolvedValue({})
  })

  it('isAutomaticSubscription: só user_follow pode ser desfeita; sem motivo conta como automática', () => {
    expect(isAutomaticSubscription({ reason: 'user_follow' })).toBe(false)
    for (const reason of AUTO) expect(isAutomaticSubscription({ reason })).toBe(true)
    expect(isAutomaticSubscription({})).toBe(true)
    expect(isAutomaticSubscription(null)).toBe(true)
  })

  it('unfollow recusa cada tipo de assinatura automática, sem chamar o backend', async () => {
    for (const [i, reason] of AUTO.entries()) {
      subscriptionService.list.mockResolvedValue({ data: [{ id: 10 + i, publisher: { id: 30 + i }, reason }] })
      const f = make()
      await f.load()
      expect(await f.unfollow(10 + i)).toBe(false)
      expect(f.isAutomatic(30 + i)).toBe(true)
    }
    expect(subscriptionService.delete).not.toHaveBeenCalled()
  })

  it('unfollow desfaz a assinatura user_follow e a remove da lista', async () => {
    subscriptionService.list.mockResolvedValue({ data: [{ id: 5, publisher: { id: 40 }, reason: 'user_follow' }] })
    const f = make()
    await f.load()
    expect(await f.unfollow(5)).toBe(true)
    expect(subscriptionService.delete).toHaveBeenCalledWith(5)
    expect(f.following.value).toEqual([])
  })

  it('toggleFollow não desfaz assinatura automática', async () => {
    subscriptionService.list.mockResolvedValue({ data: [{ id: 6, publisher: { id: 41 }, reason: 'admin_global' }] })
    const f = make()
    await f.load()
    expect(await f.toggleFollow(41)).toBe(false)
    expect(subscriptionService.delete).not.toHaveBeenCalled()
  })

  it('toggleFollow desfaz a user_follow', async () => {
    subscriptionService.list.mockResolvedValue({ data: [{ id: 7, publisher: { id: 42 }, reason: 'user_follow' }] })
    const f = make()
    await f.load()
    expect(await f.toggleFollow(42)).toBe(true)
    expect(subscriptionService.delete).toHaveBeenCalledWith(7)
  })

  it('a lista expõe isAutomatic por pessoa, sem depender de is_mandatory', async () => {
    subscriptionService.list.mockResolvedValue({
      data: [
        { id: 1, publisher: { id: 20, name: 'A' }, reason: 'user_follow', is_mandatory: true },
        { id: 2, publisher: { id: 21, name: 'B' }, reason: 'instance_admin' },
      ],
    })
    const f = make()
    await f.load()
    expect(f.following.value.map((p) => p.isAutomatic)).toEqual([false, true])
    expect(f.following.value[0]).not.toHaveProperty('isMandatory')
  })
})
