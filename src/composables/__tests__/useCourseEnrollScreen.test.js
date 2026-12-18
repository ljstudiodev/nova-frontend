import { describe, it, expect, vi, beforeEach } from 'vitest'
import { ref } from 'vue'
import { useCourseEnrollScreen } from '@/composables/useCourseEnrollScreen'

const FREE = { id: 7, name: 'Curso grátis', price: 0 }
const PAID = { id: 8, name: 'Curso pago', price: 49.9 }

function make({
  course = FREE,
  enrolled = false,
  fetchCourse = vi.fn().mockResolvedValue({ data: course }),
  loadEnrolled = vi.fn().mockResolvedValue(undefined),
  nodes = ref([]),
  loadNodes,
} = {}) {
  const deps = {
    courseId: () => course?.id ?? 7,
    courseStore: { fetchCourse },
    isEnrolled: vi.fn(() => enrolled),
    loadEnrolled,
    router: { replace: vi.fn() },
    nodes,
    ...(loadNodes ? { loadNodes } : {}),
  }
  return { ...useCourseEnrollScreen(deps), deps }
}

beforeEach(() => vi.clearAllMocks())

describe('useCourseEnrollScreen — estado inicial', () => {
  it('começa carregando, sem curso e sem erro', () => {
    const { course, isLoading, loadFailed, canEnroll } = make()
    expect(course.value).toBeNull()
    expect(isLoading.value).toBe(true)
    expect(loadFailed.value).toBe(false)
    expect(canEnroll.value).toBe(false)
  })
})

describe('useCourseEnrollScreen — curso gratuito ainda não matriculado', () => {
  it('carrega o curso, libera a matrícula e não redireciona', async () => {
    const { load, course, isLoading, canEnroll, deps } = make()

    expect(await load()).toBe(true)

    expect(course.value).toEqual(FREE)
    expect(isLoading.value).toBe(false)
    expect(canEnroll.value).toBe(true)
    expect(deps.router.replace).not.toHaveBeenCalled()
  })

  it('carrega a lista de matrículas antes de buscar o curso', async () => {
    const order = []
    const { load } = make({
      loadEnrolled: vi.fn(async () => order.push('enrolled')),
      fetchCourse: vi.fn(async () => {
        order.push('course')
        return { data: FREE }
      }),
    })
    await load()
    expect(order).toEqual(['enrolled', 'course'])
  })

  it('aceita a resposta sem o envelope data', async () => {
    const { load, course } = make({ fetchCourse: vi.fn().mockResolvedValue(FREE) })
    expect(await load()).toBe(true)
    expect(course.value).toEqual(FREE)
  })

  it('busca o curso pelo id da rota', async () => {
    const { load, deps } = make()
    await load()
    expect(deps.courseStore.fetchCourse).toHaveBeenCalledWith(7)
  })
})

describe('useCourseEnrollScreen — quando a tela não se aplica', () => {
  it('curso pago: volta para a página do curso', async () => {
    const { load, canEnroll, deps } = make({ course: PAID })

    expect(await load()).toBe(false)

    expect(deps.router.replace).toHaveBeenCalledWith({ name: 'course-details', params: { id: 8 } })
    expect(canEnroll.value).toBe(false)
  })

  it('curso sem preço informado conta como pago', async () => {
    const { load, deps } = make({ course: { id: 9, name: 'Sem preço' } })
    expect(await load()).toBe(false)
    expect(deps.router.replace).toHaveBeenCalledWith({ name: 'course-details', params: { id: 9 } })
  })

  it('já matriculado: vai direto para o curso em Meus cursos', async () => {
    const { load, canEnroll, deps } = make({ enrolled: true })

    expect(await load()).toBe(false)

    expect(deps.router.replace).toHaveBeenCalledWith({ name: 'my-course-details', params: { id: 7 } })
    expect(canEnroll.value).toBe(false)
  })

  it('matriculado tem prioridade sobre o preço', async () => {
    const { load, deps } = make({ course: PAID, enrolled: true })
    await load()
    expect(deps.router.replace).toHaveBeenCalledTimes(1)
    expect(deps.router.replace).toHaveBeenCalledWith({ name: 'my-course-details', params: { id: 8 } })
  })
})

describe('useCourseEnrollScreen — falhas', () => {
  it('erro ao buscar o curso: marca a falha, limpa o curso e não redireciona', async () => {
    const { load, loadFailed, course, isLoading, deps } = make({
      fetchCourse: vi.fn().mockRejectedValue(new Error('404')),
    })

    expect(await load()).toBe(false)

    expect(loadFailed.value).toBe(true)
    expect(course.value).toBeNull()
    expect(isLoading.value).toBe(false)
    expect(deps.router.replace).not.toHaveBeenCalled()
  })

  it('erro ao carregar as matrículas também é tratado como falha', async () => {
    const { load, loadFailed } = make({ loadEnrolled: vi.fn().mockRejectedValue(new Error('x')) })
    expect(await load()).toBe(false)
    expect(loadFailed.value).toBe(true)
  })

  it('resposta vazia: conta como falha', async () => {
    const { load, loadFailed } = make({ fetchCourse: vi.fn().mockResolvedValue(null) })
    expect(await load()).toBe(false)
    expect(loadFailed.value).toBe(true)
  })

  it('recarregar depois de uma falha limpa o erro', async () => {
    const fetchCourse = vi.fn().mockRejectedValueOnce(new Error('x')).mockResolvedValueOnce({ data: FREE })
    const { load, loadFailed } = make({ fetchCourse })

    await load()
    expect(loadFailed.value).toBe(true)

    expect(await load()).toBe(true)
    expect(loadFailed.value).toBe(false)
  })
})

describe('useCourseEnrollScreen — termos', () => {
  it('começa sem aceitar e não deixa confirmar', async () => {
    const { load, acceptedTerms, canConfirm } = make()
    await load()
    expect(acceptedTerms.value).toBe(false)
    expect(canConfirm.value).toBe(false)
  })

  it('aceitar os termos libera a confirmação do curso gratuito', async () => {
    const { load, acceptedTerms, canConfirm } = make()
    await load()
    acceptedTerms.value = true
    expect(canConfirm.value).toBe(true)
  })

  it('aceitar os termos não libera quando a tela não se aplica ao curso', async () => {
    const { load, acceptedTerms, canConfirm } = make({ course: PAID })
    await load()
    acceptedTerms.value = true
    expect(canConfirm.value).toBe(false)
  })

  it('recarregar zera o aceite dos termos', async () => {
    const { load, acceptedTerms } = make()
    await load()
    acceptedTerms.value = true
    await load()
    expect(acceptedTerms.value).toBe(false)
  })
})

describe('useCourseEnrollScreen — módulos e aulas do resumo', () => {
  it('sem estrutura carregada, os contadores ficam em zero', () => {
    const { modulesCount, lessonsCount } = make()
    expect(modulesCount.value).toBe(0)
    expect(lessonsCount.value).toBe(0)
  })

  it('conta módulos e soma as aulas de todos eles', () => {
    const nodes = ref([{ lessons: [{}, {}] }, { lessons: [{}] }, {}])
    const { modulesCount, lessonsCount } = make({ nodes })
    expect(modulesCount.value).toBe(3)
    expect(lessonsCount.value).toBe(3)
  })

  it('carrega a estrutura do curso depois de validar que ele é gratuito', async () => {
    const loadNodes = vi.fn().mockResolvedValue(undefined)
    const { load } = make({ loadNodes })
    await load()
    expect(loadNodes).toHaveBeenCalledWith(7)
  })

  it('não carrega a estrutura quando redireciona (curso pago ou já matriculado)', async () => {
    const pago = vi.fn()
    await make({ course: PAID, loadNodes: pago }).load()
    const matriculado = vi.fn()
    await make({ enrolled: true, loadNodes: matriculado }).load()
    expect(pago).not.toHaveBeenCalled()
    expect(matriculado).not.toHaveBeenCalled()
  })

  it('falha ao carregar a estrutura não bloqueia a matrícula', async () => {
    const { load, canEnroll, loadFailed } = make({ loadNodes: vi.fn().mockRejectedValue(new Error('x')) })
    expect(await load()).toBe(true)
    expect(loadFailed.value).toBe(false)
    expect(canEnroll.value).toBe(true)
  })
})

describe('useCourseEnrollScreen — instrutor', () => {
  it('sem curso carregado, não há instrutor', () => {
    expect(make().instructor.value).toBeNull()
  })

  it('expõe id, nome e foto do instrutor do curso', async () => {
    const course = { ...FREE, instructor: { id: 3, name: 'Ana Souza', photo: 'ana.png' } }
    const { load, instructor } = make({ course })
    await load()
    expect(instructor.value).toEqual({ id: 3, name: 'Ana Souza', photo: 'ana.png' })
  })

  it('usa o avatar quando não há foto', async () => {
    const course = { ...FREE, instructor: { id: 3, name: 'Ana', avatar: 'a.png' } }
    const { load, instructor } = make({ course })
    await load()
    expect(instructor.value.photo).toBe('a.png')
  })

  it('sem foto nem avatar, a foto fica vazia', async () => {
    const course = { ...FREE, instructor: { id: 3, name: 'Ana' } }
    const { load, instructor } = make({ course })
    await load()
    expect(instructor.value.photo).toBe('')
  })

  it('instrutor sem id ou sem nome é ignorado', async () => {
    const semNome = make({ course: { ...FREE, instructor: { id: 3 } } })
    await semNome.load()
    expect(semNome.instructor.value).toBeNull()
    const semId = make({ course: { ...FREE, instructor: { name: 'Ana' } } })
    await semId.load()
    expect(semId.instructor.value).toBeNull()
  })

  it('curso sem instrutor devolve null', async () => {
    const { load, instructor } = make()
    await load()
    expect(instructor.value).toBeNull()
  })
})
