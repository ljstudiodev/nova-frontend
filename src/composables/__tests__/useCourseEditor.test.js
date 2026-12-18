import { describe, it, expect, vi, beforeEach } from 'vitest'
import { ref } from 'vue'
import { setActivePinia, createPinia } from 'pinia'
import { useCourseEditor } from '../useCourseEditor'
import { useAuthStore } from '@/stores/auth.store'

// ── Service mock ──────────────────────────────────────────────────────────────
vi.mock('@/services/node.service', () => ({
  default: { listByCourse: vi.fn() },
}))
import nodeService from '@/services/node.service'

vi.mock('@/services/lesson.service', () => ({
  default: { listByNode: vi.fn() },
}))
import lessonService from '@/services/lesson.service'

vi.mock('@/stores/auth.store', () => ({
  useAuthStore: vi.fn(() => ({
    user: { id: 1, name: 'Test' },
    isAuthenticated: true,
    hasRole: vi.fn(() => false),
  })),
}))

// ── Helpers ───────────────────────────────────────────────────────────────────
const makeT = () => (key) => key

const makeStore = (courses = []) => ({
  coursesList: courses,
  fetchCourse: vi.fn(),
  createCourse: vi.fn(),
  updateCourse: vi.fn(),
})

const makeToast = () => ({ success: vi.fn(), error: vi.fn(), warning: vi.fn() })
const makeRouter = () => ({ push: vi.fn() })

function makeEditor({ courseIdValue = null, storeOptions = {} } = {}) {
  const courseId = ref(courseIdValue)
  const courseStore = makeStore(storeOptions.courses || [])
  const toast = makeToast()
  const router = makeRouter()
  const t = makeT()
  const editor = useCourseEditor({ courseId, courseStore, router, toast, t })
  return { ...editor, courseId, courseStore, toast, router }
}

// ─────────────────────────────────────────────────────────────────────────────

describe('useCourseEditor', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
    useAuthStore.mockReturnValue({
      user: { id: 1, name: 'Test' },
      isAuthenticated: true,
      hasRole: vi.fn(() => false),
    })
  })

  // ── coursesList (computed) ─────────────────────────────────────────────────
  describe('coursesList', () => {
    it('returns all courses when courseId is null', () => {
      const courses = [{ id: 1 }, { id: 2 }]
      const { coursesList } = makeEditor({ storeOptions: { courses } })
      expect(coursesList.value).toHaveLength(2)
    })

    it('excludes the current course from the list', () => {
      const courses = [{ id: 1 }, { id: 2 }, { id: 3 }]
      const { coursesList } = makeEditor({ courseIdValue: '2', storeOptions: { courses } })
      expect(coursesList.value.map((c) => c.id)).toEqual([1, 3])
    })
  })

  // ── validateCourseInfo ────────────────────────────────────────────────────
  describe('validateCourseInfo', () => {
    it('returns true when all fields are valid', () => {
      const { courseData, validateCourseInfo } = makeEditor()
      courseData.value = { name: 'Curso', training_id: 1, instructor_id: 2, supervisor_id: 3, price: 0, course_dependency_id: null }
      expect(validateCourseInfo()).toBe(true)
    })

    it('returns false and populates errors when fields are missing', () => {
      const { courseData, errors, validateCourseInfo } = makeEditor()
      courseData.value = { name: '', training_id: '', instructor_id: '', supervisor_id: '', price: 0, course_dependency_id: null }
      const result = validateCourseInfo()
      expect(result).toBe(false)
      expect(errors.value.name).toBeTruthy()
      expect(errors.value.training_id).toBeTruthy()
      expect(errors.value.instructor_id).toBeTruthy()
    })

    it('errors when price is negative', () => {
      const { courseData, errors, validateCourseInfo } = makeEditor()
      courseData.value = { name: 'C', training_id: 1, instructor_id: 1, supervisor_id: 1, price: -1, course_dependency_id: null }
      validateCourseInfo()
      expect(errors.value.price).toBeTruthy()
    })

    it('does not require instructor_id for a Trainer', () => {
      useAuthStore.mockReturnValue({
        user: { id: 9, name: 'Trainer' },
        isAuthenticated: true,
        hasRole: (role) => role === 'trainer',
      })
      const { courseData, errors, validateCourseInfo } = makeEditor()
      courseData.value = { name: 'Curso', training_id: 1, instructor_id: '', supervisor_id: 3, price: 0, course_dependency_id: null }
      expect(validateCourseInfo()).toBe(true)
      expect(errors.value.instructor_id).toBeUndefined()
    })
  })

  // ── loadNodes ──────────────────────────────────────────────────────────────
  describe('loadNodes', () => {
    it('does nothing when courseId is null', async () => {
      const { loadNodes } = makeEditor({ courseIdValue: null })
      await loadNodes()
      expect(nodeService.listByCourse).not.toHaveBeenCalled()
    })

    it('populates nodes from service', async () => {
      nodeService.listByCourse.mockResolvedValue({ data: [{ id: 1 }] })
      const { loadNodes, nodes } = makeEditor({ courseIdValue: '5' })
      await loadNodes()
      expect(nodes.value).toHaveLength(1)
    })

    it('traz as aulas de cada módulo junto com a lista (contador e aulas já na abertura)', async () => {
      nodeService.listByCourse.mockResolvedValue({ data: [{ id: 1 }, { id: 2 }] })
      lessonService.listByNode.mockImplementation(async (nodeId) => ({
        data: nodeId === 1 ? [{ id: 10 }, { id: 11 }] : [],
      }))
      const { loadNodes, nodes } = makeEditor({ courseIdValue: '5' })
      await loadNodes()
      expect(lessonService.listByNode).toHaveBeenCalledWith(1)
      expect(lessonService.listByNode).toHaveBeenCalledWith(2)
      expect(nodes.value[0].lessons).toHaveLength(2)
      expect(nodes.value[1].lessons).toEqual([])
    })

    it('aceita a resposta das aulas sem o envelope { data }', async () => {
      nodeService.listByCourse.mockResolvedValue({ data: [{ id: 1 }] })
      lessonService.listByNode.mockResolvedValue([{ id: 10 }])
      const { loadNodes, nodes } = makeEditor({ courseIdValue: '5' })
      await loadNodes()
      expect(nodes.value[0].lessons).toEqual([{ id: 10 }])
    })

    it('falha nas aulas de um módulo deixa só ele vazio, sem derrubar a lista', async () => {
      nodeService.listByCourse.mockResolvedValue({ data: [{ id: 1 }, { id: 2 }] })
      lessonService.listByNode.mockImplementation(async (nodeId) => {
        if (nodeId === 1) throw new Error('falhou')
        return { data: [{ id: 20 }] }
      })
      const { loadNodes, nodes, toast } = makeEditor({ courseIdValue: '5' })
      await loadNodes()
      expect(nodes.value[0].lessons).toEqual([])
      expect(nodes.value[1].lessons).toEqual([{ id: 20 }])
      expect(toast.error).not.toHaveBeenCalled()
    })

    it('ao recarregar (módulo salvo), reaproveita as aulas já carregadas sem nova requisição', async () => {
      nodeService.listByCourse.mockResolvedValue({ data: [{ id: 1 }] })
      lessonService.listByNode.mockResolvedValue({ data: [{ id: 10 }] })
      const { loadNodes, nodes } = makeEditor({ courseIdValue: '5' })
      await loadNodes()
      nodeService.listByCourse.mockResolvedValue({ data: [{ id: 1, name: 'Renomeado' }] })
      await loadNodes()
      expect(lessonService.listByNode).toHaveBeenCalledTimes(1)
      expect(nodes.value[0].name).toBe('Renomeado')
      expect(nodes.value[0].lessons).toEqual([{ id: 10 }])
    })

    it('módulo novo no recarregamento busca as aulas só dele', async () => {
      nodeService.listByCourse.mockResolvedValue({ data: [{ id: 1 }] })
      lessonService.listByNode.mockResolvedValue({ data: [] })
      const { loadNodes } = makeEditor({ courseIdValue: '5' })
      await loadNodes()
      nodeService.listByCourse.mockResolvedValue({ data: [{ id: 1 }, { id: 2 }] })
      await loadNodes()
      expect(lessonService.listByNode).toHaveBeenCalledTimes(2)
      expect(lessonService.listByNode).toHaveBeenLastCalledWith(2)
    })

    it('módulo que já traz as aulas não pede de novo', async () => {
      nodeService.listByCourse.mockResolvedValue({ data: [{ id: 1, lessons: [{ id: 9 }] }] })
      const { loadNodes, nodes } = makeEditor({ courseIdValue: '5' })
      await loadNodes()
      expect(lessonService.listByNode).not.toHaveBeenCalled()
      expect(nodes.value[0].lessons).toEqual([{ id: 9 }])
    })

    it('calls toast.error on failure', async () => {
      nodeService.listByCourse.mockRejectedValue(new Error())
      const { loadNodes, toast } = makeEditor({ courseIdValue: '5' })
      await loadNodes()
      expect(toast.error).toHaveBeenCalled()
    })
  })

  // ── loadCourse ─────────────────────────────────────────────────────────────
  describe('loadCourse', () => {
    it('does nothing when courseId is null', async () => {
      const { loadCourse, courseStore } = makeEditor()
      await loadCourse()
      expect(courseStore.fetchCourse).not.toHaveBeenCalled()
    })

    it('populates courseData from store response, including instructor/supervisor', async () => {
      const fakeCourse = {
        name: 'Curso X',
        training_id: 2,
        instructor: { id: 4 },
        supervisor: { id: 7 },
        price: 100,
        course_dependency_id: null,
      }
      nodeService.listByCourse.mockResolvedValue({ data: [] })
      const courseStore = makeStore()
      courseStore.fetchCourse.mockResolvedValue({ data: fakeCourse })

      const editor = useCourseEditor({
        courseId: ref('3'),
        courseStore,
        router: makeRouter(),
        toast: makeToast(),
        t: makeT(),
      })
      await editor.loadCourse()
      expect(editor.courseData.value.name).toBe('Curso X')
      expect(editor.courseData.value.price).toBe(100)
      expect(editor.courseData.value.instructor_id).toBe(4)
      expect(editor.courseData.value.supervisor_id).toBe(7)
    })

    it('lê is_active da API; sem o campo fica null (desconhecido)', async () => {
      nodeService.listByCourse.mockResolvedValue({ data: [] })
      const make = (course) => {
        const courseStore = makeStore()
        courseStore.fetchCourse.mockResolvedValue({ data: course })
        return useCourseEditor({ courseId: ref('3'), courseStore, router: makeRouter(), toast: makeToast(), t: makeT() })
      }
      const ativo = make({ name: 'A', is_active: true })
      await ativo.loadCourse()
      expect(ativo.courseData.value.is_active).toBe(true)

      const semCampo = make({ name: 'B' })
      await semCampo.loadCourse()
      expect(semCampo.courseData.value.is_active).toBeNull()
    })

    it('sets loadError on failure', async () => {
      nodeService.listByCourse.mockResolvedValue({ data: [] })
      const courseStore = makeStore()
      courseStore.fetchCourse.mockRejectedValue(new Error())
      const editor = useCourseEditor({ courseId: ref('3'), courseStore, router: makeRouter(), toast: makeToast(), t: makeT() })
      await editor.loadCourse()
      expect(editor.loadError.value).toBeTruthy()
    })
  })

  // ── save ───────────────────────────────────────────────────────────────────
  describe('save', () => {
    it('shows warning and returns early when validation fails', async () => {
      const { save, toast, courseStore } = makeEditor({ courseIdValue: '5' })
      // courseData starts empty → invalid
      await save()
      expect(toast.warning).toHaveBeenCalled()
      expect(courseStore.updateCourse).not.toHaveBeenCalled()
    })

    it('calls updateCourse with instructor_id and supervisor_id when courseId is set', async () => {
      const courseStore = makeStore()
      courseStore.updateCourse = vi.fn().mockResolvedValue({})
      const editor = useCourseEditor({ courseId: ref('5'), courseStore, router: makeRouter(), toast: makeToast(), t: makeT() })
      editor.courseData.value = { name: 'C', training_id: 1, instructor_id: 2, supervisor_id: 3, price: 0, course_dependency_id: null }
      await editor.save()
      expect(courseStore.updateCourse).toHaveBeenCalledWith(
        '5',
        expect.objectContaining({ name: 'C', instructor_id: 2, supervisor_id: 3 }),
      )
    })

    it('o price vai como inteiro (o backend recusa decimal)', async () => {
      const courseStore = makeStore()
      courseStore.updateCourse = vi.fn().mockResolvedValue({})
      const editor = useCourseEditor({ courseId: ref('5'), courseStore, router: makeRouter(), toast: makeToast(), t: makeT() })
      editor.courseData.value = { name: 'C', training_id: 1, instructor_id: 2, supervisor_id: 3, price: '199.9', course_dependency_id: null }
      await editor.save()
      expect(courseStore.updateCourse.mock.calls[0][1].price).toBe(200)
    })

    it('envia is_active no update quando é booleano', async () => {
      const courseStore = makeStore()
      courseStore.updateCourse = vi.fn().mockResolvedValue({})
      const editor = useCourseEditor({ courseId: ref('5'), courseStore, router: makeRouter(), toast: makeToast(), t: makeT() })
      editor.courseData.value = { name: 'C', training_id: 1, instructor_id: 2, supervisor_id: 3, price: 0, course_dependency_id: null, is_active: false }
      await editor.save()
      expect(courseStore.updateCourse.mock.calls[0][1].is_active).toBe(false)
    })

    it('não envia is_active no update quando desconhecido (null)', async () => {
      const courseStore = makeStore()
      courseStore.updateCourse = vi.fn().mockResolvedValue({})
      const editor = useCourseEditor({ courseId: ref('5'), courseStore, router: makeRouter(), toast: makeToast(), t: makeT() })
      editor.courseData.value = { name: 'C', training_id: 1, instructor_id: 2, supervisor_id: 3, price: 0, course_dependency_id: null, is_active: null }
      await editor.save()
      expect(courseStore.updateCourse.mock.calls[0][1]).not.toHaveProperty('is_active')
    })

    it('nunca envia is_active no create (o backend recusa)', async () => {
      const courseStore = makeStore()
      courseStore.createCourse = vi.fn().mockResolvedValue({ data: { id: 99 } })
      const editor = useCourseEditor({ courseId: ref(null), courseStore, router: makeRouter(), toast: makeToast(), t: makeT() })
      editor.courseData.value = { name: 'C', training_id: 1, instructor_id: 1, supervisor_id: '', price: 0, course_dependency_id: null, is_active: true }
      await editor.save()
      expect(courseStore.createCourse.mock.calls[0][0]).not.toHaveProperty('is_active')
    })

    it('omits instructor_id and supervisor_id from the update payload for a Trainer (prohibited no backend)', async () => {
      useAuthStore.mockReturnValue({
        user: { id: 9, name: 'Trainer' },
        isAuthenticated: true,
        hasRole: (role) => role === 'trainer',
      })
      const courseStore = makeStore()
      courseStore.updateCourse = vi.fn().mockResolvedValue({})
      const editor = useCourseEditor({ courseId: ref('5'), courseStore, router: makeRouter(), toast: makeToast(), t: makeT() })
      editor.courseData.value = { name: 'C', training_id: 1, instructor_id: '', supervisor_id: 3, price: 0, course_dependency_id: null }
      await editor.save()
      const payload = courseStore.updateCourse.mock.calls[0][1]
      expect(payload.instructor_id).toBeUndefined()
      expect(payload.supervisor_id).toBeUndefined()
    })

    it('calls createCourse and redirects when courseId is null, without supervisor_id', async () => {
      const courseStore = makeStore()
      courseStore.createCourse = vi.fn().mockResolvedValue({ data: { id: 99 } })
      const router = makeRouter()
      const editor = useCourseEditor({ courseId: ref(null), courseStore, router, toast: makeToast(), t: makeT() })
      editor.courseData.value = { name: 'C', training_id: 1, instructor_id: 1, supervisor_id: '', price: 0, course_dependency_id: null }
      await editor.save()
      expect(courseStore.createCourse).toHaveBeenCalled()
      expect(courseStore.createCourse.mock.calls[0][0].supervisor_id).toBeUndefined()
      expect(router.push).toHaveBeenCalledWith({ name: 'course-edit', params: { id: 99 } })
    })

    it('calls toast.error on API failure', async () => {
      const courseStore = makeStore()
      courseStore.updateCourse = vi.fn().mockRejectedValue({ response: { data: { message: 'Erro Z' } } })
      const toast = makeToast()
      const editor = useCourseEditor({ courseId: ref('5'), courseStore, router: makeRouter(), toast, t: makeT() })
      editor.courseData.value = { name: 'C', training_id: 1, instructor_id: 1, supervisor_id: 1, price: 0, course_dependency_id: null }
      await editor.save()
      expect(toast.error).toHaveBeenCalledWith('Erro Z')
    })
  })

  // ── setPublished ───────────────────────────────────────────────────────────
  describe('setPublished', () => {
    const make = (updateImpl) => {
      const courseStore = makeStore()
      courseStore.updateCourse = updateImpl
      const editor = useCourseEditor({ courseId: ref('5'), courseStore, router: makeRouter(), toast: makeToast(), t: makeT() })
      editor.courseData.value = { name: 'C', training_id: 1, instructor_id: 2, supervisor_id: 3, price: 0, course_dependency_id: null, is_active: false }
      return { editor, courseStore }
    }

    it('publica: grava is_active true e mantém o estado', async () => {
      const { editor, courseStore } = make(vi.fn().mockResolvedValue({}))
      expect(await editor.setPublished(true)).toBe(true)
      expect(courseStore.updateCourse).toHaveBeenCalledWith('5', expect.objectContaining({ is_active: true }))
      expect(editor.courseData.value.is_active).toBe(true)
    })

    it('volta ao estado anterior quando o salvamento falha', async () => {
      const { editor } = make(vi.fn().mockRejectedValue(new Error('fail')))
      expect(await editor.setPublished(true)).toBe(false)
      expect(editor.courseData.value.is_active).toBe(false)
    })
  })

  // ── handleNodeSaved ────────────────────────────────────────────────────────
  describe('handleNodeSaved', () => {
    it('reloads nodes', async () => {
      nodeService.listByCourse.mockResolvedValue({ data: [{ id: 10 }] })
      const { handleNodeSaved, nodes } = makeEditor({ courseIdValue: '5' })
      await handleNodeSaved()
      expect(nodes.value).toHaveLength(1)
    })
  })

  // ── openLesson ─────────────────────────────────────────────────────────────
  describe('openLesson', () => {
    it('vai para a tela da aula do curso', () => {
      const { openLesson, router } = makeEditor({ courseIdValue: '5' })
      openLesson({ id: 7 })
      expect(router.push).toHaveBeenCalledWith({
        name: 'lesson-details',
        params: { courseId: '5', lessonId: 7 },
      })
    })

    it('sem curso ou sem aula, não navega', () => {
      const a = makeEditor({ courseIdValue: null })
      a.openLesson({ id: 7 })
      expect(a.router.push).not.toHaveBeenCalled()
      const b = makeEditor({ courseIdValue: '5' })
      b.openLesson(null)
      b.openLesson({})
      expect(b.router.push).not.toHaveBeenCalled()
    })
  })
})

// ── Capa do curso ─────────────────────────────────────────────────
describe('useCourseEditor — capa do curso', () => {
  const makeImage = ({ file = null, removePayload = {}, upload } = {}) => ({
    file: { value: file },
    removePayload: vi.fn(() => removePayload),
    markSaved: vi.fn(),
    load: vi.fn(),
    upload: upload ?? vi.fn().mockResolvedValue({ uploaded: true, ready: true }),
  })
  const pngFile = () => new File(['x'], 'c.png', { type: 'image/png' })
  const valid = { name: 'C', training_id: 1, instructor_id: 2, supervisor_id: 3, price: 0, course_dependency_id: null }

  function build(courseImage, courseIdValue = '5') {
    const courseStore = makeStore()
    courseStore.updateCourse = vi.fn().mockResolvedValue({})
    courseStore.createCourse = vi.fn().mockResolvedValue({ data: { id: 99 } })
    const toast = makeToast()
    const router = makeRouter()
    const editor = useCourseEditor({ courseId: ref(courseIdValue), courseStore, router, toast, t: makeT(), courseImage })
    editor.courseData.value = { ...valid }
    return { editor, courseStore, toast, router }
  }

  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
    useAuthStore.mockReturnValue({ user: { id: 1 }, isAuthenticated: true, hasRole: vi.fn(() => false) })
  })

  it('carregar o curso carrega a capa salva no composable de imagem', async () => {
    const image = makeImage()
    const { editor, courseStore } = build(image)
    const course = { name: 'C', thumbnail_path: 'https://pub/c.png' }
    courseStore.fetchCourse.mockResolvedValue({ data: course })
    nodeService.listByCourse.mockResolvedValue({ data: [] })

    await editor.loadCourse()

    expect(image.load).toHaveBeenCalledWith(course)
  })

  it('update envia a capa escolhida depois de salvar', async () => {
    const image = makeImage({ file: pngFile() })
    const { editor } = build(image)

    await editor.save()

    expect(image.upload).toHaveBeenCalledWith('5')
  })

  it('create envia a capa com o id novo antes de ir para a edição', async () => {
    const image = makeImage({ file: pngFile() })
    const { editor, router } = build(image, null)

    await editor.save()

    expect(image.upload).toHaveBeenCalledWith(99)
    expect(router.push).toHaveBeenCalledWith({ name: 'course-edit', params: { id: 99 } })
  })

  it('update leva remove_thumbnail e avisa o composable', async () => {
    const image = makeImage({ removePayload: { remove_thumbnail: true } })
    const { editor, courseStore } = build(image)

    await editor.save()

    expect(courseStore.updateCourse.mock.calls[0][1].remove_thumbnail).toBe(true)
    expect(image.markSaved).toHaveBeenCalled()
  })

  it('sem imagem escolhida não envia nada', async () => {
    const image = makeImage()
    const { editor } = build(image)

    await editor.save()

    expect(image.upload).not.toHaveBeenCalled()
  })

  it('falha no envio só avisa: o curso já foi salvo', async () => {
    const image = makeImage({ file: pngFile(), upload: vi.fn().mockRejectedValue(new Error('403')) })
    const { editor, toast } = build(image)

    await editor.save()

    expect(toast.error).toHaveBeenCalledWith('course_image.upload_failed')
    expect(toast.success).toHaveBeenCalled()
  })

  it('registro demorado avisa que a imagem pode levar alguns instantes', async () => {
    const image = makeImage({ file: pngFile(), upload: vi.fn().mockResolvedValue({ uploaded: true, ready: false }) })
    const { editor, toast } = build(image)

    await editor.save()

    expect(toast.warning).toHaveBeenCalledWith('course_image.pending_notice')
  })
})

