<template>
  <div class="mt-3 border-t border-zinc-200 dark:border-zinc-600 pt-3">
    <!-- Lista de anexos existentes -->
    <ul v-if="attachments.length" class="space-y-1 mb-3">
      <li
        v-for="attachment in attachments"
        :key="attachment.file_path"
        class="flex items-center gap-2 text-sm text-zinc-700 dark:text-zinc-300"
      >
        <svg class="w-4 h-4 flex-shrink-0 text-zinc-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
            d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13" />
        </svg>

        <span class="flex-1 truncate" :class="{ 'opacity-50 italic': attachment._pending }">
          {{ getDisplayName(attachment) }}
          <span v-if="attachment._pending" class="text-xs text-zinc-400 ml-1">(processando…)</span>
        </span>

        <button
          type="button"
          :disabled="isDeleting === attachment.file_path || attachment._pending"
          class="flex-shrink-0 p-1 rounded text-zinc-400 hover:text-red-500 dark:hover:text-red-400 transition-colors disabled:opacity-40"
          :title="attachment._pending ? 'Aguarde o processamento' : 'Remover ' + getDisplayName(attachment)"
          @click="handleDelete(attachment)"
        >
          <svg v-if="isDeleting === attachment.file_path" class="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
            <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4" />
            <path class="opacity-75" fill="currentColor"
              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
          </svg>
          <svg v-else class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
              d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
          </svg>
        </button>
      </li>
    </ul>

    <p v-else class="text-xs text-zinc-400 dark:text-zinc-500 mb-2">Nenhum anexo adicionado.</p>

    <!-- Erros de upload -->
    <ul v-if="uploadErrors.length" class="mb-2 space-y-0.5">
      <li
        v-for="(err, i) in uploadErrors"
        :key="i"
        class="text-xs text-red-500 dark:text-red-400"
      >{{ err }}</li>
    </ul>

    <!-- Input de arquivo + botão de upload -->
    <div class="flex items-center gap-2">
      <label class="flex-1">
        <input
          ref="fileInput"
          type="file"
          accept=".pdf,.zip"
          multiple
          class="sr-only"
          @change="handleFileChange"
        />
        <span
          class="flex items-center gap-1.5 px-3 py-1.5 text-xs rounded border border-dashed border-zinc-300 dark:border-zinc-600 text-zinc-500 dark:text-zinc-400 hover:border-zinc-400 dark:hover:border-zinc-500 cursor-pointer transition-colors"
        >
          <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
              d="M12 4v16m8-8H4" />
          </svg>
          {{ selectedFiles.length ? `${selectedFiles.length} arquivo(s) selecionado(s)` : 'Selecionar PDF ou ZIP' }}
        </span>
      </label>

      <button
        v-if="selectedFiles.length"
        type="button"
        :disabled="isUploading"
        class="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded bg-zinc-700 hover:bg-zinc-800 dark:bg-zinc-600 dark:hover:bg-zinc-500 text-white transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        @click="handleUpload"
      >
        <svg v-if="isUploading" class="w-3.5 h-3.5 animate-spin" fill="none" viewBox="0 0 24 24">
          <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4" />
          <path class="opacity-75" fill="currentColor"
            d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
        </svg>
        <svg v-else class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
            d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
        </svg>
        {{ isUploading ? 'Enviando…' : 'Enviar' }}
      </button>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { useLessonAttachments } from '@/composables/useLessonAttachments'

const props = defineProps({
  lessonId: {
    type: Number,
    required: true,
  },
  initialAttachments: {
    type: Array,
    default: () => [],
  },
})

const emit = defineEmits(['upload-success', 'delete-success', 'error'])

// Composable — lessonId como computed ref para reatividade
const lessonIdRef = computed(() => props.lessonId)

const {
  attachments,
  isUploading,
  uploadErrors,
  setAttachments,
  uploadAttachments,
  deleteAttachment,
  getDisplayName,
} = useLessonAttachments(lessonIdRef)

// Inicializa lista com os anexos vindos do backend
watch(
  () => props.initialAttachments,
  (list) => setAttachments(list),
  { immediate: true },
)

// ── Upload ────────────────────────────────────────────────────────────────────
const fileInput = ref(null)
const selectedFiles = ref([])
const isDeleting = ref(null)

function handleFileChange(event) {
  selectedFiles.value = Array.from(event.target.files || [])
  uploadErrors.value = []
}

async function handleUpload() {
  if (!selectedFiles.value.length) return
  try {
    const result = await uploadAttachments(selectedFiles.value)
    if (result?.success) {
      selectedFiles.value = []
      if (fileInput.value) fileInput.value.value = ''
      emit('upload-success')
    }
  } catch {
    emit('error', uploadErrors.value)
  }
}

// ── Delete ────────────────────────────────────────────────────────────────────
async function handleDelete(attachment) {
  if (!confirm(`Remover "${getDisplayName(attachment)}"?`)) return
  isDeleting.value = attachment.file_path
  try {
    await deleteAttachment(attachment)
    emit('delete-success', attachment)
  } catch {
    emit('error', ['Erro ao remover o anexo. Tente novamente.'])
  } finally {
    isDeleting.value = null
  }
}
</script>
