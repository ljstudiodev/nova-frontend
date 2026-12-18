import { describe, it, expect, vi, beforeEach } from 'vitest'
import { ref } from 'vue'
import { useCourseAccessGate } from '@/composables/useCourseAccessGate'

function make({ enrolled = [], hasError = null, loadCourses } = {}) {
  const deps = {
    userCoursesStore: { getCourse: vi.fn((id) => enrolled.find((c) => c.id === id)) },
    loadCourses: loadCourses ?? vi.fn().mockResolvedValue(undefined),
    hasError: ref(hasError),
    router: { push: vi.fn() },
  }
  return { ...useCourseAccessGate(deps), deps }
}

beforeEach(() => vi.clearAllMocks())

describe('useCourseAccessGate — ensureAccess', () => {
  it('matriculado no servidor: recarrega a lista, libera o acesso e não redireciona', async () => {
    const { ensureAccess, deps } = make({ enrolled: [{ id: 7 }] })

    expect(await ensureAccess('7')).toBe(true)

    expect(deps.loadCourses).toHaveBeenCalledTimes(1)
    expect(deps.userCoursesStore.getCourse).toHaveBeenCalledWith(7)
    expect(deps.router.push).not.toHaveBeenCalled()
  })

  it('curso fora da lista do servidor: nega e vai para my-courses', async () => {
    const { ensureAccess, deps } = make({ enrolled: [{ id: 1 }] })

    expect(await ensureAccess(7)).toBe(false)

    expect(deps.router.push).toHaveBeenCalledWith({ name: 'my-courses' })
  })

  it('valida no servidor ANTES de olhar a store (ordem das chamadas)', async () => {
    const order = []
    const { ensureAccess, deps } = make({
      enrolled: [{ id: 7 }],
      loadCourses: vi.fn(async () => {
        order.push('load')
      }),
    })
    deps.userCoursesStore.getCourse.mockImplementation((id) => {
      order.push('get')
      return { id }
    })

    await ensureAccess(7)

    expect(order).toEqual(['load', 'get'])
  })

  it('falha ao carregar a lista: nega o acesso mesmo que a store tenha o curso em cache', async () => {
    const { ensureAccess, deps } = make({ enrolled: [{ id: 7 }], hasError: 'erro ao carregar' })

    expect(await ensureAccess(7)).toBe(false)

    expect(deps.router.push).toHaveBeenCalledWith({ name: 'my-courses' })
  })
})
