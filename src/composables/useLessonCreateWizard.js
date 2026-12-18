import { ref, computed } from 'vue'
import lessonService from '@/services/lesson.service'
import { useAuthStore } from '@/stores/auth.store'
import { useUploadQueue } from '@/composables/useUploadQueue'

/**
 * Limites definidos pelo backend (UploadVideoRequest / UploadAttachmentRequest).
 */
const VIDEO_MAX_SIZE_KB = 1572864  // 1.5 GB
const ATTACHMENT_ALLOWED_MIME = { pdf: 'application/pdf', zip: 'application/zip' }
const ATTACHMENT_MAX_SIZE_KB = 2048  // 2 MB

/**
 * useLessonCreateWizard — wizard de criação de aula em 3 etapas.
 *
 * Etapa 1: Tipo de conteúdo ('video' | 'file')
 * Etapa 2: Upload do arquivo (MP4 para vídeo, PDF/ZIP para arquivo)
 * Etapa 3: Preview + nome da aula + criar
 *
 * Envio dos arquivos: ao criar a aula (name + node_id), o arquivo é entregue à
 * fila global de uploads (useUploadQueue), que pede o SAS, envia direto ao
 * Azure e acompanha o registro feito pelo webhook BlobCreated (video_path /
 * lesson_attachments). O wizard não espera o envio terminar.
 *
 * @param {import('vue').Ref<number|string>} nodeIdRef - id do módulo pai
 */
export function useLessonCreateWizard(nodeIdRef) {
  const authStore = useAuthStore()
  const uploadQueue = useUploadQueue()

  // ── Wizard state ──────────────────────────────────────────────────────────
  const step = ref(1)           // 1 | 2 | 3
  const lessonType = ref(null)  // 'video' | 'file'
  const selectedFiles = ref([]) // MP4 (vídeo) ou PDF/ZIP (arquivo)
  const lessonName = ref('')
  const stepErrors = ref([])
  const isCreating = ref(false)

  // ── Dados derivados ───────────────────────────────────────────────────────
  const professorName = computed(() => authStore.user?.name ?? 'Professor')
  const professorInitial = computed(() => professorName.value.charAt(0).toUpperCase())

  const selectedFile = computed(() => selectedFiles.value[0] ?? null)
  const isPdf = computed(() => !!selectedFile.value?.name?.toLowerCase().endsWith('.pdf'))

  // ── Navegação ─────────────────────────────────────────────────────────────

  // Só marca o tipo selecionado — o avanço pra etapa 2 é feito pelo botão
  // "Continuar" no rodapé, não pelo clique no card (evita seleção acidental).
  const selectType = (type) => {
    lessonType.value = type
  }

  const goToUpload = () => {
    if (!lessonType.value) return
    stepErrors.value = []
    step.value = 2
  }

  const goBack = () => {
    stepErrors.value = []
    if (step.value === 3) {
      step.value = 2
    } else if (step.value === 2) {
      selectedFiles.value = []
      lessonType.value = null
      step.value = 1
    }
  }

  // ── Validação ─────────────────────────────────────────────────────────────

  const _validateVideo = (file) => {
    const ext = file.name.split('.').pop().toLowerCase()
    if (ext !== 'mp4') return `"${file.name}": apenas arquivos .mp4 são aceitos`
    const sizeKb = Math.ceil(file.size / 1024)
    if (sizeKb > VIDEO_MAX_SIZE_KB) return `"${file.name}": excede o limite de 1,5 GB`
    return null
  }

  const _validateAttachments = (files) => {
    const errors = []
    for (const file of files) {
      const ext = file.name.split('.').pop().toLowerCase()
      if (!ATTACHMENT_ALLOWED_MIME[ext]) {
        errors.push(`"${file.name}": tipo não permitido (apenas .pdf e .zip)`)
        continue
      }
      const sizeKb = Math.ceil(file.size / 1024)
      if (sizeKb > ATTACHMENT_MAX_SIZE_KB) {
        errors.push(`"${file.name}": excede o limite de 2 MB`)
      }
    }
    return errors
  }

  /**
   * Valida a etapa 2 e avança para a etapa 3 (preview + nome).
   */
  const goToPreview = () => {
    stepErrors.value = []

    if (!selectedFiles.value.length) {
      stepErrors.value = ['Selecione pelo menos um arquivo']
      return
    }

    if (lessonType.value === 'video') {
      const err = _validateVideo(selectedFiles.value[0])
      if (err) { stepErrors.value = [err]; return }
    } else {
      const errors = _validateAttachments(selectedFiles.value)
      if (errors.length) { stepErrors.value = errors; return }
    }

    lessonName.value = ''
    step.value = 3
  }

  // ── Criação ───────────────────────────────────────────────────────────────

  /**
   * Cria a lesson e entrega o arquivo à fila global de uploads (useUploadQueue).
   * O envio continua em segundo plano — o modal pode fechar assim que a lesson
   * é criada. Vídeo: o webhook BlobCreated seta video_path. Arquivo: o webhook
   * cria o registro em lesson_attachments.
   *
   * @returns {Promise<Object>} a lesson criada.
   */
  const createLesson = async () => {
    isCreating.value = true
    try {
      const response = await lessonService.create({
        name: lessonName.value.trim(),
        node_id: nodeIdRef.value,
        order: 0,
      })
      const newLesson = response.data || response

      uploadQueue.enqueueLessonUpload({
        lesson: newLesson,
        type: lessonType.value,
        files: selectedFiles.value,
      })

      return newLesson
    } finally {
      isCreating.value = false
    }
  }

  // ── Reset ─────────────────────────────────────────────────────────────────

  const reset = () => {
    step.value = 1
    lessonType.value = null
    selectedFiles.value = []
    lessonName.value = ''
    stepErrors.value = []
    isCreating.value = false
  }

  return {
    // state
    step,
    lessonType,
    selectedFiles,
    lessonName,
    stepErrors,
    isCreating,
    // computed
    professorName,
    professorInitial,
    selectedFile,
    isPdf,
    // actions
    selectType,
    goToUpload,
    goBack,
    goToPreview,
    createLesson,
    reset,
  }
}
