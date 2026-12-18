import { ref, computed } from 'vue'
import preferenceService from '@/services/preference.service'

const sameSet = (a, b) => a.length === b.length && a.every((x) => b.includes(x))

/**
 * useMyPreferences — lets the logged-in user re-open and edit their own
 * preferences (training types + entities) after the onboarding step.
 *
 * Selection is kept as plain values (training-type `value` strings and entity
 * ids); saving diffs against what is stored: removed items are deleted and new
 * ones are created in a single batch.
 *
 * @param {Object}   deps
 * @param {Object}   deps.authStore  Needs `user.id`.
 * @param {Function} deps.t          vue-i18n translate function.
 */
export function useMyPreferences({ authStore, t }) {
  const loading = ref(false)
  const saving = ref(false)
  const justSaved = ref(false)
  const error = ref('')

  const trainingTypes = ref([])
  const entities = ref([])
  const existing = ref([])
  const selectedTrainingTypes = ref([])
  const selectedEntityIds = ref([])

  const storedTrainingTypes = computed(() =>
    existing.value.filter((p) => p.training_type).map((p) => p.training_type),
  )
  const storedEntityIds = computed(() =>
    existing.value.filter((p) => p.entity?.id).map((p) => p.entity.id),
  )

  const isDirty = computed(
    () =>
      !sameSet(selectedTrainingTypes.value, storedTrainingTypes.value) ||
      !sameSet(selectedEntityIds.value, storedEntityIds.value),
  )

  const applyStored = () => {
    selectedTrainingTypes.value = [...storedTrainingTypes.value]
    selectedEntityIds.value = [...storedEntityIds.value]
  }

  const fetchExisting = async () => {
    existing.value = await preferenceService.listByUser(authStore.user.id)
  }

  const load = async () => {
    if (!authStore.user?.id) return
    loading.value = true
    error.value = ''
    try {
      const [types, ents] = await Promise.all([
        preferenceService.getTrainingTypes(),
        preferenceService.getEntities(),
        fetchExisting(),
      ])
      trainingTypes.value = Array.isArray(types) ? types : []
      entities.value = Array.isArray(ents) ? ents : ents?.data || []
      applyStored()
    } catch {
      error.value = t('profile.preferences_error_load')
    } finally {
      loading.value = false
    }
  }

  const save = async () => {
    if (!isDirty.value || saving.value) return false
    saving.value = true
    justSaved.value = false
    error.value = ''

    try {
      const removed = existing.value.filter((p) => {
        if (p.training_type) return !selectedTrainingTypes.value.includes(p.training_type)
        if (p.entity?.id) return !selectedEntityIds.value.includes(p.entity.id)
        return false
      })
      const newTypes = selectedTrainingTypes.value.filter((v) => !storedTrainingTypes.value.includes(v))
      const newEntityIds = selectedEntityIds.value.filter((id) => !storedEntityIds.value.includes(id))

      for (const pref of removed) {
        await preferenceService.delete(pref.id)
      }
      if (newTypes.length || newEntityIds.length) {
        await preferenceService.createBatch(authStore.user.id, newTypes, newEntityIds)
      }

      await fetchExisting()
      applyStored()
      justSaved.value = true
      return true
    } catch {
      error.value = t('profile.preferences_error_save')
      return false
    } finally {
      saving.value = false
    }
  }

  return {
    loading,
    saving,
    justSaved,
    error,
    trainingTypes,
    entities,
    selectedTrainingTypes,
    selectedEntityIds,
    isDirty,
    load,
    save,
  }
}
