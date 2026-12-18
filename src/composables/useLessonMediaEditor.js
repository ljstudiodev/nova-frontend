import { ref, computed, watch, onScopeDispose } from 'vue'
import { useUploadQueue } from '@/composables/useUploadQueue'
import { useMediaRemoval } from '@/composables/useMediaRemoval'
import lessonService from '@/services/lesson.service'
import { readImageSize, assessThumbnail } from '@/lib/imageDimensions'

/** Limites definidos pelo backend (UploadImageRequest / UploadVideoRequest). */
export const THUMBNAIL_MAX_MB = 2
export const VIDEO_MAX_MB = 1536 // 1.5 GB
export const THUMBNAIL_MIMES = ['image/jpeg', 'image/png', 'image/svg+xml']
export const VIDEO_MIME = 'video/mp4'

/**
 * useLessonMediaEditor — troca a thumbnail e/ou o vídeo de uma aula que já existe.
 *
 * Valida os arquivos e entrega à fila global de uploads (useUploadQueue): o envio
 * continua em segundo plano e o card da aula acompanha o progresso. Nada é enviado
 * antes de `save()`.
 *
 * remover a thumbnail/vídeo que a aula já tem é um PATCH com `remove_thumbnail` /
 * `remove_video` (`applyRemovals()`), feito antes de enfileirar os arquivos novos.
 *
 * @param {import('vue').Ref<{ id: number, name: string, video_path?: string }|null>} lessonRef
 */
export function useLessonMediaEditor(lessonRef) {
  const uploadQueue = useUploadQueue()

  const thumbnailFile = ref(null)
  const videoFile = ref(null)
  const errors = ref({ thumbnail: '', video: '' })
  const thumbnailPreviewUrl = ref('')
  /** aviso (não bloqueia) sobre a thumbnail escolhida: 'ratio', 'small' ou ''. */
  const thumbnailWarning = ref('')

  const media = useMediaRemoval({ thumbnail: 'remove_thumbnail', video: 'remove_video' })
  const errorMessage = ref('')
  const isApplying = ref(false)

  /** Flags de remoção a enviar: arquivo novo no mesmo campo substitui, então não remove. */
  const removalPayload = () =>
    media.payload({ thumbnail: !!thumbnailFile.value, video: !!videoFile.value })

  const hasRemovals = computed(() => Object.keys(removalPayload()).length > 0)

  const canSave = computed(() => !!thumbnailFile.value || !!videoFile.value || hasRemovals.value)

  // Prévia da thumbnail escolhida (URL local, liberada ao trocar de arquivo ou fechar)
  const revokePreview = () => {
    if (thumbnailPreviewUrl.value) URL.revokeObjectURL(thumbnailPreviewUrl.value)
    thumbnailPreviewUrl.value = ''
  }
  watch(thumbnailFile, (file) => {
    revokePreview()
    if (file && typeof URL.createObjectURL === 'function') thumbnailPreviewUrl.value = URL.createObjectURL(file)
  })
  onScopeDispose(revokePreview)

  const selectThumbnail = (file) => {
    if (!file) return
    if (!THUMBNAIL_MIMES.includes(file.type)) {
      errors.value.thumbnail = 'Formato não permitido. Use JPEG, PNG ou SVG.'
      return
    }
    if (file.size > THUMBNAIL_MAX_MB * 1024 * 1024) {
      errors.value.thumbnail = `A thumbnail deve ter no máximo ${THUMBNAIL_MAX_MB} MB.`
      return
    }
    errors.value.thumbnail = ''
    thumbnailFile.value = file
    media.unmarkRemoved('thumbnail')
    checkThumbnailSize(file)
  }

  /** Mede a imagem em segundo plano; SVG não é medido. */
  const checkThumbnailSize = (file) => {
    thumbnailWarning.value = ''
    if (file.type === 'image/svg+xml' || typeof URL.createObjectURL !== 'function') return
    const url = URL.createObjectURL(file)
    readImageSize(url).then((size) => {
      if (typeof URL.revokeObjectURL === 'function') URL.revokeObjectURL(url)
      if (thumbnailFile.value !== file) return // o usuário já trocou ou removeu
      thumbnailWarning.value = assessThumbnail(size)
    })
  }

  const selectVideo = (file) => {
    if (!file) return
    if (file.type !== VIDEO_MIME) {
      errors.value.video = 'Formato não permitido. Use MP4.'
      return
    }
    if (file.size > VIDEO_MAX_MB * 1024 * 1024) {
      errors.value.video = `O vídeo deve ter no máximo ${VIDEO_MAX_MB} MB.`
      return
    }
    errors.value.video = ''
    videoFile.value = file
    media.unmarkRemoved('video')
  }

  const removeThumbnail = () => {
    thumbnailFile.value = null
    thumbnailWarning.value = ''
    errors.value.thumbnail = ''
  }

  const removeVideo = () => {
    videoFile.value = null
    errors.value.video = ''
  }

  /** Marca a thumbnail/vídeo já salvos da aula para remoção (efetivada em `applyRemovals`). */
  const removeSavedThumbnail = () => media.markRemoved('thumbnail')
  const removeSavedVideo = () => media.markRemoved('video')
  const undoSavedRemoval = (field) => media.unmarkRemoved(field)

  /**
   * Envia as remoções marcadas (PATCH `remove_thumbnail` / `remove_video`).
   * @returns {Promise<Object|null>} a aula atualizada, ou null se não havia nada a remover.
   * Em falha, preenche `errorMessage` e relança.
   */
  const applyRemovals = async () => {
    const lesson = lessonRef.value
    const body = removalPayload()
    if (!lesson || Object.keys(body).length === 0) return null

    errorMessage.value = ''
    isApplying.value = true
    try {
      const response = await lessonService.update(lesson.id, body)
      media.reset()
      return response?.data ?? response ?? {}
    } catch (err) {
      errorMessage.value = err?.response?.data?.message || 'Erro ao remover a mídia. Tente novamente.'
      throw err
    } finally {
      isApplying.value = false
    }
  }

  /**
   * Enfileira os arquivos escolhidos. O vídeo vai primeiro (é o mais demorado).
   * @returns {boolean} se algo foi enfileirado
   */
  const save = () => {
    const lesson = lessonRef.value
    if (!lesson || (!thumbnailFile.value && !videoFile.value)) return false

    if (videoFile.value) {
      uploadQueue.enqueueLessonUpload({ lesson, type: 'video', files: [videoFile.value] })
    }
    if (thumbnailFile.value) {
      uploadQueue.enqueueLessonUpload({ lesson, type: 'thumbnail', files: [thumbnailFile.value] })
    }
    return true
  }

  const reset = () => {
    thumbnailFile.value = null
    videoFile.value = null
    thumbnailWarning.value = ''
    errors.value = { thumbnail: '', video: '' }
    errorMessage.value = ''
    media.reset()
  }

  return {
    thumbnailFile,
    videoFile,
    errors,
    thumbnailPreviewUrl,
    thumbnailWarning,
    canSave,
    hasRemovals,
    errorMessage,
    isApplying,
    isRemoved: media.isRemoved,
    removeSavedThumbnail,
    removeSavedVideo,
    undoSavedRemoval,
    applyRemovals,
    selectThumbnail,
    selectVideo,
    removeThumbnail,
    removeVideo,
    save,
    reset,
  }
}
