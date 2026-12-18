import { ref, nextTick } from 'vue'
import userService from '@/services/user.service'

/**
 * useProfileEditor — manages inline field editing, validation, and save logic
 * for the user profile page.
 *
 * @param {Object} authStore   Pinia auth store (needs `user`, `updateUser`).
 * @param {Function} t         vue-i18n translate function.
 * @param {Function} toastError Toast error emitter.
 */
export function useProfileEditor(authStore, t, toastError) {
  // ─── Inline-edit state ──────────────────────────────────────────────────
  const editingField = ref(null)
  const tempValue = ref('')
  const fieldSaving = ref(null)
  const savedField = ref(null)

  // ─── Field input refs (bound in the template) ───────────────────────────
  const nameInputRef = ref(null)
  const emailInputRef = ref(null)
  const phoneInputRef = ref(null)
  const userDocInputRef = ref(null)

  // ─── Main form data ──────────────────────────────────────────────────────
  const form = ref({
    name: '',
    email: '',
    phone: '',
    user_doc: '',
  })

  // ─── Validation errors ───────────────────────────────────────────────────
  const errors = ref({
    name: '',
    email: '',
    phone: '',
    user_doc: '',
    current_password: '',
    new_password: '',
    new_password_confirmation: '',
  })

  // ─── Password section state ──────────────────────────────────────────────
  const passwordForm = ref({
    current_password: '',
    new_password: '',
    new_password_confirmation: '',
  })
  const passwordSaving = ref(false)
  const passwordJustSaved = ref(false)

  // ─── Data formatters (used when loading from API) ────────────────────────
  function _formatPhone(raw) {
    if (!raw) return ''
    const d = String(raw).replace(/\D/g, '')
    if (d.length === 11) return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`
    if (d.length === 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`
    return raw
  }

  function _formatDoc(raw) {
    if (!raw) return ''
    const d = String(raw).replace(/\D/g, '')
    if (d.length === 11) return `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6, 9)}-${d.slice(9)}`
    return raw
  }

  // ─── Load user data ──────────────────────────────────────────────────────
  /**
   * Pre-fills form from the auth store (immediate) then fetches full profile
   * data (phone, user_doc) from the API and merges it in.
   */
  async function loadUser() {
    const user = authStore.user
    form.value.name  = user?.name  || ''
    form.value.email = user?.email || ''

    try {
      const res  = await userService.getUser(user?.id)
      const data = res.data?.data ?? res.data ?? res
      form.value.name     = data.name      || form.value.name
      form.value.email    = data.email     || form.value.email
      form.value.phone    = _formatPhone(data.phone)
      form.value.user_doc = _formatDoc(data.user_doc)
    } catch {
      // API failure — keep values already set from the store
    }
  }

  // ─── Inline edit helpers ─────────────────────────────────────────────────
  function startEdit(field, value) {
    editingField.value = field
    tempValue.value = value || ''
    errors.value[field] = ''

    nextTick(() => {
      const inputRefs = {
        name: nameInputRef,
        email: emailInputRef,
        phone: phoneInputRef,
        user_doc: userDocInputRef,
      }
      inputRefs[field]?.value?.focus()
    })
  }

  function cancelEdit() {
    editingField.value = null
    tempValue.value = ''
    errors.value.name = ''
    errors.value.email = ''
    errors.value.phone = ''
    errors.value.user_doc = ''
  }

  // ─── Field validation ────────────────────────────────────────────────────
  function validateField(field) {
    errors.value[field] = ''

    if (field === 'name' && !tempValue.value.trim()) {
      errors.value.name = t('profile.error_name_required')
      return false
    }
    if (field === 'email') {
      if (!tempValue.value.trim()) {
        errors.value.email = t('profile.error_email_required')
        return false
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(tempValue.value)) {
        errors.value.email = t('profile.error_email_invalid')
        return false
      }
    }
    return true
  }

  // ─── Save a single field ─────────────────────────────────────────────────
  async function saveField(field) {
    if (!validateField(field)) return

    fieldSaving.value = field
    try {
      const userId = authStore.user?.id
      const cleanPhone = (field === 'phone' ? tempValue.value : form.value.phone).replace(/\D/g, '')
      const cleanDoc   = (field === 'user_doc' ? tempValue.value : form.value.user_doc).replace(/\D/g, '')

      await userService.update(userId, {
        name:     field === 'name'  ? tempValue.value : form.value.name,
        email:    field === 'email' ? tempValue.value : form.value.email,
        phone:    cleanPhone || undefined,
        user_doc: cleanDoc   || undefined,
      })

      form.value[field] = tempValue.value

      if (field === 'name' || field === 'email') {
        authStore.updateUser({ ...authStore.user, [field]: tempValue.value })
      }

      editingField.value = null
      savedField.value = field
      setTimeout(() => {
        if (savedField.value === field) savedField.value = null
      }, 2000)
    } catch (err) {
      const apiError = err.response?.data
      if (apiError?.errors?.[field]) {
        const msg = apiError.errors[field]
        errors.value[field] = Array.isArray(msg) ? msg[0] : msg
      } else {
        toastError(apiError?.message || t('profile.error_save'))
      }
    } finally {
      fieldSaving.value = null
    }
  }

  // ─── Password validation ─────────────────────────────────────────────────
  function validatePassword() {
    errors.value.current_password = ''
    errors.value.new_password = ''
    errors.value.new_password_confirmation = ''

    if (!passwordForm.value.current_password) {
      errors.value.current_password = t('profile.error_current_password_required')
      return false
    }
    if (!passwordForm.value.new_password) {
      errors.value.new_password = t('profile.error_new_password_required')
      return false
    }
    if (passwordForm.value.new_password.length < 8) {
      errors.value.new_password = t('profile.error_password_min_length')
      return false
    }
    if (passwordForm.value.new_password !== passwordForm.value.new_password_confirmation) {
      errors.value.new_password_confirmation = t('profile.error_passwords_dont_match')
      return false
    }
    return true
  }

  // ─── Save password ───────────────────────────────────────────────────────
  async function savePassword() {
    if (!validatePassword()) return

    passwordSaving.value = true
    try {
      await userService.update(authStore.user?.id, {
        name: form.value.name,
        email: form.value.email,
        current_password: passwordForm.value.current_password,
        password: passwordForm.value.new_password,
        password_confirmation: passwordForm.value.new_password_confirmation,
      })

      passwordForm.value = { current_password: '', new_password: '', new_password_confirmation: '' }
      passwordJustSaved.value = true
      setTimeout(() => { passwordJustSaved.value = false }, 2500)
    } catch (err) {
      const apiError = err.response?.data
      if (apiError?.errors) {
        const fieldMap = { password: 'new_password', password_confirmation: 'new_password_confirmation' }
        Object.entries(apiError.errors).forEach(([f, msgs]) => {
          const key = fieldMap[f] ?? f
          if (errors.value[key] !== undefined) {
            errors.value[key] = Array.isArray(msgs) ? msgs[0] : msgs
          }
        })
      } else {
        toastError(apiError?.message || t('profile.error_change_password'))
      }
    } finally {
      passwordSaving.value = false
    }
  }

  return {
    // form
    form,
    errors,
    passwordForm,
    // inline edit
    editingField,
    tempValue,
    fieldSaving,
    savedField,
    // input refs
    nameInputRef,
    emailInputRef,
    phoneInputRef,
    userDocInputRef,
    // password
    passwordSaving,
    passwordJustSaved,
    // methods
    loadUser,
    startEdit,
    cancelEdit,
    saveField,
    savePassword,
  }
}
