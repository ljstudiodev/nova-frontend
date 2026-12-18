import { ref, computed } from 'vue'

/**
 * useTrainingForm — form state, validation, load and submit for
 * TrainingCreateView and TrainingEditView.
 *
 * When `trainingId` is null/undefined the composable operates in **create** mode:
 *   - `loadTraining()` is a no-op.
 *   - `submit()` calls `trainingStore.createTraining`.
 *
 * When `trainingId` has a value the composable operates in **edit** mode:
 *   - `loadTraining()` fetches and populates the form.
 *   - `submit()` calls `trainingStore.updateTraining`.
 *
 * @param {Object} deps
 * @param {import('vue').Ref|null} deps.trainingId   Ref (or null) for the training id.
 * @param {Object}                 deps.trainingStore Pinia training store.
 * @param {Object}                 deps.router        Vue Router instance.
 * @param {Function}               deps.t             i18n translate function.
 * @param {Function}               deps.parseError    useApiError().parseError.
 */
export function useTrainingForm({ trainingId, trainingStore, router, t, parseError }) {
  // ─── State ────────────────────────────────────────────────────────────────
  const form = ref({
    name: '',
    entity_id: '',
    training_type: '',
    training_dependency_id: null,
  })

  const errors = ref({})
  const loadingTraining = ref(false)

  // ─── Derived lists ────────────────────────────────────────────────────────
  /** In edit mode, exclude the current training from the dependency picker. */
  const availableTrainings = computed(() => {
    if (!trainingId?.value) return trainingStore.trainingsList
    const id = parseInt(trainingId.value)
    return trainingStore.trainingsList.filter((tr) => tr.id !== id)
  })

  // ─── Validation ───────────────────────────────────────────────────────────
  const validateForm = () => {
    errors.value = {}

    if (!form.value.name?.trim()) {
      errors.value.name = t('training_create.error_name_required')
    }
    if (!form.value.entity_id) {
      errors.value.entity_id = t('training_create.error_entity_required')
    }
    if (!form.value.training_type) {
      errors.value.training_type = t('training_create.error_type_required')
    }

    return Object.keys(errors.value).length === 0
  }

  // ─── Load (edit mode only) ────────────────────────────────────────────────
  const loadTraining = async () => {
    if (!trainingId?.value) return

    loadingTraining.value = true
    try {
      await trainingStore.fetchTraining(trainingId.value)
      const current = trainingStore.currentTraining
      if (current) {
        form.value = {
          name: current.name || '',
          entity_id: current.entity_id || current.entity?.id || '',
          training_type: current.training_type || '',
          training_dependency_id: current.training_dependency_id || null,
        }
      }
    } catch (err) {
      parseError(err)
    } finally {
      loadingTraining.value = false
    }
  }

  // ─── Submit ───────────────────────────────────────────────────────────────
  const submit = async () => {
    if (!validateForm()) return

    try {
      const payload = {
        name: form.value.name,
        entity_id: parseInt(form.value.entity_id),
        training_type: form.value.training_type,
      }
      if (form.value.training_dependency_id) {
        payload.training_dependency_id = parseInt(form.value.training_dependency_id)
      }

      if (trainingId?.value) {
        await trainingStore.updateTraining(trainingId.value, payload)
      } else {
        await trainingStore.createTraining(payload)
      }

      router.push({ name: 'admin-trainings' })
    } catch (err) {
      const { fieldErrors } = parseError(err, errors.value)
      Object.assign(errors.value, fieldErrors)
    }
  }

  return {
    form,
    errors,
    loadingTraining,
    availableTrainings,
    validateForm,
    loadTraining,
    submit,
  }
}
