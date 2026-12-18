import { ref, computed } from 'vue'
import { validateSignatureFile, readFileAsDataUri } from '@/lib/signatureImage'

/**
 * useSignatureUpload — escolha, validação e envio da assinatura do usuário.
 *
 * A API não devolve a assinatura já cadastrada, então a prévia mostra só a imagem escolhida nesta
 * sessão. Quem não escolhe nada não envia `signature`, e a assinatura existente é preservada.
 *
 * @param {Object}   [deps]
 * @param {Function} [deps.save]  `async (dataUri) => void`; omitido quando o envio vai junto com outro
 *   formulário (modal de usuário), que lê `preview` ao montar o payload.
 */
export function useSignatureUpload({ save = null } = {}) {
  const preview = ref('')
  const savedPreview = ref('')
  const errorKey = ref('')
  const errorMessage = ref('')
  const saving = ref(false)
  const justSaved = ref(false)

  /** Há uma imagem escolhida que ainda não foi enviada. */
  const isDirty = computed(() => !!preview.value && preview.value !== savedPreview.value)

  const clearError = () => {
    errorKey.value = ''
    errorMessage.value = ''
  }

  const select = async (file) => {
    clearError()
    justSaved.value = false

    const invalid = validateSignatureFile(file)
    if (invalid) {
      errorKey.value = invalid
      return false
    }

    try {
      preview.value = await readFileAsDataUri(file)
      return true
    } catch {
      errorKey.value = 'signature.error_read'
      return false
    }
  }

  const clear = () => {
    preview.value = ''
    savedPreview.value = ''
    justSaved.value = false
    clearError()
  }

  const submit = async () => {
    if (!save || !isDirty.value) return false

    clearError()
    saving.value = true
    try {
      await save(preview.value)
      savedPreview.value = preview.value
      justSaved.value = true
      return true
    } catch (err) {
      errorMessage.value = err?.response?.data?.errors?.signature?.[0] ?? err?.response?.data?.message ?? ''
      if (!errorMessage.value) errorKey.value = 'signature.error_save'
      return false
    } finally {
      saving.value = false
    }
  }

  return { preview, errorKey, errorMessage, saving, justSaved, isDirty, select, clear, submit }
}
