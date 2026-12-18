<template>
  <div
    class="rounded-lg bg-zinc-50 dark:bg-zinc-800/60 px-3 py-2.5 transition-colors hover:bg-zinc-100 dark:hover:bg-zinc-800"
  >
    <div class="flex items-center gap-3">
      <div
        class="lesson-drag-handle flex-shrink-0 cursor-grab active:cursor-grabbing text-zinc-400 dark:text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-300 transition-colors"
        title="Arraste para reordenar"
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
        >
          <circle cx="9" cy="5" r="1" />
          <circle cx="9" cy="12" r="1" />
          <circle cx="9" cy="19" r="1" />
          <circle cx="15" cy="5" r="1" />
          <circle cx="15" cy="12" r="1" />
          <circle cx="15" cy="19" r="1" />
        </svg>
      </div>

      <div class="lesson-order-badge">{{ lesson.order ?? index + 1 }}</div>

      <!-- Miniatura à esquerda do título: abre o modal para escolher outra (capa do curso, frame do vídeo ou upload). -->
      <button
        type="button"
        class="lesson-thumb-btn"
        title="Alterar thumbnail"
        aria-label="Alterar thumbnail"
        data-testid="lesson-thumbnail-btn"
        :disabled="isEditing"
        @click="showThumbnailModal = true"
      >
        <div
          v-if="lesson.thumbnail_path && !thumbnailError"
          class="lesson-thumb"
          data-testid="lesson-thumbnail"
        >
          <BlobImg
            :stored="lesson.thumbnail_path"
            :origin-id="lesson.id"
            origin="lessons"
            input-alias="thumbnail"
            :alt="lesson.name"
            class="w-full h-full object-cover"
            @error="thumbnailError = true"
          />
        </div>
        <div
          v-else
          class="lesson-thumb lesson-thumb--empty"
          data-testid="lesson-thumbnail-placeholder"
        >
          <!-- Sem imagem: no hover o ícone do tipo dá lugar à câmera (troca, em vez de sobrepor). -->
          <PlayCircle v-if="lesson.video_path" class="lesson-thumb-type w-5 h-5" />
          <FileText v-else-if="lesson.attachments?.length" class="lesson-thumb-type w-5 h-5" />
          <Video v-else class="lesson-thumb-type w-5 h-5" />
          <Camera class="lesson-thumb-camera w-5 h-5" data-testid="lesson-thumbnail-camera" />
        </div>
        <!-- Com imagem: o escurecimento com a câmera aparece por cima no hover. -->
        <span v-if="lesson.thumbnail_path && !thumbnailError" class="lesson-thumb-overlay">
          <Camera class="w-4 h-4" />
        </span>
      </button>

      <div v-if="!isEditing" class="flex-1 min-w-0">
        <div class="flex items-center gap-2">
          <h4 class="min-w-0 truncate font-medium">
            <button
              type="button"
              class="lesson-name-link max-w-full truncate text-left"
              data-testid="lesson-open"
              @click="emit('open', lesson)"
            >
              {{ lesson.name }}
            </button>
          </h4>
          <span
            v-if="lesson.video_path"
            class="flex-shrink-0 inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-zinc-200/70 dark:bg-zinc-700 text-zinc-600 dark:text-zinc-300"
          >
            <svg class="w-3 h-3 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z"
              />
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
            Vídeo
          </span>
          <span
            v-else-if="lesson.attachments?.length"
            class="flex-shrink-0 inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-zinc-200/70 dark:bg-zinc-700 text-zinc-600 dark:text-zinc-300"
          >
            <svg class="w-3 h-3 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
              />
            </svg>
            Arquivo
          </span>
        </div>
        <p
          v-if="lesson.video_path"
          class="text-xs text-zinc-500 dark:text-zinc-400 truncate mt-0.5"
        >
          {{ lesson.video_path }}
        </p>
        <div v-if="upload" class="mt-1.5" data-testid="lesson-upload-status">
          <div
            v-if="upload.status === 'uploading'"
            class="h-1 rounded-full bg-zinc-200 dark:bg-zinc-700 overflow-hidden"
          >
            <div
              class="h-full bg-emerald-500 transition-all duration-300"
              :style="{ width: `${upload.progress}%` }"
            />
          </div>
          <p
            class="text-xs mt-1"
            :class="
              upload.status === 'error'
                ? 'text-red-600 dark:text-red-400'
                : 'text-zinc-500 dark:text-zinc-400'
            "
          >
            {{ upload.label }}
          </p>
        </div>
      </div>

      <div v-else class="flex-1">
        <input
          ref="nameInput"
          v-model="editForm.name"
          type="text"
          placeholder="Nome da aula"
          class="input-field"
          @keyup.enter="saveEdit"
          @keyup.esc="cancelEdit"
        />
      </div>

      <div class="flex items-center gap-1 flex-shrink-0">
        <!-- Salvar / cancelar só aparecem editando o nome. -->
        <button
          v-if="isEditing"
          @click="saveEdit"
          :disabled="isSaving"
          class="action-button action-button-primary"
          title="Salvar"
        >
          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              d="M5 13l4 4L19 7"
            />
          </svg>
        </button>

        <button
          v-if="isEditing"
          @click="cancelEdit"
          class="action-button action-button-primary"
          title="Cancelar"
        >
          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              d="M6 18L18 6M6 6l12 12"
            />
          </svg>
        </button>

        <!-- Fora da edição: um menu de três pontos com anexos, editar o nome e excluir. -->
        <div v-if="!isEditing" ref="menuRoot" class="relative">
          <button
            type="button"
            class="lesson-menu-btn"
            :class="{ 'lesson-menu-btn--open': menuOpen }"
            title="Ações da aula"
            aria-label="Ações da aula"
            aria-haspopup="menu"
            :aria-expanded="menuOpen"
            data-testid="lesson-menu-btn"
            @click="menuOpen = !menuOpen"
          >
            <EllipsisVertical class="w-4 h-4" />
          </button>

          <div v-if="menuOpen" class="lesson-menu" role="menu" data-testid="lesson-menu">
            <button
              type="button"
              role="menuitem"
              class="lesson-menu__item"
              data-testid="lesson-menu-attachments"
              @click="toggleAttachments"
            >
              <Paperclip class="w-4 h-4" />
              <span class="flex-1 text-left">
                {{ showAttachments ? 'Ocultar anexos' : 'Anexos' }}
              </span>
              <span v-if="lesson.attachments?.length" class="lesson-menu__count">
                {{ lesson.attachments.length }}
              </span>
            </button>
            <button
              type="button"
              role="menuitem"
              class="lesson-menu__item"
              data-testid="lesson-menu-edit"
              @click="editName"
            >
              <Pencil class="w-4 h-4" />
              Editar
            </button>
            <div class="lesson-menu__divider" role="separator"></div>
            <button
              type="button"
              role="menuitem"
              class="lesson-menu__item lesson-menu__item--danger"
              data-testid="lesson-menu-delete"
              @click="removeLesson"
            >
              <Trash2 class="w-4 h-4" />
              Excluir
            </button>
          </div>
        </div>
      </div>
    </div>
    <!-- Seção expansível de anexos -->
    <LessonAttachments
      v-if="showAttachments"
      :lesson-id="lesson.id"
      :initial-attachments="lesson.attachments || []"
    />

    <LessonThumbnailModal
      v-if="showThumbnailModal"
      :lesson="lesson"
      :course-cover-url="courseCoverUrl"
      @close="showThumbnailModal = false"
    />
  </div>
</template>

<script setup>
import { ref, computed, inject, nextTick, watch, onBeforeUnmount } from 'vue'
import {
  Camera,
  EllipsisVertical,
  FileText,
  Paperclip,
  Pencil,
  PlayCircle,
  Trash2,
  Video,
} from 'lucide-vue-next'
import { useTenantColors } from '@/composables/useTenantColors'
import { useLessonEditor } from '@/composables/useLessonEditor'
import { useLessonUploadStatus } from '@/composables/useLessonUploadStatus'
import LessonAttachments from '@/components/admin/LessonAttachments.vue'
import LessonThumbnailModal from '@/components/admin/LessonThumbnailModal.vue'
import BlobImg from '@/components/common/BlobImg.vue'

const { primaryColor } = useTenantColors()

const props = defineProps({
  lesson: {
    type: Object,
    required: true,
  },
  index: {
    type: Number,
    required: true,
  },
})

const emit = defineEmits(['update', 'delete', 'open'])

// DOM ref — permanece no componente pois é puramente UI
const nameInput = ref(null)
const showAttachments = ref(false)
const thumbnailError = ref(false)
const showThumbnailModal = ref(false)
// A capa do curso vem da tela de edição (provide); fora dela fica vazia.
const courseCoverUrl = inject('courseCoverUrl', ref(''))

const {
  isEditing,
  isSaving,
  editForm,
  startEdit: _startEdit,
  cancelEdit,
  saveEdit,
  confirmDelete,
} = useLessonEditor(
  computed(() => props.lesson),
  emit,
)

// Envio em andamento desta aula (fila global de uploads)
const { upload } = useLessonUploadStatus(computed(() => props.lesson))

// ── Menu de três pontos ─────────────────────────────────────────────────────
// Clique fora e Esc fecham; os ouvintes só existem enquanto o menu está aberto.
const menuOpen = ref(false)
const menuRoot = ref(null)

const toggleAttachments = () => {
  menuOpen.value = false
  showAttachments.value = !showAttachments.value
}
const editName = () => {
  menuOpen.value = false
  startEdit()
}
const removeLesson = () => {
  menuOpen.value = false
  confirmDelete()
}
const onDocumentClick = (event) => {
  if (menuRoot.value && !menuRoot.value.contains(event.target)) menuOpen.value = false
}
const onDocumentKeydown = (event) => {
  if (event.key === 'Escape') menuOpen.value = false
}
watch(menuOpen, (open) => {
  if (open) {
    document.addEventListener('click', onDocumentClick)
    document.addEventListener('keydown', onDocumentKeydown)
  } else {
    document.removeEventListener('click', onDocumentClick)
    document.removeEventListener('keydown', onDocumentKeydown)
  }
})
onBeforeUnmount(() => {
  document.removeEventListener('click', onDocumentClick)
  document.removeEventListener('keydown', onDocumentKeydown)
})

// Envolve startEdit para focar o input após o DOM atualizar
const startEdit = () => {
  _startEdit()
  nextTick(() => nameInput.value?.focus())
}
</script>

<style scoped>
/* O nome da aula é um link: abre a aula. Sublinha ao passar o mouse. */
.lesson-name-link {
  color: rgb(24 24 27);
  transition: color 0.15s;
}
.dark .lesson-name-link {
  color: white;
}
.lesson-name-link:hover {
  text-decoration: underline;
  text-underline-offset: 3px;
}
.lesson-name-link:focus-visible {
  outline: 2px solid var(--color-primary, #b91c1c);
  outline-offset: 2px;
  border-radius: 0.25rem;
}
.lesson-thumb-btn {
  position: relative;
  flex-shrink: 0;
  width: 5rem;
  border-radius: 0.375rem;
  overflow: hidden;
  cursor: pointer;
}
.lesson-thumb-btn:disabled {
  cursor: default;
}
.lesson-thumb-overlay {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  color: white;
  background-color: rgb(0 0 0 / 0.5);
  opacity: 0;
  transition: opacity 0.15s;
}
.lesson-thumb-btn:hover:not(:disabled) .lesson-thumb-overlay,
.lesson-thumb-btn:focus-visible .lesson-thumb-overlay {
  opacity: 1;
}

.lesson-thumb {
  width: 100%;
  aspect-ratio: 16 / 9;
  border-radius: 0.375rem;
  overflow: hidden;
  background-color: rgb(228, 228, 231);
}
.lesson-thumb-camera {
  display: none;
}
.lesson-thumb-btn:hover:not(:disabled) .lesson-thumb-type,
.lesson-thumb-btn:focus-visible .lesson-thumb-type {
  display: none;
}
.lesson-thumb-btn:hover:not(:disabled) .lesson-thumb-camera,
.lesson-thumb-btn:focus-visible .lesson-thumb-camera {
  display: block;
  color: v-bind('primaryColor');
}
.lesson-thumb--empty {
  display: flex;
  align-items: center;
  justify-content: center;
  color: rgb(161, 161, 170);
}
.dark .lesson-thumb {
  background-color: rgb(63, 63, 70);
}
.dark .lesson-thumb--empty {
  color: rgb(113, 113, 122);
}

.lesson-order-badge {
  flex-shrink: 0;
  min-width: 1.25rem;
  text-align: center;
  line-height: 1;
  font-size: 0.75rem;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  color: rgb(161, 161, 170);
}

.input-field {
  width: 100%;
  padding: 0.375rem 0.75rem;
  font-size: 0.875rem;
  background-color: white;
  border: 1px solid rgb(212, 212, 216);
  border-radius: 0.375rem;
  color: rgb(24, 24, 27);
  transition: all 0.2s;
}

.input-field::placeholder {
  color: rgb(161, 161, 170);
}

.input-field:focus {
  outline: none;
  border-color: v-bind('primaryColor');
  box-shadow: 0 0 0 2px v-bind('primaryColor + "40"');
}

.dark .input-field {
  background-color: rgb(39, 39, 42);
  border-color: rgb(82, 82, 91);
  color: rgb(244, 244, 245);
}

.dark .input-field:focus {
  border-color: v-bind('primaryColor');
  box-shadow: 0 0 0 2px v-bind('primaryColor + "60"');
}

.lesson-menu-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 2rem;
  height: 2rem;
  border-radius: 0.5rem;
  color: rgb(161, 161, 170);
  transition: all 0.15s;
}
.lesson-menu-btn:hover,
.lesson-menu-btn--open {
  color: rgb(24, 24, 27);
  background-color: rgb(228, 228, 231);
}
.dark .lesson-menu-btn:hover,
.dark .lesson-menu-btn--open {
  color: rgb(244, 244, 245);
  background-color: rgb(63, 63, 70);
}

.lesson-menu {
  position: absolute;
  top: calc(100% + 0.25rem);
  right: 0;
  z-index: 20;
  min-width: 11rem;
  padding: 0.25rem;
  border-radius: 0.625rem;
  background-color: #ffffff;
  box-shadow:
    0 10px 20px -4px rgb(24 24 27 / 0.16),
    0 3px 6px rgb(24 24 27 / 0.08);
}
.dark .lesson-menu {
  background-color: #38383d;
  box-shadow:
    0 10px 20px -4px rgb(0 0 0 / 0.5),
    0 3px 6px rgb(0 0 0 / 0.3);
}
.lesson-menu__item {
  display: flex;
  width: 100%;
  align-items: center;
  gap: 0.625rem;
  padding: 0.5rem 0.75rem;
  border-radius: 0.375rem;
  font-size: 0.875rem;
  color: rgb(63, 63, 70);
  transition: background-color 0.15s;
}
.lesson-menu__item:hover {
  background-color: rgb(244, 244, 245);
}
.dark .lesson-menu__item {
  color: rgb(228, 228, 231);
}
.dark .lesson-menu__item:hover {
  background-color: rgb(63, 63, 70);
}
.lesson-menu__count {
  padding: 0 0.375rem;
  min-width: 1.25rem;
  text-align: center;
  font-size: 0.6875rem;
  font-weight: 600;
  border-radius: 9999px;
  background-color: rgb(228, 228, 231);
  color: rgb(82, 82, 91);
}
.dark .lesson-menu__count {
  background-color: rgb(82, 82, 91);
  color: rgb(228, 228, 231);
}
.lesson-menu__divider {
  height: 1px;
  margin: 0.25rem 0.25rem;
  background-color: rgb(244, 244, 245);
}
.dark .lesson-menu__divider {
  background-color: rgb(82, 82, 91);
}
.lesson-menu__item--danger {
  color: rgb(220, 38, 38);
}
.lesson-menu__item--danger:hover {
  background-color: rgb(254, 242, 242);
}
.dark .lesson-menu__item--danger {
  color: rgb(248, 113, 113);
}
.dark .lesson-menu__item--danger:hover {
  background-color: rgba(127, 29, 29, 0.35);
}

.action-button {
  padding: 0.375rem;
  border-radius: 0.375rem;
  transition: all 0.2s;
}

.action-button:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.action-button-neutral {
  color: rgb(161, 161, 170);
}

.action-button-neutral:hover:not(:disabled) {
  color: rgb(24, 24, 27);
  background-color: rgb(228, 228, 231);
}

.dark .action-button-neutral {
  color: rgb(161, 161, 170);
}

.dark .action-button-neutral:hover:not(:disabled) {
  color: rgb(244, 244, 245);
  background-color: rgb(39, 39, 42);
}

.action-button-primary {
  color: v-bind('primaryColor');
}

.action-button-primary:hover:not(:disabled) {
  background-color: v-bind('primaryColor + "10"');
}

.dark .action-button-primary {
  color: v-bind('primaryColor');
  filter: brightness(1.2);
}

.dark .action-button-primary:hover:not(:disabled) {
  background-color: v-bind('primaryColor + "20"');
}
</style>
