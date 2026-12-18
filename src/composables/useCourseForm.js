import { ref, computed } from 'vue'
import { useAuthStore } from '@/stores/auth.store'

/**
 * useCourseForm — form state, validation and create-submit for CourseCreateView.
 *
 * Price is intentionally excluded from the form because CourseCreateView manages
 * it via the `useCurrencyInput` composable; instead, the numeric price value is
 * passed directly into `validateForm(price)` and `submit(price)`.
 *
 * @param {Object} deps
 * @param {Object}   deps.courseStore  Pinia course store (createCourse, lists…).
 * @param {Object}   deps.router       Vue Router instance.
 * @param {Function} deps.t            i18n translate function.
 * @param {Function} deps.parseError   useApiError().parseError — parses server errors
 *                                     into field-level messages.
 */
export function useCourseForm({ courseStore, router, t, parseError }) {
  const authStore = useAuthStore()
  const isTrainer = computed(() => authStore.hasRole('trainer'))

  const form = ref({
    name: '',
    training_id: '',
    instructor_id: '',
    course_dependency_id: null,
  })

  const errors = ref({})

  // ─── Validation ───────────────────────────────────────────────────────────
  /**
   * @param {number} price  Numeric price value from useCurrencyInput.
   */
  const validateForm = (price = 0) => {
    errors.value = {}

    if (!form.value.name?.trim()) {
      errors.value.name = t('course_create.error_name_required')
    }
    if (!form.value.training_id) {
      errors.value.training_id = t('course_create.error_training_required')
    }
    if (!isTrainer.value && !form.value.instructor_id) {
      errors.value.instructor_id = t('course_create.error_instructor_required')
    }
    if ((price ?? 0) < 0) {
      errors.value.price = t('course_create.error_price_invalid')
    }

    return Object.keys(errors.value).length === 0
  }

  // ─── Submit ───────────────────────────────────────────────────────────────
  /**
   * @param {number} price  Numeric price value from useCurrencyInput.
   */
  const submit = async (price = 0) => {
    if (!validateForm(price)) return

    try {
      const payload = {
        name: form.value.name,
        training_id: parseInt(form.value.training_id),
        price,
      }
      // instructor_id: Trainer becomes the instructor automatically (backend
      // forces it); only Admin/Developer choose it explicitly.
      if (!isTrainer.value && form.value.instructor_id) {
        payload.instructor_id = parseInt(form.value.instructor_id)
      }
      // supervisor_id: obrigatório no create para Admin/Developer e não há
      // campo na tela — o próprio usuário logado assume a supervisão. Para
      // Trainer o backend resolve sozinho.
      if (!isTrainer.value && authStore.user?.id) {
        payload.supervisor_id = authStore.user.id
      }
      if (form.value.course_dependency_id) {
        payload.course_dependency_id = parseInt(form.value.course_dependency_id)
      }

      await courseStore.createCourse(payload)
      router.push({ name: 'admin-courses' })
    } catch (err) {
      const { fieldErrors } = parseError(err, errors.value)
      Object.assign(errors.value, fieldErrors)
    }
  }

  return { form, errors, isTrainer, validateForm, submit }
}
