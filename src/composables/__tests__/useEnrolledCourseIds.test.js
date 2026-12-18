import { describe, it, expect, vi, beforeEach } from 'vitest'
import { useEnrolledCourseIds } from '@/composables/useEnrolledCourseIds'

function make({ user = { id: 7 } } = {}) {
  const deps = {
    authStore: { user },
    userCourseService: { listByUser: vi.fn().mockResolvedValue({ data: [{ course_id: 1 }, { course_id: '3' }] }) },
  }
  return { ...useEnrolledCourseIds(deps), deps }
}

beforeEach(() => vi.clearAllMocks())

describe('useEnrolledCourseIds — load', () => {
  it('carrega os ids dos cursos matriculados do usuário', async () => {
    const { load, isEnrolled, loaded, deps } = make()
    await load()
    expect(deps.userCourseService.listByUser).toHaveBeenCalledWith(7, { perPage: 500 })
    expect(isEnrolled(1)).toBe(true)
    expect(isEnrolled(3)).toBe(true)
    expect(isEnrolled(2)).toBe(false)
    expect(loaded.value).toBe(true)
  })

  it('compara ids numéricos e em texto (rota vs API)', async () => {
    const { load, isEnrolled } = make()
    await load()
    expect(isEnrolled('1')).toBe(true)
    expect(isEnrolled(3)).toBe(true)
  })

  it('aceita resposta em array puro', async () => {
    const { load, isEnrolled, deps } = make()
    deps.userCourseService.listByUser.mockResolvedValue([{ course_id: 9 }])
    await load()
    expect(isEnrolled(9)).toBe(true)
  })

  it('resposta inesperada vira lista vazia', async () => {
    const { load, isEnrolled, deps } = make()
    deps.userCourseService.listByUser.mockResolvedValue({ data: null })
    await load()
    expect(isEnrolled(1)).toBe(false)
  })

  it('sem usuário não chama a API e limpa o estado', async () => {
    const { load, isEnrolled, loaded, deps } = make({ user: null })
    await load()
    expect(deps.userCourseService.listByUser).not.toHaveBeenCalled()
    expect(isEnrolled(1)).toBe(false)
    expect(loaded.value).toBe(false)
  })

  it('erro: ninguém é matriculado, marca o erro e libera o loading', async () => {
    const { load, isEnrolled, error, loading, deps } = make()
    deps.userCourseService.listByUser.mockRejectedValue(new Error('x'))
    await load()
    expect(error.value).toBe(true)
    expect(loading.value).toBe(false)
    expect(isEnrolled(1)).toBe(false)
  })

  it('uma nova carga com sucesso limpa o erro anterior', async () => {
    const { load, error, deps } = make()
    deps.userCourseService.listByUser.mockRejectedValueOnce(new Error('x'))
    await load()
    await load()
    expect(error.value).toBe(false)
  })
})

describe('useEnrolledCourseIds — ensureLoaded', () => {
  it('só carrega na primeira chamada', async () => {
    const { ensureLoaded, deps } = make()
    await ensureLoaded()
    await ensureLoaded()
    expect(deps.userCourseService.listByUser).toHaveBeenCalledTimes(1)
  })

  it('não dispara outra carga enquanto uma está em andamento', async () => {
    const { ensureLoaded, deps } = make()
    const first = ensureLoaded()
    await ensureLoaded()
    await first
    expect(deps.userCourseService.listByUser).toHaveBeenCalledTimes(1)
  })

  it('tenta de novo se a primeira carga falhou', async () => {
    const { ensureLoaded, deps } = make()
    deps.userCourseService.listByUser.mockRejectedValueOnce(new Error('x'))
    await ensureLoaded()
    await ensureLoaded()
    expect(deps.userCourseService.listByUser).toHaveBeenCalledTimes(2)
  })
})
