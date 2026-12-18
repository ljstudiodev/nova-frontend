import { ref, watch } from 'vue'
import lessonService from '@/services/lesson.service'
import azureBlobService from '@/services/azureBlob.service'

export const ALLOWED_THUMBNAIL_MIMES = ['image/jpeg', 'image/png', 'image/svg+xml']
export const ALLOWED_VIDEO_MIMES = ['video/mp4']
export const MAX_THUMBNAIL_MB = 2
export const MAX_VIDEO_MB = 1536 // 1.5 GB

/**
 * useLessonForm — gerencia o formulário de criação/edição de uma aula.
 * Após salvar o texto (name, node_id), faz upload de thumbnail e vídeo
 * diretamente para o Azure Blob via SAS. O webhook escreve os campos
 * thumbnail_path e video_path no banco automaticamente.
 *
 * @param {import('vue').Ref} lessonProp  Ref reativa para a lesson em edição (null = criar)
 * @param {import('vue').Ref} nodeIdProp  Ref reativa para o ID do node (necessário na criação)
 */
export function useLessonForm(lessonProp, nodeIdProp) {
  const loading = ref(false)
  const errorMessage = ref('')
  const successMessage = ref('')
  const errors = ref({})
  const isEditing = ref(false)

  const initialForm = { name: '' }
  const form = ref({ ...initialForm })
  const thumbnailFile = ref(null)
  const videoFile = ref(null)

  // ─── Sync form quando a lesson muda ──────────────────────────────────────
  watch(
    lessonProp,
    (lesson) => {
      errors.value = {}
      errorMessage.value = ''
      successMessage.value = ''
      thumbnailFile.value = null
      videoFile.value = null

      if (lesson) {
        isEditing.value = true
        form.value = { name: lesson.name || '' }
      } else {
        isEditing.value = false
        form.value = { ...initialForm }
      }
    },
    { immediate: true },
  )

  // ─── Validação ────────────────────────────────────────────────────────────
  const validateForm = () => {
    errors.value = {}

    if (!form.value.name?.trim()) {
      errors.value.name = 'O nome é obrigatório'
    }

    if (thumbnailFile.value) {
      if (!ALLOWED_THUMBNAIL_MIMES.includes(thumbnailFile.value.type)) {
        errors.value.thumbnail = 'Formato não permitido. Use JPEG, PNG ou SVG.'
      } else if (thumbnailFile.value.size > MAX_THUMBNAIL_MB * 1024 * 1024) {
        errors.value.thumbnail = `A thumbnail deve ter no máximo ${MAX_THUMBNAIL_MB}MB`
      }
    }

    if (videoFile.value) {
      if (!ALLOWED_VIDEO_MIMES.includes(videoFile.value.type)) {
        errors.value.video = 'Formato não permitido. Use MP4.'
      } else if (videoFile.value.size > MAX_VIDEO_MB * 1024 * 1024) {
        errors.value.video = `O vídeo deve ter no máximo ${MAX_VIDEO_MB}MB`
      }
    }

    return Object.keys(errors.value).length === 0
  }

  // ─── Azure Blob SAS uploads ───────────────────────────────────────────────
  const uploadThumbnail = async (lessonId, file) => {
    const extension = file.name.split('.').pop().toLowerCase()
    const sizekb = Math.ceil(file.size / 1024)
    const sasResponse = await azureBlobService.requestSasToken({
      mime: file.type,
      extension,
      size: sizekb,
      origin: 'lessons',
      origin_id: lessonId,
      input_alias: 'thumbnail',
    })
    const { responseUrl } = sasResponse.data
    await azureBlobService.uploadToBlob(responseUrl, file)
  }

  const uploadVideo = async (lessonId, file) => {
    const extension = file.name.split('.').pop().toLowerCase()
    const sizekb = Math.ceil(file.size / 1024)
    const sasResponse = await azureBlobService.requestVideoSasToken({
      mime: file.type,
      extension,
      size: sizekb,
      origin: 'lessons',
      origin_id: lessonId,
      input_alias: 'video',
    })
    // requestVideoSasToken already unwraps 2 levels (response.data.data), unlike
    // requestSasToken above — sasResponse is the flat {responseUrl, ...} object
    // itself, not {data: {...}}. Reading .data here (as the thumbnail branch
    // above correctly does) would destructure `undefined` and throw.
    const { responseUrl } = sasResponse
    await azureBlobService.uploadToBlobInBlocks(responseUrl, file)
  }

  // ─── Save ─────────────────────────────────────────────────────────────────
  /**
   * 1. Persiste o nome via JSON (+ node_id/order na criação).
   * 2. Faz upload de thumbnail via image SAS se um arquivo foi selecionado.
   * 3. Faz upload de vídeo via video SAS se um arquivo foi selecionado.
   *    O webhook escreve thumbnail_path e video_path no banco automaticamente.
   *
   * @param {number|null} lessonId  ID da lesson (null na criação)
   * @returns {Promise<number|null>}  ID salvo, ou null em caso de erro
   */
  const save = async (lessonId) => {
    errorMessage.value = ''
    successMessage.value = ''

    if (!validateForm()) return null

    loading.value = true
    try {
      const data = { name: form.value.name.trim() }
      let savedId = lessonId

      if (isEditing.value && lessonId) {
        await lessonService.update(lessonId, data)
        successMessage.value = 'Aula atualizada com sucesso!'
      } else {
        data.node_id = nodeIdProp.value
        data.order = 0
        const response = await lessonService.create(data)
        savedId = response?.data?.id ?? response?.id
        successMessage.value = 'Aula criada com sucesso!'
      }

      // Upload thumbnail via image SAS (webhook escreve thumbnail_path)
      if (thumbnailFile.value instanceof File && savedId) {
        await uploadThumbnail(savedId, thumbnailFile.value)
      }

      // Upload vídeo via video SAS (webhook escreve video_path)
      if (videoFile.value instanceof File && savedId) {
        await uploadVideo(savedId, videoFile.value)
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
        errorMessage.value = 'Erro ao salvar aula. Tente novamente.'
      }
      return null
    } finally {
      loading.value = false
    }
  }

  // ─── Reset ────────────────────────────────────────────────────────────────
  const reset = () => {
    form.value = { ...initialForm }
    thumbnailFile.value = null
    videoFile.value = null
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
    thumbnailFile,
    videoFile,
    validateForm,
    save,
    reset,
  }
}
