<template>
  <div
    v-if="isOpen"
    class="fixed inset-0 bg-black bg-opacity-50 dark:bg-opacity-70 flex items-center justify-center z-50 p-4"
  >
    <div
      class="bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-500 rounded-lg shadow-xl dark:shadow-2xl dark:shadow-black/40 w-full max-w-2xl overflow-hidden max-h-[90vh] flex flex-col"
    >
      <!-- Header -->
      <div class="modal-header relative text-white flex-shrink-0 p-6">
        <div class="noise-overlay"></div>
        <div class="relative z-10 flex items-center justify-between">
          <h2 class="text-xl font-bold drop-shadow-lg">
            {{ isEditing ? 'Editar Aula' : 'Nova Aula' }}
          </h2>
          <button @click="handleClose" class="text-white/80 hover:text-white transition">
            <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      </div>

      <ModalBody>
        <div class="p-6 space-y-5">

        <!-- Nome -->
        <FormInput
          v-model="form.name"
          :icon="formIcons.pencil"
          label="Nome da Aula"
          placeholder="Ex: Introdução ao Módulo"
          required
          :error="errors.name"
        />

        <!-- Thumbnail -->
        <div>
          <p class="text-xs font-semibold uppercase tracking-wider text-zinc-400 dark:text-zinc-500 mb-3">
            Thumbnail
          </p>

          <!-- Prévia do arquivo selecionado -->
          <div v-if="thumbnailPreview" class="mb-3 relative">
            <img
              :src="thumbnailPreview"
              alt="Prévia da thumbnail"
              class="w-full max-h-48 object-contain rounded-md shadow-sm bg-white dark:bg-zinc-700 p-2"
            />
            <button
              type="button"
              @click="removeThumbnail"
              class="absolute top-2 right-2 bg-white dark:bg-zinc-700 rounded-full p-1 shadow text-red-500 hover:text-red-700 transition"
            >
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          <!-- Thumbnail atual (edição, sem novo arquivo) -->
          <div
            v-else-if="isEditing && lesson?.thumbnail_path"
            class="mb-3 flex items-center gap-3 p-3 bg-white dark:bg-zinc-700 rounded-md shadow-sm"
          >
            <img
              :src="lesson.thumbnail_path"
              alt="Thumbnail atual"
              class="w-16 aspect-video object-cover rounded border border-zinc-300 dark:border-zinc-500"
            />
            <span class="text-xs text-zinc-500 dark:text-zinc-400">Thumbnail atual — selecione um arquivo para substituir</span>
          </div>

          <!-- Drop zone -->
          <div
            class="upload-zone bg-white/60 dark:bg-zinc-800/60 border-2 border-dashed border-zinc-300 dark:border-zinc-500 rounded-md p-5 text-center cursor-pointer transition"
            :class="{ 'border-red-600 dark:border-red-500': errors.thumbnail }"
            @click="$refs.thumbnailInput.click()"
            @dragover.prevent
            @drop.prevent="handleThumbnailDrop"
          >
            <input
              ref="thumbnailInput"
              type="file"
              accept=".jpeg,.jpg,.png,.svg"
              class="hidden"
              @change="handleThumbnailChange"
            />
            <svg class="mx-auto h-8 w-8 mb-2 text-zinc-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
            <p class="text-sm font-medium text-zinc-500 dark:text-zinc-400">Clique ou arraste a thumbnail aqui</p>
            <p class="text-xs text-zinc-400 dark:text-zinc-500 mt-1">JPEG, PNG, SVG — máx. {{ MAX_THUMBNAIL_MB }}MB</p>
          </div>
          <p v-if="errors.thumbnail" class="text-red-600 dark:text-red-400 text-xs mt-1">{{ errors.thumbnail }}</p>
        </div>

        <!-- Vídeo -->
        <div>
          <p class="text-xs font-semibold uppercase tracking-wider text-zinc-400 dark:text-zinc-500 mb-3">
            Vídeo
          </p>

          <!-- Arquivo de vídeo selecionado -->
          <div v-if="videoFile" class="mb-3 flex items-center gap-3 p-3 bg-white dark:bg-zinc-700 rounded-md shadow-sm">
            <svg class="w-8 h-8 text-blue-500 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664zM21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <div class="flex-1 min-w-0">
              <p class="text-sm font-medium text-zinc-800 dark:text-zinc-100 truncate">{{ videoFile.name }}</p>
              <p class="text-xs text-zinc-500">{{ formatFileSize(videoFile.size) }}</p>
            </div>
            <button type="button" @click="removeVideo" class="text-red-500 hover:text-red-700 transition flex-shrink-0">
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          <!-- Vídeo atual (edição, sem novo arquivo) -->
          <div
            v-else-if="isEditing && lesson?.video_path"
            class="mb-3 flex items-center gap-3 p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800"
          >
            <svg class="w-5 h-5 text-blue-500 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664zM21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <span class="text-xs text-blue-700 dark:text-blue-300 truncate flex-1">Vídeo atual — selecione um arquivo para substituir</span>
            <button
              type="button"
              data-testid="open-current-video"
              :disabled="isOpening('video')"
              class="text-xs text-blue-600 dark:text-blue-400 underline hover:no-underline flex-shrink-0 disabled:opacity-60"
              @click="openCurrentVideo"
            >
              Abrir
            </button>
          </div>

          <!-- Drop zone vídeo -->
          <div
            class="upload-zone bg-white/60 dark:bg-zinc-800/60 border-2 border-dashed border-zinc-300 dark:border-zinc-500 rounded-md p-5 text-center cursor-pointer transition"
            :class="{ 'border-red-600 dark:border-red-500': errors.video }"
            @click="$refs.videoInput.click()"
            @dragover.prevent
            @drop.prevent="handleVideoDrop"
          >
            <input
              ref="videoInput"
              type="file"
              accept=".mp4"
              class="hidden"
              @change="handleVideoChange"
            />
            <svg class="mx-auto h-8 w-8 mb-2 text-zinc-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                d="M15 10l4.553-2.069A1 1 0 0121 8.87v6.263a1 1 0 01-1.447.894L15 14M3 8a2 2 0 012-2h8a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2V8z" />
            </svg>
            <p class="text-sm font-medium text-zinc-500 dark:text-zinc-400">Clique ou arraste o vídeo aqui</p>
            <p class="text-xs text-zinc-400 dark:text-zinc-500 mt-1">MP4 — máx. {{ MAX_VIDEO_MB }}MB</p>
          </div>
          <p v-if="errors.video" class="text-red-600 dark:text-red-400 text-xs mt-1">{{ errors.video }}</p>
        </div>

        <!-- Mensagens -->
        <div v-if="errorMessage" class="text-red-700 dark:text-red-300 text-sm p-3 bg-red-50 dark:bg-red-900/20 rounded-lg border border-red-100 dark:border-red-800">
          {{ errorMessage }}
        </div>
        <div v-if="successMessage" class="text-green-700 dark:text-green-300 text-sm p-3 bg-green-50 dark:bg-green-900/20 rounded-lg border border-green-100 dark:border-green-800">
          {{ successMessage }}
        </div>
        </div>
      </ModalBody>

      <!-- Footer -->
      <div class="flex-shrink-0 flex items-center justify-end gap-3 p-6 border-t dark:border-none border-zinc-200 dark:border-zinc-600 bg-zinc-50 dark:bg-zinc-800">
        <button
          @click="handleClose"
          :disabled="loading"
          class="px-4 py-2 bg-zinc-200 dark:bg-zinc-600 hover:bg-zinc-300 dark:hover:bg-zinc-500 text-zinc-800 dark:text-zinc-100 rounded-lg transition disabled:opacity-50 shadow-sm"
        >
          Cancelar
        </button>
        <button
          @click="handleSave"
          :disabled="loading"
          class="submit-button px-4 py-2 text-white rounded-lg transition disabled:opacity-50 shadow-sm"
        >
          {{ loading ? 'Salvando...' : isEditing ? 'Salvar' : 'Criar Aula' }}
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { formIcons } from '@/config/formIcons'
import { FormInput } from '@/components/forms'
import ModalBody from '@/components/modals/ModalBody.vue'
import { ref, computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useTenantColors } from '@/composables/useTenantColors'
import { useToast } from '@/composables/useToast'
import { useOpenBlob } from '@/composables/useOpenBlob'
import { useLessonForm, ALLOWED_THUMBNAIL_MIMES, ALLOWED_VIDEO_MIMES, MAX_THUMBNAIL_MB, MAX_VIDEO_MB } from '@/composables/useLessonForm'

const { primaryColor } = useTenantColors()
const { t } = useI18n()
const { isOpening, open: openBlob } = useOpenBlob({ toast: useToast(), t })

const openCurrentVideo = () =>
  openBlob({
    key: 'video',
    stored: props.lesson?.video_path,
    origin: 'lessons',
    originId: props.lesson?.id,
    inputAlias: 'video',
  })

const props = defineProps({
  isOpen: {
    type: Boolean,
    default: false,
  },
  lesson: {
    type: Object,
    default: null,
  },
  nodeId: {
    type: [Number, String],
    default: null,
  },
})

const emit = defineEmits(['close', 'saved'])

const {
  form,
  errors,
  loading,
  errorMessage,
  successMessage,
  isEditing,
  thumbnailFile,
  videoFile,
  save,
  reset,
} = useLessonForm(
  computed(() => props.lesson),
  computed(() => props.nodeId),
)

// ─── Thumbnail ────────────────────────────────────────────────────────────────
const thumbnailPreview = ref(null)

const processThumbFile = (file) => {
  if (!ALLOWED_THUMBNAIL_MIMES.includes(file.type)) {
    errors.value.thumbnail = 'Formato não permitido. Use JPEG, PNG ou SVG.'
    return
  }
  if (file.size > MAX_THUMBNAIL_MB * 1024 * 1024) {
    errors.value.thumbnail = `A thumbnail deve ter no máximo ${MAX_THUMBNAIL_MB}MB`
    return
  }
  thumbnailFile.value = file
  errors.value.thumbnail = ''
  const reader = new FileReader()
  reader.onload = (e) => { thumbnailPreview.value = e.target.result }
  reader.readAsDataURL(file)
}

const handleThumbnailChange = (e) => { const f = e.target.files[0]; if (f) processThumbFile(f) }
const handleThumbnailDrop = (e) => { const f = e.dataTransfer.files[0]; if (f) processThumbFile(f) }
const removeThumbnail = () => { thumbnailFile.value = null; thumbnailPreview.value = null; errors.value.thumbnail = '' }

// ─── Vídeo ────────────────────────────────────────────────────────────────────
const processVideoFile = (file) => {
  if (!ALLOWED_VIDEO_MIMES.includes(file.type)) {
    errors.value.video = 'Formato não permitido. Use MP4.'
    return
  }
  if (file.size > MAX_VIDEO_MB * 1024 * 1024) {
    errors.value.video = `O vídeo deve ter no máximo ${MAX_VIDEO_MB}MB`
    return
  }
  videoFile.value = file
  errors.value.video = ''
}

const handleVideoChange = (e) => { const f = e.target.files[0]; if (f) processVideoFile(f) }
const handleVideoDrop = (e) => { const f = e.dataTransfer.files[0]; if (f) processVideoFile(f) }
const removeVideo = () => { videoFile.value = null; errors.value.video = '' }

// ─── Helpers ─────────────────────────────────────────────────────────────────
const formatFileSize = (bytes) => {
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

// ─── Save / Close ─────────────────────────────────────────────────────────────
const handleSave = async () => {
  const savedId = await save(props.lesson?.id ?? null)
  if (savedId !== null) {
    setTimeout(() => {
      emit('saved', savedId)
      handleClose()
    }, 800)
  }
}

const handleClose = () => {
  if (loading.value) return
  thumbnailPreview.value = null
  reset()
  emit('close')
}
</script>

<style scoped>
.modal-header {
  position: relative;
  background-color: v-bind('primaryColor');
}

.noise-overlay {
  position: absolute;
  inset: 0;
  background-image: url("data:image/svg+xml,%3Csvg width='100' height='100' xmlns='http://www.w3.org/2000/svg'%3E%3Cdefs%3E%3Cpattern id='grain' x='0' y='0' width='100' height='100' patternUnits='userSpaceOnUse'%3E%3Ccircle cx='25' cy='25' r='1.5' fill='rgba(255,255,255,0.04)'/%3E%3Ccircle cx='75' cy='25' r='1' fill='rgba(0,0,0,0.03)'/%3E%3Ccircle cx='50' cy='50' r='1.2' fill='rgba(255,255,255,0.03)'/%3E%3Ccircle cx='25' cy='75' r='1' fill='rgba(0,0,0,0.02)'/%3E%3Ccircle cx='75' cy='75' r='1.5' fill='rgba(255,255,255,0.04)'/%3E%3C/pattern%3E%3C/defs%3E%3Crect width='100' height='100' fill='url(%23grain)'/%3E%3C/svg%3E");
  pointer-events: none;
}

.upload-zone:hover { border-color: v-bind('primaryColor'); }

.submit-button { background-color: v-bind('primaryColor'); }
.submit-button:hover:not(:disabled) { filter: brightness(0.9); }
.dark .submit-button { filter: brightness(0.9); }
.dark .submit-button:hover:not(:disabled) { filter: brightness(0.8); }
</style>
