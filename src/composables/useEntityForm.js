import { ref, watch } from 'vue'
import { useMediaRemoval } from '@/composables/useMediaRemoval'
import entityService from '@/services/entity.service'
import azureBlobService from '@/services/azureBlob.service'
import { useBlobRegistration } from '@/composables/useBlobRegistration'

/**
 * useEntityForm — manages form state and validation for an entity (organisation)
 * modal. Accepts a reactive `entityProp` (from `computed(() => props.entity)`)
 * so the form auto-populates when the entity changes.
 *
 * @param {import('vue').Ref} entityProp  Reactive prop containing the entity to
 *                                         edit, or null when creating.
 */
export function useEntityForm(entityProp) {
  const loading = ref(false)
  const errorMessage = ref('')
  const successMessage = ref('')
  const errors = ref({})
  const isEditing = ref(false)

  const initialForm = {
    name: '',
    logo: null,
    dominant_color: '',
    secondary_color: '',
  }

  const form = ref({ ...initialForm })

  // a logo já salva que o usuário removeu viaja como `remove_logo` no update.
  const media = useMediaRemoval({ logo: 'remove_logo' })

  // ─── Sync form when prop changes ─────────────────────────────────────────
  watch(
    entityProp,
    (entity) => {
      errors.value = {}
      errorMessage.value = ''
      successMessage.value = ''
      media.reset()

      if (entity) {
        isEditing.value = true
        form.value = {
          name: entity.name || '',
          logo: null,
          dominant_color: entity.dominant_color || '',
          secondary_color: entity.secondary_color || '',
        }
      } else {
        isEditing.value = false
        form.value = { ...initialForm }
      }
    },
    { immediate: true },
  )

  // ─── Validation ───────────────────────────────────────────────────────────
  const COLOR_REGEX = /^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/

  const validateForm = (hasLogoPreview = false) => {
    errors.value = {}

    if (!form.value.name?.trim()) {
      errors.value.name = 'O nome é obrigatório'
    }

    if (!form.value.logo && !isEditing.value && !hasLogoPreview) {
      errors.value.logo = 'A logo é obrigatória'
    }

    if (!form.value.dominant_color?.trim()) {
      errors.value.dominant_color = 'A cor dominante é obrigatória'
    } else if (!COLOR_REGEX.test(form.value.dominant_color)) {
      errors.value.dominant_color = 'Formato de cor inválido'
    }

    if (!form.value.secondary_color?.trim()) {
      errors.value.secondary_color = 'A cor secundária é obrigatória'
    } else if (!COLOR_REGEX.test(form.value.secondary_color)) {
      errors.value.secondary_color = 'Formato de cor inválido'
    }

    return Object.keys(errors.value).length === 0
  }

  const blobRegistration = useBlobRegistration()

  // ─── Azure Blob SAS upload ────────────────────────────────────────────────
  /**
   * Requests a SAS token and uploads the entity logo directly to Azure Blob, then
   * waits for the webhook to register it — so the list reloaded after saving
   * already has the new logo.
   * @param {number} entityId
   * @param {File}   file
   * @returns {Promise<boolean>} whether the backend registered the logo in time
   */
  const uploadEntityLogo = async (entityId, file) => {
    const target = { origin: 'entities', originId: entityId, inputAlias: 'logo' }
    const previous = await blobRegistration.snapshot(target)
    const extension = file.name.split('.').pop().toLowerCase()
    const sizekb = Math.ceil(file.size / 1024)
    const sasResponse = await azureBlobService.requestSasToken({
      mime: file.type,
      extension,
      size: sizekb,
      origin: 'entities',
      origin_id: entityId,
      input_alias: 'logo',
    })
    const { responseUrl } = sasResponse.data
    await azureBlobService.uploadToBlob(responseUrl, file)
    const { ready } = await blobRegistration.waitForUpload(target, previous)
    return ready
  }

  // ─── Save ─────────────────────────────────────────────────────────────────
  /**
   * 1. Persists text fields (name, colors) via JSON — no files in the body.
   * 2. Uploads logo to Azure Blob via SAS if a new file was selected.
   *    The webhook writes the logo path to the DB automatically.
   */
  const save = async (entityId, logoPreview) => {
    errorMessage.value = ''
    successMessage.value = ''

    if (!validateForm(logoPreview)) return false

    loading.value = true
    try {
      // Text-only payload — logo travels via Azure Blob SAS
      const data = { name: form.value.name }
      if (form.value.dominant_color) data.dominant_color = form.value.dominant_color
      if (form.value.secondary_color) data.secondary_color = form.value.secondary_color

      let savedId = entityId
      if (isEditing.value && entityId) {
        Object.assign(data, media.payload({ logo: form.value.logo instanceof File }))
        await entityService.update(entityId, data)
        media.reset()
        successMessage.value = 'Entidade atualizada com sucesso!'
      } else {
        const response = await entityService.create(data)
        savedId = response?.data?.id ?? response?.id
        successMessage.value = 'Entidade criada com sucesso!'
      }

      // Upload logo via SAS (webhook writes logo column automatically)
      if (form.value.logo instanceof File && savedId) {
        const registered = await uploadEntityLogo(savedId, form.value.logo)
        if (!registered) successMessage.value += ' A logo pode levar alguns instantes para aparecer.'
      }

      return true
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
        errorMessage.value = 'Erro ao salvar entidade. Tente novamente.'
      }
      return false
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
    media.reset()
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
    markRemoved: media.markRemoved,
    unmarkRemoved: media.unmarkRemoved,
  }
}
