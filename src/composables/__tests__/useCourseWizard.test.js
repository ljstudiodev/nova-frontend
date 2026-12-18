import { describe, it, expect, vi, beforeEach } from 'vitest'
import { nextTick } from 'vue'
import { setActivePinia, createPinia } from 'pinia'
import { useCourseWizard } from '../useCourseWizard'
import { useAuthStore } from '@/stores/auth.store'
import nodeService from '@/services/node.service'
import lessonService from '@/services/lesson.service'

vi.mock('@/stores/auth.store', () => ({
  useAuthStore: vi.fn(() => ({
    user: { id: 1, name: 'Test' },
    isAuthenticated: true,
    hasRole: vi.fn(() => false),
  })),
}))

vi.mock('@/services/node.service', () => ({
  default: { listByCourse: vi.fn() },
}))

vi.mock('@/services/lesson.service', () => ({
  default: { listByNode: vi.fn() },
}))

// ── Helpers ──────────────────────────────────────────────────────────────────
const makeT = () => (key) => key

const makeStore = () => ({
  coursesList: [],
  createCourse: vi.fn(),
  updateCourse: vi.fn(),
  fetchCourse: vi.fn(),
  fetchCourses: vi.fn(),
})

const makeRouter = () => ({ replace: vi.fn(), push: vi.fn() })
const makeParseError = () => vi.fn(() => ({ fieldErrors: {} }))

function makeWizard({ query = {} } = {}) {
  const courseStore = makeStore()
  const router = makeRouter()
  const route = { query }
  const t = makeT()
  const parseError = makeParseError()
  const instance = useCourseWizard({ courseStore, router, route, t, parseError })
  return { ...instance, courseStore, router, route, parseError }
}

describe('useCourseWizard', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
    useAuthStore.mockReturnValue({
      user: { id: 1, name: 'Test' },
      isAuthenticated: true,
      hasRole: vi.fn(() => false),
    })
  })

  describe('estado inicial', () => {
    it('começa na etapa 1 sem courseId quando não há query', () => {
      const wizard = makeWizard()
      expect(wizard.currentStep.value).toBe(1)
      expect(wizard.courseId.value).toBeNull()
    })

    it('resolve courseId a partir da query, se presente', () => {
      const wizard = makeWizard({ query: { courseId: '42' } })
      expect(wizard.courseId.value).toBe('42')
    })
  })

  describe('submitInfoStep — validação', () => {
    it('bloqueia quando nome está vazio', async () => {
      const wizard = makeWizard()
      wizard.form.value.training_id = 1
      wizard.form.value.instructor_id = 2
      const ok = await wizard.submitInfoStep()
      expect(ok).toBe(false)
      expect(wizard.errors.value.name).toBeTruthy()
      expect(wizard.courseStore.createCourse).not.toHaveBeenCalled()
    })

    it('não exige instructor_id para Trainer', async () => {
      useAuthStore.mockReturnValue({
        user: { id: 9, name: 'Trainer' },
        isAuthenticated: true,
        hasRole: (role) => role === 'trainer',
      })
      const wizard = makeWizard()
      wizard.courseStore.createCourse.mockResolvedValue({ data: { id: 1 } })
      wizard.form.value.name = 'Curso'
      wizard.form.value.training_id = 1
      const ok = await wizard.submitInfoStep()
      expect(ok).toBe(true)
      expect(wizard.errors.value.instructor_id).toBeUndefined()
    })
  })

  describe('submitInfoStep — criação e avanço', () => {
    it('cria o curso com price 0 (o valor real só é definido na última etapa), guarda o courseId e avança pra etapa 2', async () => {
      const wizard = makeWizard()
      wizard.courseStore.createCourse.mockResolvedValue({ data: { id: 77 } })
      wizard.form.value.name = 'Curso Teste'
      wizard.form.value.training_id = 3
      wizard.form.value.instructor_id = 5

      const ok = await wizard.submitInfoStep()

      expect(ok).toBe(true)
      expect(wizard.courseStore.createCourse).toHaveBeenCalledWith(
        expect.objectContaining({ name: 'Curso Teste', training_id: 3, instructor_id: 5, price: 0 }),
      )
      expect(wizard.courseId.value).toBe('77')
      expect(wizard.currentStep.value).toBe(2)
      expect(wizard.router.replace).toHaveBeenCalledWith(
        expect.objectContaining({ query: expect.objectContaining({ courseId: '77', step: 2 }) }),
      )
    })

    it('guarda supervisor_id (e instructor_id, se ainda vazio) da resposta do create', async () => {
      const wizard = makeWizard()
      wizard.courseStore.createCourse.mockResolvedValue({
        data: { id: 77, instructor: { id: 5 }, supervisor: { id: 8 } },
      })
      wizard.form.value.name = 'Curso Teste'
      wizard.form.value.training_id = 3
      wizard.form.value.instructor_id = 5

      await wizard.submitInfoStep()

      expect(wizard.form.value.supervisor_id).toBe(8)
      expect(wizard.form.value.instructor_id).toBe(5)
    })

    it('atualiza (não cria de novo) quando já existe courseId, sem mexer no preço', async () => {
      const wizard = makeWizard({ query: { courseId: '5' } })
      wizard.courseStore.updateCourse.mockResolvedValue({})
      wizard.form.value.name = 'Curso'
      wizard.form.value.training_id = 1
      wizard.form.value.instructor_id = 2

      await wizard.submitInfoStep()

      expect(wizard.courseStore.updateCourse).toHaveBeenCalledWith('5', expect.any(Object))
      expect(wizard.courseStore.updateCourse.mock.calls[0][1]).not.toHaveProperty('price')
      expect(wizard.courseStore.createCourse).not.toHaveBeenCalled()
    })

    it('reenvia instructor_id e supervisor_id no update quando já carregados (CourseUpdateRequest exige os dois)', async () => {
      const wizard = makeWizard({ query: { courseId: '5' } })
      wizard.courseStore.updateCourse.mockResolvedValue({})
      wizard.form.value.name = 'Curso'
      wizard.form.value.training_id = 1
      wizard.form.value.instructor_id = 2
      wizard.form.value.supervisor_id = 8

      await wizard.submitInfoStep()

      expect(wizard.courseStore.updateCourse).toHaveBeenCalledWith(
        '5',
        expect.objectContaining({ instructor_id: 2, supervisor_id: 8 }),
      )
    })

    it('não reenvia instructor_id nem supervisor_id no update quando Trainer (prohibited no backend)', async () => {
      useAuthStore.mockReturnValue({
        user: { id: 9, name: 'Trainer' },
        isAuthenticated: true,
        hasRole: (role) => role === 'trainer',
      })
      const wizard = makeWizard({ query: { courseId: '5' } })
      wizard.courseStore.updateCourse.mockResolvedValue({})
      wizard.form.value.name = 'Curso'
      wizard.form.value.training_id = 1
      wizard.form.value.instructor_id = 9
      wizard.form.value.supervisor_id = 8

      await wizard.submitInfoStep()

      const payload = wizard.courseStore.updateCourse.mock.calls[0][1]
      expect(payload.instructor_id).toBeUndefined()
      expect(payload.supervisor_id).toBeUndefined()
    })

    it('mapeia erros da API pros campos do formulário', async () => {
      const wizard = makeWizard()
      wizard.courseStore.createCourse.mockRejectedValue(new Error('API'))
      wizard.parseError.mockReturnValue({ fieldErrors: { name: 'Já existe' } })
      wizard.form.value.name = 'Curso'
      wizard.form.value.training_id = 1
      wizard.form.value.instructor_id = 2

      const ok = await wizard.submitInfoStep()

      expect(ok).toBe(false)
      expect(wizard.errors.value.name).toBe('Já existe')
    })
  })

  describe('submitPriceStep — última etapa, sozinha', () => {
    it('bloqueia preço negativo', async () => {
      const wizard = makeWizard({ query: { courseId: '5' } })
      const ok = await wizard.submitPriceStep(-10)
      expect(ok).toBe(false)
      expect(wizard.errors.value.price).toBeTruthy()
      expect(wizard.courseStore.updateCourse).not.toHaveBeenCalled()
    })

    it('aceita preço 0 (curso gratuito)', async () => {
      const wizard = makeWizard({ query: { courseId: '5' } })
      wizard.courseStore.updateCourse.mockResolvedValue({})
      const ok = await wizard.submitPriceStep(0)
      expect(ok).toBe(true)
      expect(wizard.courseStore.updateCourse).toHaveBeenCalledWith('5', { price: 0 })
    })

    it('salva o preço e conclui (navega pra course-edit)', async () => {
      const wizard = makeWizard({ query: { courseId: '5' } })
      wizard.courseStore.updateCourse.mockResolvedValue({})
      await wizard.submitPriceStep(199.9)
      // o backend valida o preço como inteiro, então o valor é arredondado
      expect(wizard.courseStore.updateCourse).toHaveBeenCalledWith('5', { price: 200 })
      expect(wizard.router.push).toHaveBeenCalledWith({ name: 'course-edit', params: { id: '5' } })
    })

    it('reenvia instructor_id e supervisor_id junto do preço (CourseUpdateRequest exige os dois)', async () => {
      const wizard = makeWizard({ query: { courseId: '5' } })
      wizard.courseStore.updateCourse.mockResolvedValue({})
      wizard.form.value.instructor_id = 2
      wizard.form.value.supervisor_id = 8

      await wizard.submitPriceStep(50)

      expect(wizard.courseStore.updateCourse).toHaveBeenCalledWith(
        '5',
        { price: 50, instructor_id: 2, supervisor_id: 8 },
      )
    })

    it('envia is_active junto do preço quando definido', async () => {
      const wizard = makeWizard({ query: { courseId: '5' } })
      wizard.courseStore.updateCourse.mockResolvedValue({})
      wizard.form.value.is_active = true

      await wizard.submitPriceStep(50)

      expect(wizard.courseStore.updateCourse.mock.calls[0][1].is_active).toBe(true)
    })

    it('não envia is_active quando desconhecido (null)', async () => {
      const wizard = makeWizard({ query: { courseId: '5' } })
      wizard.courseStore.updateCourse.mockResolvedValue({})

      await wizard.submitPriceStep(50)

      expect(wizard.courseStore.updateCourse.mock.calls[0][1]).not.toHaveProperty('is_active')
    })

    it('manda só o preço quando Trainer (instructor_id/supervisor_id são prohibited no backend)', async () => {
      useAuthStore.mockReturnValue({
        user: { id: 9, name: 'Trainer' },
        isAuthenticated: true,
        hasRole: (role) => role === 'trainer',
      })
      const wizard = makeWizard({ query: { courseId: '5' } })
      wizard.courseStore.updateCourse.mockResolvedValue({})
      wizard.form.value.instructor_id = 9
      wizard.form.value.supervisor_id = 8

      await wizard.submitPriceStep(50)

      expect(wizard.courseStore.updateCourse).toHaveBeenCalledWith('5', { price: 50 })
    })
  })

  describe('loadDependencyOptions', () => {
    it('busca cursos publicados, escopados ao próprio instrutor quando Trainer', async () => {
      useAuthStore.mockReturnValue({
        user: { id: 9, name: 'Trainer' },
        isAuthenticated: true,
        hasRole: (role) => role === 'trainer',
      })
      const wizard = makeWizard()
      await wizard.loadDependencyOptions()
      expect(wizard.courseStore.fetchCourses).toHaveBeenCalledWith({
        perPage: 'all',
        is_published: true,
        instructor_id: 9,
      })
    })

    it('busca todos os cursos publicados (sem escopo de instrutor) pra Admin/Developer', async () => {
      const wizard = makeWizard()
      await wizard.loadDependencyOptions()
      expect(wizard.courseStore.fetchCourses).toHaveBeenCalledWith({
        perPage: 'all',
        is_published: true,
      })
    })
  })

  describe('navegação entre etapas', () => {
    it('não avança além da etapa 1 sem courseId', async () => {
      const wizard = makeWizard()
      await wizard.goNext()
      expect(wizard.currentStep.value).toBe(1)
    })

    it('navega livremente entre etapas quando courseId já existe', async () => {
      const wizard = makeWizard({ query: { courseId: '5' } })
      await wizard.goNext()
      expect(wizard.currentStep.value).toBe(2)
      await wizard.goBack()
      expect(wizard.currentStep.value).toBe(1)
    })

    it('não ultrapassa o total de etapas', async () => {
      const wizard = makeWizard({ query: { courseId: '5', step: 3 } })
      wizard.currentStep.value = 3
      await wizard.goNext()
      expect(wizard.currentStep.value).toBe(3)
    })
  })

  describe('loadExistingCourse', () => {
    it('popula o formulário e retoma a etapa salva na query', async () => {
      nodeService.listByCourse.mockResolvedValue({ data: [{ id: 1, lessons: [{ id: 1 }] }] })
      const wizard = makeWizard({ query: { courseId: '5', step: '3' } })
      wizard.courseStore.fetchCourse.mockResolvedValue({
        data: {
          name: 'Curso X',
          training_id: 2,
          instructor: { id: 4 },
          supervisor: { id: 8 },
          price: 100,
          course_dependency_id: null,
        },
      })

      await wizard.loadExistingCourse()

      expect(wizard.form.value.name).toBe('Curso X')
      expect(wizard.form.value.instructor_id).toBe(4)
      expect(wizard.form.value.supervisor_id).toBe(8)
      expect(wizard.form.value.price).toBe(100)
      expect(wizard.nodes.value).toHaveLength(1)
      expect(wizard.lessonsCount.value).toBe(1)
      expect(wizard.currentStep.value).toBe(3)
    })

    it('traz as aulas de cada módulo junto (contador e aulas já na retomada do curso)', async () => {
      nodeService.listByCourse.mockResolvedValue({ data: [{ id: 1 }, { id: 2 }] })
      lessonService.listByNode.mockImplementation(async (id) => ({
        data: id === 1 ? [{ id: 10 }, { id: 11 }] : [{ id: 20 }],
      }))
      const wizard = makeWizard({ query: { courseId: '5', step: '2' } })
      wizard.courseStore.fetchCourse.mockResolvedValue({ data: { name: 'Curso X', training_id: 2 } })

      await wizard.loadExistingCourse()

      expect(lessonService.listByNode).toHaveBeenCalledTimes(2)
      expect(wizard.lessonsCount.value).toBe(3)
    })

    it('marca loadError e mantém a etapa 1 quando o fetch falha (não finge que é um curso novo)', async () => {
      const wizard = makeWizard({ query: { courseId: '5', step: '2' } })
      wizard.courseStore.fetchCourse.mockRejectedValue(new Error('network'))

      await wizard.loadExistingCourse()

      expect(wizard.loadError.value).toBe(true)
      expect(wizard.currentStep.value).toBe(1)
      expect(wizard.courseId.value).toBe('5')
    })
  })

  describe('três etapas (conteúdo junta currículo e prova final)', () => {
    it('o assistente tem 3 etapas', () => {
      expect(makeWizard().totalSteps).toBe(3)
    })

    it('goToStep recusa a etapa 4, que não existe mais', async () => {
      const wizard = makeWizard({ query: { courseId: '5' } })
      await wizard.goToStep(4)
      expect(wizard.currentStep.value).toBe(1)
      expect(wizard.router.replace).not.toHaveBeenCalled()
    })

    it('na etapa de conteúdo sem módulos, "Continuar" não avança e avisa que falta um módulo', async () => {
      const wizard = makeWizard({ query: { courseId: '5' } })
      await wizard.goToStep(2)
      wizard.router.replace.mockClear()

      const result = await wizard.goNext()

      expect(result).toBe(false)
      expect(wizard.currentStep.value).toBe(2)
      expect(wizard.contentError.value).toBe('course_wizard.error_modules_required')
      expect(wizard.router.replace).not.toHaveBeenCalled()
    })

    it('na etapa de conteúdo com módulo, "Continuar" segue para o preço e limpa o aviso', async () => {
      const wizard = makeWizard({ query: { courseId: '5' } })
      await wizard.goToStep(2)
      await wizard.goNext() // sem módulo: avisa
      wizard.nodes.value = [{ id: 1 }]
      await wizard.goNext()
      expect(wizard.currentStep.value).toBe(3)
      expect(wizard.contentError.value).toBe('')
    })

    it('"Pular" segue direto para o preço mesmo sem módulos, sem avisar', async () => {
      const wizard = makeWizard({ query: { courseId: '5' } })
      await wizard.goToStep(2)
      await wizard.skipContent()
      expect(wizard.currentStep.value).toBe(3)
      expect(wizard.contentError.value).toBe('')
    })

    it('o aviso some quando um módulo é adicionado', async () => {
      const wizard = makeWizard({ query: { courseId: '5' } })
      await wizard.goToStep(2)
      await wizard.goNext()
      expect(wizard.contentError.value).not.toBe('')
      wizard.nodes.value = [{ id: 1 }]
      await nextTick()
      expect(wizard.contentError.value).toBe('')
    })

    it('clearContentError e goBack também limpam o aviso', async () => {
      const wizard = makeWizard({ query: { courseId: '5' } })
      await wizard.goToStep(2)
      await wizard.goNext()
      wizard.clearContentError()
      expect(wizard.contentError.value).toBe('')
      await wizard.goNext()
      await wizard.goBack()
      expect(wizard.contentError.value).toBe('')
      expect(wizard.currentStep.value).toBe(1)
    })

    it('a regra do módulo só vale na etapa de conteúdo: da etapa 1 o goNext segue normalmente', async () => {
      const wizard = makeWizard({ query: { courseId: '5' } })
      await wizard.goNext()
      expect(wizard.currentStep.value).toBe(2)
      expect(wizard.contentError.value).toBe('')
    })

    it('link antigo com step=4 cai na última etapa (preço)', async () => {
      nodeService.listByCourse.mockResolvedValue({ data: [] })
      const wizard = makeWizard({ query: { courseId: '5', step: '4' } })
      wizard.courseStore.fetchCourse.mockResolvedValue({ data: { name: 'X', training_id: 1 } })
      await wizard.loadExistingCourse()
      expect(wizard.currentStep.value).toBe(3)
    })

    it('step fora do intervalo é ajustado para o limite', async () => {
      nodeService.listByCourse.mockResolvedValue({ data: [] })
      const wizard = makeWizard({ query: { courseId: '5', step: '0' } })
      wizard.courseStore.fetchCourse.mockResolvedValue({ data: { name: 'X', training_id: 1 } })
      await wizard.loadExistingCourse()
      expect(wizard.currentStep.value).toBe(1)
    })
  })

  describe('finish', () => {
    it('navega pra tela de edição do curso', () => {
      const wizard = makeWizard({ query: { courseId: '9' } })
      wizard.finish()
      expect(wizard.router.push).toHaveBeenCalledWith({ name: 'course-edit', params: { id: '9' } })
    })
  })
})

// ── Capa do curso ────────────────────────────────────────────────
function makeCourseImage({ file = null, removePayload = {}, upload = vi.fn().mockResolvedValue({ uploaded: true, ready: true }) } = {}) {
  return {
    file: { value: file },
    removePayload: vi.fn(() => removePayload),
    markSaved: vi.fn(),
    load: vi.fn(),
    upload,
  }
}

function makeWizardWithImage(courseImage, { query = {} } = {}) {
  const courseStore = makeStore()
  const router = makeRouter()
  const instance = useCourseWizard({
    courseStore,
    router,
    route: { query },
    t: makeT(),
    parseError: makeParseError(),
    courseImage,
  })
  instance.form.value.name = 'Curso'
  instance.form.value.training_id = 3
  instance.form.value.instructor_id = 5
  return { ...instance, courseStore, router }
}

describe('useCourseWizard — capa do curso', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
    useAuthStore.mockReturnValue({ user: { id: 1 }, isAuthenticated: true, hasRole: vi.fn(() => false) })
  })

  it('cria o curso e envia a capa com o id novo antes de avançar', async () => {
    const courseImage = makeCourseImage({ file: new File(['x'], 'c.png', { type: 'image/png' }) })
    const wizard = makeWizardWithImage(courseImage)
    wizard.courseStore.createCourse.mockResolvedValue({ data: { id: 77 } })

    expect(await wizard.submitInfoStep()).toBe(true)

    expect(courseImage.upload).toHaveBeenCalledWith('77')
    expect(wizard.currentStep.value).toBe(2)
  })

  it('sem imagem escolhida não envia nada', async () => {
    const courseImage = makeCourseImage()
    const wizard = makeWizardWithImage(courseImage)
    wizard.courseStore.createCourse.mockResolvedValue({ data: { id: 77 } })

    await wizard.submitInfoStep()

    expect(courseImage.upload).not.toHaveBeenCalled()
  })

  it('falha no envio fica na etapa 1, mantém o courseId e mostra o erro', async () => {
    const courseImage = makeCourseImage({
      file: new File(['x'], 'c.png', { type: 'image/png' }),
      upload: vi.fn().mockRejectedValue(new Error('403')),
    })
    const wizard = makeWizardWithImage(courseImage)
    wizard.courseStore.createCourse.mockResolvedValue({ data: { id: 77 } })

    expect(await wizard.submitInfoStep()).toBe(false)

    expect(wizard.courseId.value).toBe('77')
    expect(wizard.currentStep.value).toBe(1)
    expect(wizard.errors.value.thumbnail).toBe('course_image.upload_failed')
  })

  it('update leva remove_thumbnail quando a capa foi removida e avisa o composable', async () => {
    const courseImage = makeCourseImage({ removePayload: { remove_thumbnail: true } })
    const wizard = makeWizardWithImage(courseImage, { query: { courseId: '5' } })
    wizard.courseStore.updateCourse.mockResolvedValue({})

    await wizard.submitInfoStep()

    expect(wizard.courseStore.updateCourse).toHaveBeenCalledWith(
      '5',
      expect.objectContaining({ remove_thumbnail: true }),
    )
    expect(courseImage.markSaved).toHaveBeenCalled()
  })

  it('o create nunca leva remove_thumbnail', async () => {
    const courseImage = makeCourseImage({ removePayload: { remove_thumbnail: true } })
    const wizard = makeWizardWithImage(courseImage)
    wizard.courseStore.createCourse.mockResolvedValue({ data: { id: 77 } })

    await wizard.submitInfoStep()

    expect(wizard.courseStore.createCourse.mock.calls[0][0]).not.toHaveProperty('remove_thumbnail')
  })

  it('retomar um curso carrega a capa salva no composable de imagem', async () => {
    const courseImage = makeCourseImage()
    const wizard = makeWizardWithImage(courseImage, { query: { courseId: '5' } })
    const course = { name: 'C', thumbnail_path: 'https://pub/c.png' }
    wizard.courseStore.fetchCourse.mockResolvedValue({ data: course })
    nodeService.listByCourse.mockResolvedValue({ data: [] })

    await wizard.loadExistingCourse()

    expect(courseImage.load).toHaveBeenCalledWith(course)
  })
})
