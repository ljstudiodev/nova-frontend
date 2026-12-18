import { describe, it, expect, vi, beforeEach } from 'vitest'
import { ref } from 'vue'
import { useCourseEnrollment } from '@/composables/useCourseEnrollment'

const enrolledList = (courseId = 7) => ({ data: [{ course_id: courseId }] })

function make({
  course = { id: 7, name: 'Curso' },
  listByUser = vi.fn().mockResolvedValue(enrolledList()),
  enrollFreeCourse = vi.fn().mockResolvedValue({ data: { status: 'pending' } }),
  confirmAttempts = 3,
} = {}) {
  const deps = {
    course: ref(course),
    router: { push: vi.fn(), replace: vi.fn() },
    authStore: { user: { id: 5 } },
    userCoursesStore: { enrollFreeCourse },
    userCourseService: { listByUser },
    toast: { success: vi.fn(), info: vi.fn(), error: vi.fn() },
    sleep: vi.fn().mockResolvedValue(undefined),
    confirmAttempts,
    confirmIntervalMs: 10,
  }
  return { ...useCourseEnrollment(deps), deps }
}

beforeEach(() => vi.clearAllMocks())

describe('useCourseEnrollment — estado inicial', () => {
  it('começa sem matricular e sem erro', () => {
    const { isEnrolling, errorMessage } = make()
    expect(isEnrolling.value).toBe(false)
    expect(errorMessage.value).toBe('')
  })
})

describe('useCourseEnrollment — enroll', () => {
  it('chama a API, confirma na lista do servidor, avisa e vai para my-courses', async () => {
    const { enroll, deps } = make()

    expect(await enroll()).toBe(true)

    expect(deps.userCoursesStore.enrollFreeCourse).toHaveBeenCalledWith({ id: 7, name: 'Curso' }, 5)
    expect(deps.userCourseService.listByUser).toHaveBeenCalledWith(5, { perPage: 500 })
    expect(deps.toast.success).toHaveBeenCalledWith('Você foi matriculado em Curso!')
    expect(deps.toast.info).not.toHaveBeenCalled()
    expect(deps.router.push).toHaveBeenCalledWith({ name: 'my-courses' })
  })

  it('API recusa: mostra a mensagem do backend, guarda no erro e NÃO navega', async () => {
    const error = { response: { status: 422, data: { message: 'FREE must have value 0' } } }
    const { enroll, deps, errorMessage } = make({ enrollFreeCourse: vi.fn().mockRejectedValue(error) })

    expect(await enroll()).toBe(false)

    expect(deps.toast.error).toHaveBeenCalledWith('FREE must have value 0', 422)
    expect(errorMessage.value).toBe('FREE must have value 0')
    expect(deps.toast.success).not.toHaveBeenCalled()
    expect(deps.router.push).not.toHaveBeenCalled()
    expect(deps.userCourseService.listByUser).not.toHaveBeenCalled()
  })

  it('API recusa sem resposta (rede): usa a mensagem padrão', async () => {
    const { enroll, deps, errorMessage } = make({
      enrollFreeCourse: vi.fn().mockRejectedValue(new Error('Network')),
    })

    expect(await enroll()).toBe(false)

    const padrao = 'Não foi possível concluir a matrícula. Tente novamente.'
    expect(deps.toast.error).toHaveBeenCalledWith(padrao, null)
    expect(errorMessage.value).toBe(padrao)
  })

  it('depois de recusada, permite tentar de novo e limpa o erro anterior', async () => {
    const enrollFreeCourse = vi
      .fn()
      .mockRejectedValueOnce(new Error('fail'))
      .mockResolvedValueOnce({ data: {} })
    const { enroll, isEnrolling, errorMessage } = make({ enrollFreeCourse })

    expect(await enroll()).toBe(false)
    expect(isEnrolling.value).toBe(false)
    expect(errorMessage.value).not.toBe('')

    expect(await enroll()).toBe(true)
    expect(errorMessage.value).toBe('')
    expect(enrollFreeCourse).toHaveBeenCalledTimes(2)
  })

  it('matrícula ainda não aparece na lista: tenta de novo e, esgotadas as tentativas, avisa que está processando', async () => {
    const listByUser = vi.fn().mockResolvedValue({ data: [] })
    const { enroll, deps } = make({ listByUser, confirmAttempts: 3 })

    expect(await enroll()).toBe(true)

    expect(listByUser).toHaveBeenCalledTimes(3)
    expect(deps.sleep).toHaveBeenCalledTimes(2)
    expect(deps.sleep).toHaveBeenCalledWith(10)
    expect(deps.toast.success).not.toHaveBeenCalled()
    expect(deps.toast.info).toHaveBeenCalledWith(expect.stringContaining('está sendo processada'))
    expect(deps.router.push).toHaveBeenCalledWith({ name: 'my-courses' })
  })

  it('aparece na lista só na segunda tentativa: confirma sem avisar processamento', async () => {
    const listByUser = vi
      .fn()
      .mockResolvedValueOnce({ data: [] })
      .mockResolvedValueOnce(enrolledList())
    const { enroll, deps } = make({ listByUser })

    expect(await enroll()).toBe(true)

    expect(listByUser).toHaveBeenCalledTimes(2)
    expect(deps.sleep).toHaveBeenCalledTimes(1)
    expect(deps.toast.success).toHaveBeenCalled()
    expect(deps.toast.info).not.toHaveBeenCalled()
  })

  it('erro ao consultar a lista não impede a matrícula: segue tentando e depois avisa processamento', async () => {
    const listByUser = vi.fn().mockRejectedValue(new Error('timeout'))
    const { enroll, deps } = make({ listByUser, confirmAttempts: 2 })

    expect(await enroll()).toBe(true)

    expect(listByUser).toHaveBeenCalledTimes(2)
    expect(deps.toast.info).toHaveBeenCalled()
    expect(deps.router.push).toHaveBeenCalledWith({ name: 'my-courses' })
  })

  it('lista em formato de array puro também é aceita', async () => {
    const listByUser = vi.fn().mockResolvedValue([{ course_id: '7' }])
    const { enroll, deps } = make({ listByUser })

    expect(await enroll()).toBe(true)
    expect(deps.toast.success).toHaveBeenCalled()
  })

  it('resposta da lista sem array: conta como não confirmada', async () => {
    const listByUser = vi.fn().mockResolvedValue({})
    const { enroll, deps } = make({ listByUser, confirmAttempts: 1 })

    expect(await enroll()).toBe(true)
    expect(deps.toast.info).toHaveBeenCalled()
  })

  it('clique duplo enquanto matricula: só faz uma chamada à API', async () => {
    let release
    const enrollFreeCourse = vi.fn(
      () =>
        new Promise((resolve) => {
          release = resolve
        }),
    )
    const { enroll, isEnrolling } = make({ enrollFreeCourse })

    const first = enroll()
    expect(isEnrolling.value).toBe(true)
    expect(await enroll()).toBe(false)

    release({ data: {} })
    expect(await first).toBe(true)
    expect(isEnrolling.value).toBe(false)
    expect(enrollFreeCourse).toHaveBeenCalledTimes(1)
  })

  it('com os padrões (5 tentativas, 1s de intervalo, sleep real): confirma ao aparecer na lista', async () => {
    vi.useFakeTimers()
    try {
      const listByUser = vi
        .fn()
        .mockResolvedValueOnce({ data: [] })
        .mockResolvedValueOnce({ data: [] })
        .mockResolvedValueOnce(enrolledList())
      const deps = {
        course: ref({ id: 7, name: 'Curso' }),
        router: { push: vi.fn() },
        authStore: { user: { id: 5 } },
        userCoursesStore: { enrollFreeCourse: vi.fn().mockResolvedValue({}) },
        userCourseService: { listByUser },
        toast: { success: vi.fn(), info: vi.fn(), error: vi.fn() },
      }
      const { enroll } = useCourseEnrollment(deps)

      const pending = enroll()
      await vi.advanceTimersByTimeAsync(2000)

      expect(await pending).toBe(true)
      expect(listByUser).toHaveBeenCalledTimes(3)
      expect(deps.toast.success).toHaveBeenCalled()
    } finally {
      vi.useRealTimers()
    }
  })

  it('sem curso carregado não faz nada', async () => {
    const { enroll, deps } = make({ course: null })
    expect(await enroll()).toBe(false)
    expect(deps.userCoursesStore.enrollFreeCourse).not.toHaveBeenCalled()
    expect(deps.router.push).not.toHaveBeenCalled()
  })
})
