import { describe, it, expect, vi, beforeEach } from 'vitest'
import { ref } from 'vue'
import { useTrainingForm } from '../useTrainingForm'

// ── Helpers ───────────────────────────────────────────────────────────────────
const makeT = () => (key) => key
const makeRouter = () => ({ push: vi.fn() })
const makeParseError = () => vi.fn(() => ({ fieldErrors: {} }))

const makeStore = (extra = {}) => ({
  trainingsList: [],
  currentTraining: null,
  fetchTraining: vi.fn(),
  createTraining: vi.fn(),
  updateTraining: vi.fn(),
  ...extra,
})

function makeForm({ trainingIdValue = null, storeExtra = {} } = {}) {
  const trainingId = trainingIdValue != null ? ref(trainingIdValue) : null
  const trainingStore = makeStore(storeExtra)
  const router = makeRouter()
  const t = makeT()
  const parseError = makeParseError()
  const instance = useTrainingForm({ trainingId, trainingStore, router, t, parseError })
  return { ...instance, trainingId, trainingStore, router, parseError }
}

// ─────────────────────────────────────────────────────────────────────────────

describe('useTrainingForm', () => {
  beforeEach(() => vi.clearAllMocks())

  // ── availableTrainings ────────────────────────────────────────────────────
  describe('availableTrainings', () => {
    it('returns all trainings in create mode (trainingId null)', () => {
      const trainings = [{ id: 1 }, { id: 2 }]
      const { availableTrainings } = makeForm({ storeExtra: { trainingsList: trainings } })
      expect(availableTrainings.value).toHaveLength(2)
    })

    it('excludes the current training in edit mode', () => {
      const trainings = [{ id: 1 }, { id: 2 }, { id: 3 }]
      const { availableTrainings } = makeForm({ trainingIdValue: '2', storeExtra: { trainingsList: trainings } })
      expect(availableTrainings.value.map((t) => t.id)).toEqual([1, 3])
    })
  })

  // ── validateForm ──────────────────────────────────────────────────────────
  describe('validateForm', () => {
    it('returns true when all required fields are filled', () => {
      const { form, validateForm } = makeForm()
      form.value = { name: 'Treinamento', entity_id: 1, training_type: 'curso', training_dependency_id: null }
      expect(validateForm()).toBe(true)
    })

    it('errors when name is empty', () => {
      const { form, errors, validateForm } = makeForm()
      form.value.name = ''
      form.value.entity_id = 1
      form.value.training_type = 'curso'
      validateForm()
      expect(errors.value.name).toBe('training_create.error_name_required')
    })

    it('errors when entity_id is missing', () => {
      const { form, errors, validateForm } = makeForm()
      form.value.name = 'T'
      form.value.entity_id = ''
      form.value.training_type = 'curso'
      validateForm()
      expect(errors.value.entity_id).toBe('training_create.error_entity_required')
    })

    it('errors when training_type is missing', () => {
      const { form, errors, validateForm } = makeForm()
      form.value.name = 'T'
      form.value.entity_id = 1
      form.value.training_type = ''
      validateForm()
      expect(errors.value.training_type).toBe('training_create.error_type_required')
    })

    it('returns false when multiple fields are missing', () => {
      const { validateForm } = makeForm()
      expect(validateForm()).toBe(false)
    })
  })

  // ── loadTraining ──────────────────────────────────────────────────────────
  describe('loadTraining', () => {
    it('does nothing when trainingId is null', async () => {
      const { loadTraining, trainingStore } = makeForm({ trainingIdValue: null })
      await loadTraining()
      expect(trainingStore.fetchTraining).not.toHaveBeenCalled()
    })

    it('populates form from store currentTraining', async () => {
      const currentTraining = { name: 'Trein X', entity_id: 3, training_type: 'bootcamp', training_dependency_id: null }
      const store = makeStore({ currentTraining, fetchTraining: vi.fn().mockResolvedValue({}) })
      const trainingId = ref('7')
      const instance = useTrainingForm({ trainingId, trainingStore: store, router: makeRouter(), t: makeT(), parseError: makeParseError() })

      await instance.loadTraining()

      expect(instance.form.value.name).toBe('Trein X')
      expect(instance.form.value.entity_id).toBe(3)
      expect(instance.form.value.training_type).toBe('bootcamp')
    })

    it('calls parseError on failure', async () => {
      const store = makeStore({ fetchTraining: vi.fn().mockRejectedValue(new Error()) })
      const parseError = makeParseError()
      const instance = useTrainingForm({ trainingId: ref('7'), trainingStore: store, router: makeRouter(), t: makeT(), parseError })
      await instance.loadTraining()
      expect(parseError).toHaveBeenCalled()
    })

    it('sets loadingTraining false after completion', async () => {
      const store = makeStore({ currentTraining: { name: 'T', entity_id: 1, training_type: 'c', training_dependency_id: null }, fetchTraining: vi.fn().mockResolvedValue({}) })
      const instance = useTrainingForm({ trainingId: ref('7'), trainingStore: store, router: makeRouter(), t: makeT(), parseError: makeParseError() })
      await instance.loadTraining()
      expect(instance.loadingTraining.value).toBe(false)
    })
  })

  // ── submit (create mode) ──────────────────────────────────────────────────
  describe('submit — create mode', () => {
    it('does not call createTraining when validation fails', async () => {
      const { submit, trainingStore } = makeForm()
      await submit()
      expect(trainingStore.createTraining).not.toHaveBeenCalled()
    })

    it('calls createTraining with correct payload and redirects', async () => {
      const { form, submit, trainingStore, router } = makeForm()
      trainingStore.createTraining.mockResolvedValue({})
      form.value = { name: 'Curso A', entity_id: 2, training_type: 'bootcamp', training_dependency_id: null }

      await submit()

      expect(trainingStore.createTraining).toHaveBeenCalledWith({
        name: 'Curso A',
        entity_id: 2,
        training_type: 'bootcamp',
      })
      expect(router.push).toHaveBeenCalledWith({ name: 'admin-trainings' })
    })

    it('includes training_dependency_id when set', async () => {
      const { form, submit, trainingStore } = makeForm()
      trainingStore.createTraining.mockResolvedValue({})
      form.value = { name: 'T', entity_id: 1, training_type: 'c', training_dependency_id: 5 }
      await submit()
      expect(trainingStore.createTraining).toHaveBeenCalledWith(
        expect.objectContaining({ training_dependency_id: 5 }),
      )
    })

    it('calls parseError and merges field errors on API failure', async () => {
      const { form, errors, submit, trainingStore, parseError } = makeForm()
      trainingStore.createTraining.mockRejectedValue(new Error())
      parseError.mockReturnValue({ fieldErrors: { name: 'Já existe' } })
      form.value = { name: 'T', entity_id: 1, training_type: 'c', training_dependency_id: null }
      await submit()
      expect(errors.value.name).toBe('Já existe')
    })
  })

  // ── submit (edit mode) ────────────────────────────────────────────────────
  describe('submit — edit mode', () => {
    it('calls updateTraining instead of createTraining', async () => {
      const trainings = [{ id: 1 }]
      const { form, submit, trainingStore, router } = makeForm({
        trainingIdValue: '7',
        storeExtra: { trainingsList: trainings, updateTraining: vi.fn().mockResolvedValue({}) },
      })
      form.value = { name: 'T Edit', entity_id: 1, training_type: 'c', training_dependency_id: null }
      await submit()
      expect(trainingStore.updateTraining).toHaveBeenCalledWith('7', expect.objectContaining({ name: 'T Edit' }))
      expect(router.push).toHaveBeenCalledWith({ name: 'admin-trainings' })
    })
  })
})
