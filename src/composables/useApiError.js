import { ref, computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { getApiErrorMessageKey } from '@/lib/apiErrorMessages'

/**
 * Normalizes an error thrown by a service into a consistent shape.
 * Handles both raw axios errors and pre-processed errors (e.g., error.response?.data).
 */
function normalizeError(err) {
  // Raw axios error (service did not catch it)
  if (err?.response) {
    return {
      status: err.response.status,
      message: err.response.data?.message || err.message || '',
      errors: err.response.data?.errors || {},
    }
  }

  // Pre-processed: service threw { status, message, errors } (no .response)
  if (err?.status || err?.message !== undefined || err?.errors !== undefined || err?.error !== undefined) {
    const hasFieldErrors = err?.errors && Object.keys(err.errors).length > 0
    return {
      status: err?.status || (hasFieldErrors ? 422 : 0),
      message: err?.message || err?.error || '',
      errors: err?.errors || {},
    }
  }

  // Network failure or truly unknown error
  return {
    status: 0,
    message: err?.message || '',
    errors: {},
  }
}

/**
 * Composable for handling backend API errors.
 *
 * `apiError` is a computed that re-translates automatically when the locale changes.
 *
 * Usage:
 *   const { apiError, parseError, clearError } = useApiError()
 *
 *   // In catch block:
 *   const { fieldErrors } = parseError(err, errors.value)
 *   Object.assign(errors.value, fieldErrors)
 *
 *   // In template:
 *   <ApiErrorAlert :error="apiError" @dismiss="clearError" />
 */
export function useApiError() {
  const { t, locale } = useI18n()

  // Internal state: stores the i18n key (not the translated string) so the
  // message re-translates whenever the locale changes.
  const _error = ref(null) // { key: string, raw: string | null } | null

  // Exposed as a computed so consumers always get the current translation.
  const apiError = computed(() => {
    void locale.value // reactive dependency — re-runs when language changes
    if (!_error.value) return null
    return {
      friendly: t(_error.value.key),
      raw: _error.value.raw,
    }
  })

  /**
   * Parses a caught error and sets apiError accordingly.
   *
   * @param {*} err - The caught error from a service call
   * @param {Object} currentFormErrors - The form's current errors object (to avoid duplicating
   *   field errors already shown by frontend validation)
   * @returns {{ fieldErrors: Object }} - Backend field errors not yet shown by frontend validation,
   *   ready to be merged into the form's errors object
   */
  function parseError(err, currentFormErrors = {}) {
    const { status, message, errors: backendFieldErrors } = normalizeError(err)

    // Split backend field errors into those already covered vs new ones
    const newFieldErrors = {}
    for (const [field, messages] of Object.entries(backendFieldErrors)) {
      if (!currentFormErrors[field]) {
        newFieldErrors[field] = Array.isArray(messages) ? messages[0] : messages
      }
    }

    const hasBackendFieldErrors = Object.keys(backendFieldErrors).length > 0
    const hasNewFieldErrors = Object.keys(newFieldErrors).length > 0
    const allFieldsCoveredByForm = hasBackendFieldErrors && !hasNewFieldErrors

    // If all backend field errors are already displayed by form validation, suppress general error
    if (allFieldsCoveredByForm) {
      _error.value = null
      return { fieldErrors: newFieldErrors }
    }

    const key = getApiErrorMessageKey(status)

    // Show raw backend message only when it adds info the friendly message doesn't already cover
    const raw = message && message !== t(key) ? message : null

    _error.value = { key, raw }
    return { fieldErrors: newFieldErrors }
  }

  function clearError() {
    _error.value = null
  }

  return { apiError, parseError, clearError }
}
