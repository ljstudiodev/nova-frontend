import { describe, it, expect, vi, beforeEach } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'
import { useCourseForm } from '../useCourseForm'
import { useAuthStore } from '@/stores/auth.store'

vi.mock('@/stores/auth.store', () => ({
  useAuthStore: vi.fn(() => ({
    user: { id: 1, name: 'Test' },
    isAuthenticated: true,
    hasRole: vi.fn(() => false),
  })),
}))

// ── Helpers ──────────────────────────────────────────────────────────────────
const makeT = () => (key) => key

const makeStore = () => ({
  createCourse: vi.fn(),
})

const makeRouter = () => ({ push: vi.fn() })

const makeParseError = () =>
  vi.fn(() => ({ fieldErrors: {} }))

function makeForm() {
  const courseStore = makeStore()
  const router = makeRouter()
  const t = makeT()
  const parseError = makeParseError()
  const instance = useCourseForm({ courseStore, router, t, parseError })
  return { ...instance, courseStore, router, parseError }
}

// ─────────────────────────────────────────────────────────────────────────────

describe('useCourseForm', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
    useAuthStore.mockReturnValue({
      user: { id: 1, name: 'Test' },
      isAuthenticated: true,
      hasRole: vi.fn(() => false),
    })
  })

  // ── validateForm ───────────────────────────────────────────────────────────
  describe('validateForm', () => {
    it('returns true when all required fields are filled', () => {
      const { form, validateForm } = makeForm()
      form.value = { name: 'Curso', training_id: 1, instructor_id: 2, course_dependency_id: null }
      expect(validateForm(0)).toBe(true)
    })

    it('errors when name is empty', () => {
      const { form, errors, validateForm } = makeForm()
      form.value.name = ''
      form.value.training_id = 1
      form.value.instructor_id = 1
      validateForm(0)
      expect(errors.value.name).toBe('course_create.error_name_required')
    })

    it('errors when training_id is missing', () => {
      const { form, errors, validateForm } = makeForm()
      form.value.name = 'Curso'
      form.value.training_id = ''
      form.value.instructor_id = 1
      validateForm(0)
      expect(errors.value.training_id).toBe('course_create.error_training_required')
    })

    it('errors when instructor_id is missing', () => {
      const { form, errors, validateForm } = makeForm()
      form.value.name = 'Curso'
      form.value.training_id = 1
      form.value.instructor_id = ''
      validateForm(0)
      expect(errors.value.instructor_id).toBe('course_create.error_instructor_required')
    })

    it('errors when price is negative', () => {
      const { form, errors, validateForm } = makeForm()
      form.value.name = 'Curso'
      form.value.training_id = 1
      form.value.instructor_id = 1
      validateForm(-5)
      expect(errors.value.price).toBe('course_create.error_price_invalid')
    })

    it('accepts price of 0', () => {
      const { form, errors, validateForm } = makeForm()
      form.value.name = 'Curso'
      form.value.training_id = 1
      form.value.instructor_id = 1
      validateForm(0)
      expect(errors.value.price).toBeUndefined()
    })

    it('does not require instructor_id for a Trainer', () => {
      useAuthStore.mockReturnValue({
        user: { id: 9, name: 'Trainer' },
        isAuthenticated: true,
        hasRole: (role) => role === 'trainer',
      })
      const { form, errors, validateForm } = makeForm()
      form.value.name = 'Curso'
      form.value.training_id = 1
      form.value.instructor_id = ''
      expect(validateForm(0)).toBe(true)
      expect(errors.value.instructor_id).toBeUndefined()
    })
  })

  // ── submit ─────────────────────────────────────────────────────────────────
  describe('submit', () => {
    it('does not call createCourse when validation fails', async () => {
      const { submit, courseStore } = makeForm()
      // form starts empty → invalid
      await submit(0)
      expect(courseStore.createCourse).not.toHaveBeenCalled()
    })

    it('calls createCourse with correct payload and redirects on success', async () => {
      const { form, submit, courseStore, router } = makeForm()
      courseStore.createCourse.mockResolvedValue({})
      form.value = { name: 'Curso A', training_id: 3, instructor_id: 5, course_dependency_id: null }

      await submit(99.9)

      expect(courseStore.createCourse).toHaveBeenCalledWith({
        name: 'Curso A',
        training_id: 3,
        instructor_id: 5,
        supervisor_id: 1,
        price: 99.9,
      })
      expect(router.push).toHaveBeenCalledWith({ name: 'admin-courses' })
    })

    it('includes course_dependency_id in payload when set', async () => {
      const { form, submit, courseStore } = makeForm()
      courseStore.createCourse.mockResolvedValue({})
      form.value = { name: 'Curso', training_id: 1, instructor_id: 1, course_dependency_id: 7 }

      await submit(0)

      expect(courseStore.createCourse).toHaveBeenCalledWith(
        expect.objectContaining({ course_dependency_id: 7 }),
      )
    })

    it('calls parseError and merges field errors on API failure', async () => {
      const { form, errors, submit, courseStore, parseError } = makeForm()
      courseStore.createCourse.mockRejectedValue(new Error('API'))
      parseError.mockReturnValue({ fieldErrors: { name: 'Já existe' } })
      form.value = { name: 'Curso', training_id: 1, instructor_id: 1, course_dependency_id: null }

      await submit(0)

      expect(parseError).toHaveBeenCalled()
      expect(errors.value.name).toBe('Já existe')
    })

    it('omits instructor_id from the payload for a Trainer', async () => {
      useAuthStore.mockReturnValue({
        user: { id: 9, name: 'Trainer' },
        isAuthenticated: true,
        hasRole: (role) => role === 'trainer',
      })
      const { form, submit, courseStore } = makeForm()
      courseStore.createCourse.mockResolvedValue({})
      form.value = { name: 'Curso', training_id: 1, instructor_id: '', course_dependency_id: null }

      await submit(0)

      expect(courseStore.createCourse).toHaveBeenCalledWith({
        name: 'Curso',
        training_id: 1,
        price: 0,
      })
      expect(courseStore.createCourse.mock.calls[0][0]).not.toHaveProperty('supervisor_id')
    })
  })
})
