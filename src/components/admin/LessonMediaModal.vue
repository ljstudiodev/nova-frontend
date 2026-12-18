<template>
  <Teleport to="body">
    <div
      class="fixed inset-0 bg-black bg-opacity-50 dark:bg-opacity-70 flex items-center justify-center z-50 p-4"
      data-testid="lesson-media-modal"
    >
      <div
        class="bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-500 rounded-lg shadow-xl w-full max-w-lg overflow-hidden max-h-[90vh] flex flex-col"
      >
        <div class="modal-header flex-shrink-0 text-white p-6 flex items-center justify-between">
          <div class="min-w-0">
            <h2 class="text-xl font-bold drop-shadow-lg">Thumbnail e vídeo</h2>
            <p class="text-sm text-white/80 truncate">{{ lesson.name }}</p>
          </div>
          <button type="button" class="text-white/80 hover:text-white transition" @click="handleClose">
            <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <ModalBody>
          <div class="p-6 space-y-5">
          <!-- Thumbnail -->
          <div>
            <p class="text-xs font-semibold uppercase tracking-wider text-zinc-400 dark:text-zinc-500 mb-3">Thumbnail</p>

            <div v-if="thumbnailPreviewUrl || (lesson.thumbnail_path && !isRemoved('thumbnail'))" class="mb-3 flex items-center gap-3">
              <div class="w-32 h-[72px] rounded-md overflow-hidden bg-zinc-100 dark:bg-zinc-700 flex-shrink-0">
                <img
                  v-if="thumbnailPreviewUrl"
                  :src="thumbnailPreviewUrl"
                  alt="Prévia da thumbnail"
                  class="w-full h-full object-cover"
                  data-testid="thumbnail-preview"
                />
                <BlobImg
                  v-else
                  :stored="lesson.thumbnail_path"
                  :origin-id="lesson.id"
                  origin="lessons"
                  input-alias="thumbnail"
                  alt="Thumbnail atual"
                  class="w-full h-full object-cover"
                />
              </div>
              <div class="flex-1 min-w-0 text-xs text-zinc-500 dark:text-zinc-400">
                <template v-if="thumbnailFile">
                  <p class="truncate text-sm font-medium text-zinc-800 dark:text-zinc-100">{{ thumbnailFile.name }}</p>
                  <button
                    type="button"
                    class="text-red-600 dark:text-red-400 hover:underline mt-1"
                    data-testid="remove-thumbnail"
                    @click="removeThumbnail"
                  >
                    Remover
                  </button>
                </template>
                <template v-else>
                  <p>Thumbnail atual — escolha um arquivo para substituir.</p>
                  <button
                    type="button"
                    class="text-red-600 dark:text-red-400 hover:underline mt-1"
                    data-testid="remove-saved-thumbnail"
                    @click="removeSavedThumbnail"
                  >
                    Remover thumbnail atual
                  </button>
                </template>
              </div>
            </div>
            <div
              v-else-if="lesson.thumbnail_path && isRemoved('thumbnail')"
              class="mb-3 flex items-center gap-3 p-3 text-xs text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-900/20 rounded-md"
              data-testid="thumbnail-removal-notice"
            >
              <span class="flex-1">A thumbnail será removida ao salvar.</span>
              <button type="button" class="hover:underline" data-testid="undo-remove-thumbnail" @click="undoSavedRemoval('thumbnail')">Desfazer</button>
            </div>

            <label
              class="upload-zone block bg-white/60 dark:bg-zinc-800/60 border-2 border-dashed border-zinc-300 dark:border-zinc-500 rounded-md p-4 text-center cursor-pointer transition"
              :class="{ 'border-red-600 dark:border-red-500': errors.thumbnail }"
              @dragover.prevent
              @drop.prevent="selectThumbnail($event.dataTransfer.files[0])"
            >
              <input
                type="file"
                accept=".jpeg,.jpg,.png,.svg"
                class="hidden"
                data-testid="thumbnail-input"
                @change="selectThumbnail($event.target.files[0])"
              />
              <p class="text-sm font-medium text-zinc-500 dark:text-zinc-400">Clique ou arraste a thumbnail aqui</p>
              <p class="text-xs text-zinc-400 dark:text-zinc-500 mt-1">Use 1280×720 (16:9). JPEG, PNG ou SVG — máx. {{ THUMBNAIL_MAX_MB }} MB</p>
            </label>
            <p v-if="errors.thumbnail" class="text-red-600 dark:text-red-400 text-xs mt-1" data-testid="thumbnail-error">
              {{ errors.thumbnail }}
            </p>
            <p
              v-else-if="thumbnailWarning"
              class="text-amber-700 dark:text-amber-400 text-xs mt-1"
              data-testid="thumbnail-warning"
            >
              {{ thumbnailWarning === 'ratio'
                ? 'A imagem não está em 16:9 e será cortada nas bordas. Use 1280×720.'
                : 'A imagem é pequena e pode ficar sem nitidez. Use pelo menos 1280×720.' }}
            </p>
          </div>

          <!-- Vídeo -->
          <div>
            <p class="text-xs font-semibold uppercase tracking-wider text-zinc-400 dark:text-zinc-500 mb-3">Vídeo</p>

            <div
              v-if="videoFile"
              class="mb-3 flex items-center gap-3 p-3 bg-white dark:bg-zinc-700 rounded-md shadow-sm"
            >
              <div class="flex-1 min-w-0">
                <p class="text-sm font-medium text-zinc-800 dark:text-zinc-100 truncate">{{ videoFile.name }}</p>
                <p class="text-xs text-zinc-500">{{ formatBytes(videoFile.size) }}</p>
              </div>
              <button
                type="button"
                class="text-xs text-red-600 dark:text-red-400 hover:underline flex-shrink-0"
                data-testid="remove-video"
                @click="removeVideo"
              >
                Remover
              </button>
            </div>
            <div
              v-else-if="lesson.video_path && !isRemoved('video')"
              class="mb-3 flex items-center gap-3 text-xs text-zinc-500 dark:text-zinc-400"
            >
              <span class="flex-1">Esta aula já tem vídeo — escolha um arquivo para substituí-lo.</span>
              <button
                type="button"
                class="text-red-600 dark:text-red-400 hover:underline flex-shrink-0"
                data-testid="remove-saved-video"
                @click="removeSavedVideo"
              >
                Remover vídeo atual
              </button>
            </div>
            <div
              v-else-if="lesson.video_path && isRemoved('video')"
              class="mb-3 flex items-center gap-3 p-3 text-xs text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-900/20 rounded-md"
              data-testid="video-removal-notice"
            >
              <span class="flex-1">O vídeo será removido ao salvar.</span>
              <button type="button" class="hover:underline" data-testid="undo-remove-video" @click="undoSavedRemoval('video')">Desfazer</button>
            </div>

            <label
              class="upload-zone block bg-white/60 dark:bg-zinc-800/60 border-2 border-dashed border-zinc-300 dark:border-zinc-500 rounded-md p-4 text-center cursor-pointer transition"
              :class="{ 'border-red-600 dark:border-red-500': errors.video }"
              @dragover.prevent
              @drop.prevent="selectVideo($event.dataTransfer.files[0])"
            >
              <input
                type="file"
                accept=".mp4"
                class="hidden"
                data-testid="video-input"
                @change="selectVideo($event.target.files[0])"
              />
              <p class="text-sm font-medium text-zinc-500 dark:text-zinc-400">Clique ou arraste o vídeo aqui</p>
              <p class="text-xs text-zinc-400 dark:text-zinc-500 mt-1">MP4 — máx. {{ VIDEO_MAX_MB }} MB</p>
            </label>
            <p v-if="errors.video" class="text-red-600 dark:text-red-400 text-xs mt-1" data-testid="video-error">
              {{ errors.video }}
            </p>
          </div>

          <p v-if="errorMessage" class="text-red-600 dark:text-red-400 text-sm" data-testid="media-error">{{ errorMessage }}</p>

          <p class="text-xs text-zinc-500 dark:text-zinc-400">
            O envio continua em segundo plano — você pode fechar esta janela e seguir navegando.
          </p>
          </div>
        </ModalBody>

        <div class="flex-shrink-0 flex items-center justify-end gap-3 p-6 border-t border-zinc-200 dark:border-zinc-600 bg-zinc-50 dark:bg-zinc-800">
          <button
            type="button"
            class="px-4 py-2 bg-zinc-200 dark:bg-zinc-600 hover:bg-zinc-300 dark:hover:bg-zinc-500 text-zinc-800 dark:text-zinc-100 rounded-lg transition shadow-sm"
            @click="handleClose"
          >
            Cancelar
          </button>
          <button
            type="button"
            :disabled="!canSave || isApplying"
            class="submit-button px-4 py-2 text-white rounded-lg transition disabled:opacity-50 shadow-sm"
            data-testid="save-media"
            @click="handleSave"
          >
            Enviar
          </button>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script setup>
import ModalBody from '@/components/modals/ModalBody.vue'
import { toRef } from 'vue'
import { useTenantColors } from '@/composables/useTenantColors'
import {
  useLessonMediaEditor,
  THUMBNAIL_MAX_MB,
  VIDEO_MAX_MB,
} from '@/composables/useLessonMediaEditor'
import { formatBytes } from '@/lib/uploadMetrics'
import BlobImg from '@/components/common/BlobImg.vue'

const props = defineProps({
  /** Aula já existente (id, name, video_path, thumbnail_path). */
  lesson: { type: Object, required: true },
})

const emit = defineEmits(['close', 'updated'])

const { primaryColor } = useTenantColors()

const {
  thumbnailFile,
  videoFile,
  errors,
  thumbnailPreviewUrl,
  thumbnailWarning,
  canSave,
  errorMessage,
  isApplying,
  isRemoved,
  removeSavedThumbnail,
  removeSavedVideo,
  undoSavedRemoval,
  applyRemovals,
  selectThumbnail,
  selectVideo,
  removeThumbnail,
  removeVideo,
  save,
} = useLessonMediaEditor(toRef(props, 'lesson'))

const handleClose = () => emit('close')

// remoções (PATCH) primeiro; depois os arquivos novos vão para a fila de upload.
const handleSave = async () => {
  try {
    const updated = await applyRemovals()
    if (updated) emit('updated', updated)
  } catch {
    return // a mensagem de erro já está no modal; nada é enfileirado
  }
  save()
  emit('close')
}
</script>

<style scoped>
.modal-header {
  position: relative;
  background-color: v-bind('primaryColor');
}

.submit-button {
  background-color: v-bind('primaryColor');
}
.submit-button:hover:not(:disabled) {
  filter: brightness(0.92);
}
.upload-zone:hover {
  border-color: v-bind('primaryColor');
}
</style>
