import { ref, computed } from 'vue'
import preferenceService from '@/services/preference.service'
import authService from '@/services/auth.service'
import { scheduleTour } from '@/lib/tourProgress'

// Ordem das telas da experiência de boas-vindas.
const STEPS = ['welcome', 'areas', 'tech']

/**
 * usePreferences — loads training-type / entity options, drives the
 * welcome → areas → technologies steps and handles the preference-setup
 * submission.
 *
 * @param {Object} deps
 * @param {Object}   deps.router  Vue Router instance.
 * @param {Object}   [deps.route] Current route (read for a pending `redirect`
 *   query param — set when login sent the user here instead of straight back
 *   to where they came from, because they had no preferences yet).
 * @param {Function} deps.t       vue-i18n translate function.
 */
export function usePreferences({ router, route, t }) {
  // ─── State ────────────────────────────────────────────────────────────────
  const loading = ref(true)
  const saving = ref(false)
  const error = ref('')

  const trainingTypes = ref([])
  const entities = ref([])
  const selectedTrainingTypes = ref([])
  const selectedEntities = ref([])

  // ─── Steps ────────────────────────────────────────────────────────────────
  const step = ref(STEPS[0])
  const stepIndex = computed(() => STEPS.indexOf(step.value))
  const isWelcome = computed(() => step.value === 'welcome')
  const isLastStep = computed(() => step.value === STEPS[STEPS.length - 1])
  // A tela de boas-vindas não conta como etapa: o contador cobre só as perguntas.
  const totalQuestionSteps = STEPS.length - 1

  const firstName = computed(() => {
    const name = authService.getUser()?.name
    return typeof name === 'string' ? name.trim().split(/\s+/)[0] : ''
  })

  const next = () => {
    if (stepIndex.value < STEPS.length - 1) step.value = STEPS[stepIndex.value + 1]
  }

  const back = () => {
    if (stepIndex.value > 0) step.value = STEPS[stepIndex.value - 1]
  }

  // ─── Selection ────────────────────────────────────────────────────────────
  const isTrainingTypeSelected = (type) =>
    selectedTrainingTypes.value.some((selected) => selected.value === type.value)

  const toggleTrainingType = (type) => {
    selectedTrainingTypes.value = isTrainingTypeSelected(type)
      ? selectedTrainingTypes.value.filter((selected) => selected.value !== type.value)
      : [...selectedTrainingTypes.value, type]
    error.value = ''
  }

  const isEntitySelected = (id) => selectedEntities.value.includes(id)

  const toggleEntity = (id) => {
    selectedEntities.value = isEntitySelected(id)
      ? selectedEntities.value.filter((selectedId) => selectedId !== id)
      : [...selectedEntities.value, id]
    error.value = ''
  }

  const hasSelection = computed(
    () => selectedTrainingTypes.value.length > 0 || selectedEntities.value.length > 0,
  )

  // ─── Load ─────────────────────────────────────────────────────────────────
  const loadData = async () => {
    try {
      const [typesResponse, entitiesResponse] = await Promise.all([
        preferenceService.getTrainingTypes(),
        preferenceService.getEntities(),
      ])
      trainingTypes.value = typesResponse.data || typesResponse
      entities.value = entitiesResponse.data || entitiesResponse
    } catch {
      error.value = t('preferences.error_loading')
    } finally {
      loading.value = false
    }
  }

  // Where to send the user once preferences are set — back to
  // wherever login was trying to take them before it detoured here for
  // missing preferences, or home if there was nowhere pending.
  const redirectTarget = () => route?.query?.redirect || { name: 'home' }

  // ─── Submit ───────────────────────────────────────────────────────────────
  const submit = async () => {
    if (!selectedTrainingTypes.value.length && !selectedEntities.value.length) {
      error.value = t('preferences.error_select_one')
      return
    }

    saving.value = true
    error.value = ''

    try {
      const user = authService.getUser()
      const trainingTypeValues = selectedTrainingTypes.value.map((type) => type.value)
      await preferenceService.createBatch(user.id, trainingTypeValues, selectedEntities.value)
      authService.setHasPreferences(true)
      scheduleTour(user.id)
      router.push(redirectTarget())
    } catch {
      error.value = t('preferences.error_saving')
    } finally {
      saving.value = false
    }
  }

  return {
    loading,
    saving,
    error,
    trainingTypes,
    entities,
    selectedTrainingTypes,
    selectedEntities,
    step,
    stepIndex,
    isWelcome,
    isLastStep,
    totalQuestionSteps,
    firstName,
    hasSelection,
    next,
    back,
    isTrainingTypeSelected,
    toggleTrainingType,
    isEntitySelected,
    toggleEntity,
    loadData,
    submit,
  }
}
