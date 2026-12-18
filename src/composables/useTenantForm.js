import { ref, watch } from 'vue'
import tenantService from '@/services/tenant.service'
import azureBlobService from '@/services/azureBlob.service'
import { useBlobRegistration } from '@/composables/useBlobRegistration'
import { useTenantStore } from '@/stores/tenant.store'
import { useMediaRemoval } from '@/composables/useMediaRemoval'

/**
 * useTenantForm — manages form state and validation for a tenant modal.
 * Accepts a reactive `tenantProp` (from `computed(() => props.tenant)`)
 * so the form auto-populates when the tenant changes.
 *
 * @param {import('vue').Ref} tenantProp  Reactive prop containing the tenant
 *                                         to edit, or null when creating.
 */
export function useTenantForm(tenantProp) {
  const loading = ref(false)
  const errorMessage = ref('')
  const successMessage = ref('')
  const errors = ref({})
  const isEditing = ref(false)

  const initialForm = {
    name: '',
    domain: '',
    logo: null,
    icon: null,
    dominant_color: '',
    secondary_color: '',
  }

  const form = ref({ ...initialForm })

  // logo/ícone já salvos que o usuário removeu viajam como `remove_logo`/`remove_icon`.
  const media = useMediaRemoval({ logo: 'remove_logo', icon: 'remove_icon' })

  // ─── Sync form when prop changes ─────────────────────────────────────────
  watch(
    tenantProp,
    (tenant) => {
      errors.value = {}
      errorMessage.value = ''
      successMessage.value = ''
      media.reset()

      if (tenant) {
        isEditing.value = true
        form.value = {
          name: tenant.name || '',
          domain: tenant.domain || '',
          logo: null,
          icon: null,
          dominant_color: tenant.dominant_color || '',
          secondary_color: tenant.secondary_color || '',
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

  const DOMAIN_REGEX = /^(?=.{1,253}$)([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/i

  const validateForm = (hasLogoPreview = false) => {
    errors.value = {}

    if (!form.value.name?.trim()) {
      errors.value.name = 'O nome é obrigatório'
    }

    // Obrigatório ao criar; ao editar é opcional (o backend aceita vazio)
    const domain = form.value.domain?.trim()
    if (!domain) {
      if (!isEditing.value) errors.value.domain = 'O domínio é obrigatório'
    } else if (!DOMAIN_REGEX.test(domain)) {
      errors.value.domain = 'Domínio inválido (ex.: empresa.com.br)'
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
  const tenantStore = useTenantStore()

  // ─── Azure Blob SAS upload ────────────────────────────────────────────────
  /**
   * Requests a SAS token and uploads a single file directly to Azure Blob.
   * Does not wait for the webhook — see `waitForRegistered`.
   * @param {number} tenantId
   * @param {File}   file
   * @param {'logo'|'icon'} inputAlias  — matches AzureBlobDatabaseColumnAliases
   * @returns {Promise<{ target: Object, previous: string }>} what to wait for
   */
  const uploadTenantFile = async (tenantId, file, inputAlias) => {
    const target = { origin: 'tenants', originId: tenantId, inputAlias }
    const previous = await blobRegistration.snapshot(target)
    const extension = file.name.split('.').pop().toLowerCase()
    const sizekb = Math.ceil(file.size / 1024)
    const sasResponse = await azureBlobService.requestSasToken({
      mime: file.type,
      extension,
      size: sizekb,
      origin: 'tenants',
      origin_id: tenantId,
      input_alias: inputAlias,
    })
    const { responseUrl } = sasResponse.data
    await azureBlobService.uploadToBlob(responseUrl, file)
    return { target, previous }
  }

  /** Waits until the backend registered every upload; true when all of them were. */
  const waitForRegistered = async (uploads) => {
    const results = await Promise.all(
      uploads.map(({ target, previous }) => blobRegistration.waitForUpload(target, previous)),
    )
    return results.every((r) => r.ready)
  }

  // ─── Save ─────────────────────────────────────────────────────────────────
  /**
   * 1. Persists text fields (name, colors) via JSON — no files in the body.
   * 2. Uploads logo and/or icon to Azure Blob via SAS if new files were selected.
   *    The webhook writes logo/icon paths to the DB automatically.
   */
  const save = async (tenantId, logoPreview) => {
    errorMessage.value = ''
    successMessage.value = ''

    if (!validateForm(logoPreview)) return false

    loading.value = true
    try {
      // Text-only payload — files travel via Azure Blob SAS
      const data = { name: form.value.name }
      const domain = form.value.domain?.trim().toLowerCase()
      if (domain) data.domain = domain
      if (form.value.dominant_color) data.dominant_color = form.value.dominant_color
      if (form.value.secondary_color) data.secondary_color = form.value.secondary_color

      let savedId = tenantId
      if (isEditing.value && tenantId) {
        Object.assign(data, media.payload({
          logo: form.value.logo instanceof File,
          icon: form.value.icon instanceof File,
        }))
        await tenantService.update(tenantId, data)
        media.reset()
        successMessage.value = 'Organização atualizada com sucesso!'
      } else {
        const response = await tenantService.create(data)
        savedId = response?.data?.id ?? response?.id
        successMessage.value = 'Organização criada com sucesso!'
      }

      // Upload logo/icon via SAS (webhook writes the columns automatically)
      const uploads = []
      if (form.value.logo instanceof File && savedId) {
        uploads.push(await uploadTenantFile(savedId, form.value.logo, 'logo'))
      }
      if (form.value.icon instanceof File && savedId) {
        uploads.push(await uploadTenantFile(savedId, form.value.icon, 'icon'))
      }
      if (uploads.length && !(await waitForRegistered(uploads))) {
        successMessage.value += ' As imagens podem levar alguns instantes para aparecer.'
      }

      // Editing the tenant the user is logged into: refresh its branding (logo, favicon, colors)
      if (savedId != null && String(savedId) === String(tenantStore.tenantId)) {
        await tenantStore.reloadTenant().catch(() => {})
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
        errorMessage.value = 'Erro ao salvar organização. Tente novamente.'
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
