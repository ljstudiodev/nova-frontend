<template>
  <div
    v-if="isOpen"
    class="fixed inset-0 bg-black bg-opacity-50 dark:bg-opacity-70 flex items-center justify-center z-50 p-4"
  >
    <div
      class="bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-500 rounded-xl shadow-2xl dark:shadow-black/50 w-full max-w-2xl overflow-hidden flex flex-col max-h-[90vh]"
    >
      <!-- Header -->
      <div class="modal-header relative text-white px-7 py-5 flex-shrink-0">
        <div class="noise-overlay"></div>
        <div class="relative z-10 flex items-center justify-between">
          <div class="flex items-center gap-4">
            <div class="w-12 h-12 rounded-full bg-white/20 flex items-center justify-center border-2 border-white/30 flex-shrink-0">
              <svg class="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                  d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2 2v10a2 2 0 002 2z" />
              </svg>
            </div>
            <div>
              <h2 class="text-xl font-bold drop-shadow-sm">
                {{ isEditing ? t('newsletters_manage.modal_edit_title') : t('newsletters_manage.modal_create_title') }}
              </h2>
              <p class="text-white/70 text-sm mt-0.5">
                {{ isEditing ? (form.title || '...') : t('newsletters_manage.modal_create_subtitle') }}
              </p>
            </div>
          </div>
          <button
            @click="handleClose"
            class="text-white/70 hover:text-white transition p-1 rounded-lg hover:bg-white/10"
          >
            <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      </div>

      <!-- Body -->
      <ModalBody>
        <div class="p-7 space-y-5">
        <!-- Title -->
        <FormInput
          v-model="form.title"
          :icon="formIcons.document"
          :label="t('newsletters_manage.field_title')"
          :placeholder="t('newsletters_manage.field_title_placeholder')"
          required
          :error="errors.title"
        />

        <!-- Content -->
        <FormTextarea
          v-model="form.content"
          :icon="formIcons.textLeft"
          :label="t('newsletters_manage.field_content')"
          :placeholder="t('newsletters_manage.field_content_placeholder')"
          :rows="8"
          required
          :error="errors.content"
        />

        <!-- Ativa -->
        <div class="flex items-center justify-between gap-4 bg-white dark:bg-zinc-800 rounded-md shadow-sm px-4 py-3">
          <div class="min-w-0">
            <p class="text-sm font-medium text-zinc-800 dark:text-zinc-100">{{ t('newsletters_manage.field_active') }}</p>
            <p class="text-xs text-zinc-500 dark:text-zinc-400">{{ t('newsletters_manage.field_active_hint') }}</p>
          </div>
          <button
            type="button"
            role="switch"
            data-testid="active-toggle"
            :aria-checked="form.is_active"
            :aria-label="t('newsletters_manage.field_active')"
            class="relative inline-flex h-6 w-11 flex-shrink-0 items-center rounded-full transition-colors focus:outline-none"
            :class="form.is_active ? 'toggle-on' : 'bg-zinc-300 dark:bg-zinc-600'"
            @click="form.is_active = !form.is_active"
          >
            <span
              class="inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform"
              :class="form.is_active ? 'translate-x-6' : 'translate-x-1'"
            ></span>
          </button>
        </div>

        <!-- Mídia -->
        <div>
          <p class="text-xs font-semibold uppercase tracking-wider text-zinc-400 dark:text-zinc-500 mb-3">{{ t('newsletters_manage.field_media') }}</p>

          <!-- Área de drop / seleção -->
          <div
            class="relative bg-white/60 dark:bg-zinc-800/60 border-2 border-dashed rounded-md transition-colors"
            :class="isDragging
              ? 'border-current bg-opacity-5'
              : 'border-zinc-300 dark:border-zinc-600 hover:border-zinc-400 dark:hover:border-zinc-500'"
            @dragover.prevent="isDragging = true"
            @dragleave.prevent="isDragging = false"
            @drop.prevent="onDrop"
          >
            <!-- Arquivo selecionado -->
            <div v-if="selectedFile" class="flex items-center gap-3 px-4 py-3">
              <div class="w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0 bg-zinc-100 dark:bg-zinc-700">
                <svg class="w-5 h-5 text-zinc-500 dark:text-zinc-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                    d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13" />
                </svg>
              </div>
              <div class="flex-1 min-w-0">
                <p class="text-sm font-medium text-zinc-800 dark:text-zinc-100 truncate">{{ selectedFile.name }}</p>
                <p class="text-xs text-zinc-400 dark:text-zinc-500">{{ formatFileSize(selectedFile.size) }}</p>
              </div>
              <button
                type="button"
                @click="clearFile"
                class="p-1.5 text-zinc-400 hover:text-red-500 dark:hover:text-red-400 transition rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20"
              >
                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <!-- Placeholder / drop zone -->
            <div v-else class="flex flex-col items-center gap-2 py-6 px-4 text-center">
              <svg class="w-8 h-8 text-zinc-300 dark:text-zinc-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"
                  d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
              <p class="text-sm text-zinc-500 dark:text-zinc-400">
                {{ t('newsletters_manage.field_media_drop') }}
              </p>
              <label class="cursor-pointer select-button px-3 py-1.5 rounded-lg text-white text-xs font-medium transition">
                {{ t('newsletters_manage.field_media_browse') }}
                <input
                  ref="fileInputRef"
                  type="file"
                  class="sr-only"
                  accept=".jpeg,.jpg,.png,.svg"
                  @change="onFileChange"
                />
              </label>
              <p class="text-xs text-zinc-400 dark:text-zinc-500">
                {{ t('newsletters_manage.field_media_hint') }}
              </p>
            </div>
          </div>

          <!-- Mídia existente no servidor (só em edição, quando nenhum arquivo novo está selecionado) -->
          <div
            v-if="isEditing && currentMediaPath && !selectedFile && !removeMedia"
            class="mt-2 flex items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400 bg-white dark:bg-zinc-700 rounded-md px-3 py-2 shadow-sm"
          >
            <svg class="w-3.5 h-3.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13" />
            </svg>
            <span class="truncate flex-1">{{ t('newsletters_manage.field_media_current') }}: {{ currentMediaPath }}</span>
            <button
              type="button"
              data-testid="remove-media"
              class="flex-shrink-0 text-red-600 dark:text-red-400 hover:underline"
              @click="removeCurrentMedia"
            >
              {{ t('newsletters_manage.media_remove') }}
            </button>
          </div>

          <!-- Remoção marcada: o update leva remove_media -->
          <div
            v-else-if="isEditing && currentMediaPath && removeMedia && !selectedFile"
            data-testid="media-removal-notice"
            class="mt-2 flex items-center gap-2 text-xs text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-900/20 rounded-md px-3 py-2"
          >
            <span class="flex-1">{{ t('newsletters_manage.media_will_be_removed') }}</span>
            <button type="button" data-testid="undo-remove-media" class="hover:underline" @click="removeMedia = false">
              {{ t('newsletters_manage.media_undo') }}
            </button>
          </div>
        </div>

        <!-- Feedback -->
        <div v-if="errorMessage"
          class="flex items-start gap-3 text-red-700 dark:text-red-300 text-sm p-4 bg-red-50 dark:bg-red-900/20 rounded-lg border border-red-200 dark:border-red-800">
          <svg class="w-4 h-4 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
              d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          {{ errorMessage }}
        </div>
        </div>
      </ModalBody>

      <!-- Footer -->
      <div class="flex-shrink-0 flex items-center justify-end gap-3 px-7 py-4 border-t border-zinc-200 dark:border-zinc-600 bg-zinc-50 dark:bg-zinc-800/80 flex-shrink-0">
        <button
          @click="handleClose"
          :disabled="loading"
          class="px-5 py-2.5 bg-zinc-200 dark:bg-zinc-600 hover:bg-zinc-300 dark:hover:bg-zinc-500 text-zinc-800 dark:text-zinc-100 rounded-lg transition disabled:opacity-50 text-sm font-medium"
        >
          {{ t('newsletters_manage.cancel') }}
        </button>
        <button
          @click="handleSave"
          :disabled="loading"
          class="submit-button px-5 py-2.5 text-white rounded-lg transition disabled:opacity-50 text-sm font-medium flex items-center gap-2"
        >
          <svg v-if="loading" class="animate-spin w-4 h-4" fill="none" viewBox="0 0 24 24">
            <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
            <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"></path>
          </svg>
          {{ loading ? t('newsletters_manage.saving') : isEditing ? t('newsletters_manage.save_changes') : t('newsletters_manage.create') }}
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { formIcons } from '@/config/formIcons'
import { FormInput, FormTextarea } from '@/components/forms'
import ModalBody from '@/components/modals/ModalBody.vue'
import { ref, computed, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useTenantColors } from '@/composables/useTenantColors'

const { t } = useI18n()
const { primaryColor } = useTenantColors()

const props = defineProps({
  isOpen: { type: Boolean, default: false },
  newsletter: { type: Object, default: null },
  onSave: { type: Function, required: true },
})

const emit = defineEmits(['close', 'saved'])

const isEditing = computed(() => !!props.newsletter?.id)

const form = ref({ title: '', content: '', is_active: true })
const currentMediaPath = ref('')
// a mídia já salva só some do servidor com `remove_media: true` no update.
const removeMedia = ref(false)
const selectedFile = ref(null)
const fileInputRef = ref(null)
const isDragging = ref(false)
const errors = ref({})
const loading = ref(false)
const errorMessage = ref('')

watch(
  () => props.isOpen,
  (open) => {
    if (open) {
      errors.value = {}
      errorMessage.value = ''
      selectedFile.value = null
      removeMedia.value = false
      isDragging.value = false
      if (props.newsletter) {
        form.value = {
          title: props.newsletter.title || '',
          content: props.newsletter.content || '',
          is_active: props.newsletter.is_active ?? true,
        }
        currentMediaPath.value = props.newsletter.media_path || ''
      } else {
        form.value = { title: '', content: '', is_active: true }
        currentMediaPath.value = ''
      }
    }
  },
)

function onFileChange(event) {
  const file = event.target.files?.[0]
  if (file) {
    selectedFile.value = file
    removeMedia.value = false
  }
}

function onDrop(event) {
  isDragging.value = false
  const file = event.dataTransfer.files?.[0]
  if (file) {
    selectedFile.value = file
    removeMedia.value = false
  }
}

function removeCurrentMedia() {
  removeMedia.value = true
}

function clearFile() {
  selectedFile.value = null
  if (fileInputRef.value) fileInputRef.value.value = ''
}

function formatFileSize(bytes) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

function validate() {
  const e = {}
  if (!form.value.title?.trim()) e.title = t('newsletters_manage.error_title_required')
  if (!form.value.content?.trim()) e.content = t('newsletters_manage.error_content_required')
  errors.value = e
  return Object.keys(e).length === 0
}

async function handleSave() {
  if (!validate()) return
  loading.value = true
  errorMessage.value = ''
  try {
    const payload = {
      title: form.value.title.trim(),
      content: form.value.content.trim(),
      is_active: form.value.is_active,
    }
    // Mídia nova substitui a antiga; só remove quando não há arquivo novo.
    if (isEditing.value && removeMedia.value && !selectedFile.value) payload.remove_media = true
    await props.onSave(payload, props.newsletter?.id, selectedFile.value)
    emit('saved')
  } catch {
    errorMessage.value = t('newsletters_manage.error_save')
  } finally {
    loading.value = false
  }
}

function handleClose() {
  if (!loading.value) emit('close')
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

.select-button {
  background-color: v-bind('primaryColor');
}

.select-button:hover {
  filter: brightness(0.9);
}

.submit-button {
  background-color: v-bind('primaryColor');
}

.toggle-on {
  background-color: v-bind('primaryColor');
}

.submit-button:hover:not(:disabled) {
  filter: brightness(0.9);
}

.dark .submit-button {
  filter: brightness(0.9);
}

.dark .submit-button:hover:not(:disabled) {
  filter: brightness(0.8);
}
</style>
