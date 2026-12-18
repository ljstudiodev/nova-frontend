import { ref, computed, onScopeDispose } from 'vue'
import { useLessonMediaEditor } from '@/composables/useLessonMediaEditor'
import { useBlobReadUrl } from '@/composables/useBlobReadUrl'
import { createFrameExtractor, fetchImageFile, FRAME_COUNT } from '@/lib/videoFrames'

export const THUMBNAIL_SOURCES = ['course', 'frames', 'upload']

/**
 * useLessonThumbnailPicker — escolha da thumbnail de uma aula já criada.
 *
 * Três origens para a mesma imagem final:
 *  - `course`: a capa do curso (copiada como arquivo);
 *  - `frames`: um frame do vídeo da aula (amostra gerada no navegador);
 *  - `upload`: uma imagem enviada pelo usuário.
 *
 * Qualquer origem acaba em `editor.selectThumbnail(file)`, que valida formato/tamanho e mede a
 * proporção; o envio em si é o de sempre (`save()` entrega à fila global de uploads).
 *
 * @param {import('vue').Ref<{ id: number, video_path?: string }|null>} lessonRef
 * @param {import('vue').Ref<string>} courseCoverUrlRef  URL (ou data URL) da capa do curso, ou ''.
 */
export function useLessonThumbnailPicker(lessonRef, courseCoverUrlRef) {
  const editor = useLessonMediaEditor(lessonRef)
  const blobReader = useBlobReadUrl()

  const hasCourseCover = computed(() => !!courseCoverUrlRef.value)
  const hasVideo = computed(() => !!lessonRef.value?.video_path)

  /** Começa pela origem que tem o que mostrar. */
  const initialSource = () => {
    if (hasCourseCover.value) return 'course'
    if (hasVideo.value) return 'frames'
    return 'upload'
  }

  const source = ref(initialSource())
  /** Qual miniatura está escolhida: 'course', 'upload' ou `frame-<índice>`. */
  const selectedKey = ref(null)

  // ── Capa do curso ───────────────────────────────────────────────────────
  const courseLoading = ref(false)
  const courseError = ref('')

  const pickCourseCover = async () => {
    if (!hasCourseCover.value || courseLoading.value) return
    courseError.value = ''
    courseLoading.value = true
    try {
      const file = await fetchImageFile(courseCoverUrlRef.value, 'capa-do-curso')
      editor.selectThumbnail(file)
      if (editor.errors.value.thumbnail) courseError.value = editor.errors.value.thumbnail
      else selectedKey.value = 'course'
    } catch {
      courseError.value =
        'Não foi possível usar a capa do curso (o navegador bloqueou a leitura). Envie a imagem manualmente.'
    } finally {
      courseLoading.value = false
    }
  }

  // ── Frames do vídeo ─────────────────────────────────────────────────────
  const frames = ref([])
  const framesLoading = ref(false)
  const framesError = ref('')
  let extractor = null

  const loadFrames = async () => {
    if (!hasVideo.value || framesLoading.value || frames.value.length) return
    framesError.value = ''
    framesLoading.value = true
    try {
      const url = await blobReader.resolve({
        stored: lessonRef.value.video_path,
        origin: 'lessons',
        originId: lessonRef.value.id,
        inputAlias: 'video',
      })
      if (!url) throw new Error('no-url')
      extractor = await createFrameExtractor(url)
      frames.value = await extractor.frames(FRAME_COUNT)
    } catch {
      framesError.value =
        'Não foi possível ler os frames deste vídeo. Escolha a capa do curso ou envie uma imagem.'
    } finally {
      framesLoading.value = false
    }
  }

  const pickFrame = async (index) => {
    const frame = frames.value[index]
    if (!frame || !extractor) return
    framesError.value = ''
    try {
      const file = await extractor.captureFile(frame.time)
      editor.selectThumbnail(file)
      if (editor.errors.value.thumbnail) framesError.value = editor.errors.value.thumbnail
      else selectedKey.value = `frame-${index}`
    } catch {
      framesError.value = 'Não foi possível capturar este frame. Escolha outro ou envie uma imagem.'
    }
  }

  // ── Upload ──────────────────────────────────────────────────────────────
  const pickUpload = (file) => {
    editor.selectThumbnail(file)
    if (!editor.errors.value.thumbnail) selectedKey.value = 'upload'
  }

  // ── Navegação entre as origens ──────────────────────────────────────────
  const setSource = (next) => {
    if (!THUMBNAIL_SOURCES.includes(next)) return
    source.value = next
    if (next === 'frames') loadFrames()
  }

  /** Remove a escolha atual (volta à thumbnail que a aula já tem). */
  const clearSelection = () => {
    editor.removeThumbnail()
    selectedKey.value = null
  }

  const dispose = () => {
    extractor?.dispose()
    extractor = null
  }
  onScopeDispose(dispose)

  // Já abre com os frames sendo gerados quando é a origem inicial.
  if (source.value === 'frames') loadFrames()

  return {
    source,
    selectedKey,
    hasCourseCover,
    hasVideo,
    // capa
    courseLoading,
    courseError,
    pickCourseCover,
    // frames
    frames,
    framesLoading,
    framesError,
    pickFrame,
    // upload
    pickUpload,
    // geral
    setSource,
    clearSelection,
    thumbnailFile: editor.thumbnailFile,
    thumbnailPreviewUrl: editor.thumbnailPreviewUrl,
    thumbnailWarning: editor.thumbnailWarning,
    errors: editor.errors,
    canSave: computed(() => !!editor.thumbnailFile.value),
    save: editor.save,
    dispose,
  }
}
