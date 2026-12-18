import { ref, watch } from 'vue'
import groupService from '@/services/group.service'

/**
 * useGroupForm — manages form state, validation and save for a Group modal.
 * Accepts a reactive `groupProp` (from `computed(() => props.group)`) so the
 * form auto-populates when the group changes.
 *
 * @param {import('vue').Ref} groupProp  Reactive prop containing the group to
 *                                        edit, or null when creating.
 */
export function useGroupForm(groupProp) {
  const loading = ref(false)
  const errorMessage = ref('')
  const successMessage = ref('')
  const errors = ref({})
  const isEditing = ref(false)

  const initialForm = { name: '' }
  const form = ref({ ...initialForm })

  // ─── Sync form when prop changes ─────────────────────────────────────────
  watch(
    groupProp,
    (group) => {
      errors.value = {}
      errorMessage.value = ''
      successMessage.value = ''

      if (group) {
        isEditing.value = true
        form.value = { name: group.name || '' }
      } else {
        isEditing.value = false
        form.value = { ...initialForm }
      }
    },
    { immediate: true },
  )

  // ─── Validation ───────────────────────────────────────────────────────────
  const validateForm = () => {
    errors.value = {}

    if (!form.value.name?.trim()) {
      errors.value.name = 'O nome do grupo é obrigatório'
    }

    return Object.keys(errors.value).length === 0
  }

  // ─── Save ─────────────────────────────────────────────────────────────────
  /**
   * Creates or updates the group and returns the saved group's id so the
   * caller (GroupModal) can immediately switch to member-management mode
   * without closing and reopening the modal.
   * @param {number|null} groupId
   * @returns {Promise<number|null>} the saved group id, or null on failure.
   */
  const save = async (groupId) => {
    errorMessage.value = ''
    successMessage.value = ''

    if (!validateForm()) return null

    loading.value = true
    try {
      const data = { name: form.value.name }

      let savedId = groupId
      if (isEditing.value && groupId) {
        await groupService.update(groupId, data)
        successMessage.value = 'Grupo atualizado com sucesso!'
      } else {
        const response = await groupService.create(data)
        savedId = response?.data?.id ?? response?.id
        successMessage.value = 'Grupo criado com sucesso!'
        isEditing.value = true
      }

      return savedId
    } catch (error) {
      if (error.response?.data?.errors) {
        errors.value = error.response.data.errors
        const firstError = Object.values(error.response.data.errors)[0]
        errorMessage.value = Array.isArray(firstError) ? firstError[0] : firstError
      } else if (error.response?.data?.message) {
        errorMessage.value = error.response.data.message
      } else if (error.response?.data?.error) {
        errorMessage.value = error.response.data.error
      } else {
        errorMessage.value = 'Erro ao salvar grupo. Tente novamente.'
      }
      return null
    } finally {
      loading.value = false
    }
  }

  // ─── Reset ────────────────────────────────────────────────────────────────
  const reset = () => {
    form.value = { ...initialForm }
    errors.value = {}
    errorMessage.value = ''
    successMessage.value = ''
    isEditing.value = false
  }

  return {
    form,
    errors,
    loading,
    errorMessage,
    successMessage,
    isEditing,
    validateForm,
    save,
    reset,
  }
}
