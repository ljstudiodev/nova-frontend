<template>
  <Teleport to="body">
    <div
      v-if="items.length"
      class="fixed right-4 bottom-[calc(4.5rem+env(safe-area-inset-bottom))] lg:bottom-4 z-[9000] w-[calc(100vw-2rem)] max-w-sm"
      data-testid="upload-tray"
    >
      <div
        class="rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 shadow-xl overflow-hidden"
      >
        <button
          type="button"
          class="w-full flex items-center gap-2 px-4 py-3 text-left"
          data-testid="tray-toggle"
          :aria-expanded="!minimized"
          @click="minimized = !minimized"
        >
          <Loader2 v-if="hasPendingUploads" class="w-4 h-4 animate-spin flex-shrink-0 text-zinc-500" />
          <Check v-else class="w-4 h-4 flex-shrink-0 text-emerald-600" />
          <span class="flex-1 text-sm font-medium text-zinc-900 dark:text-white truncate">
            {{ headerText }}
          </span>
          <component :is="minimized ? ChevronUp : ChevronDown" class="w-4 h-4 text-zinc-500" />
        </button>

        <div
          v-if="hasPendingUploads"
          class="h-1 bg-zinc-100 dark:bg-zinc-800"
          role="progressbar"
          :aria-valuenow="overallProgress"
          aria-valuemin="0"
          aria-valuemax="100"
        >
          <div class="h-full bg-emerald-500 transition-all duration-300" :style="{ width: `${overallProgress}%` }" />
        </div>

        <ul v-show="!minimized" class="max-h-72 overflow-y-auto divide-y divide-zinc-100 dark:divide-zinc-800">
          <li v-for="item in items" :key="item.id" class="px-4 py-3" data-testid="tray-item">
            <div class="flex items-start gap-2">
              <div class="flex-1 min-w-0">
                <p class="text-sm text-zinc-900 dark:text-white truncate">{{ item.fileName }}</p>
                <p class="text-xs text-zinc-500 dark:text-zinc-400 truncate">
                  {{ item.lessonName }} · {{ formatBytes(item.size) }}
                </p>
              </div>

              <button
                v-if="item.status === 'queued' || item.status === 'uploading'"
                type="button"
                class="tray-icon-btn"
                title="Cancelar envio"
                data-testid="tray-cancel"
                @click="cancel(item.id)"
              >
                <X class="w-4 h-4" />
              </button>
              <button
                v-else-if="item.status === 'error' || item.status === 'cancelled'"
                type="button"
                class="tray-icon-btn"
                title="Tentar novamente"
                data-testid="tray-retry"
                @click="retry(item.id)"
              >
                <RotateCcw class="w-4 h-4" />
              </button>
              <button
                v-if="['done', 'error', 'cancelled'].includes(item.status)"
                type="button"
                class="tray-icon-btn"
                title="Remover da lista"
                data-testid="tray-dismiss"
                @click="dismiss(item.id)"
              >
                <X class="w-4 h-4" />
              </button>
            </div>

            <div
              v-if="item.status === 'uploading'"
              class="mt-2 h-1.5 rounded-full bg-zinc-100 dark:bg-zinc-800 overflow-hidden"
            >
              <div class="h-full bg-emerald-500 transition-all duration-300" :style="{ width: `${item.progress}%` }" />
            </div>
            <p
              class="mt-1 text-xs"
              :class="item.status === 'error' ? 'text-red-600 dark:text-red-400' : 'text-zinc-500 dark:text-zinc-400'"
              data-testid="tray-status"
            >
              {{ describeUpload(item) }}
            </p>
          </li>
        </ul>
      </div>
    </div>
  </Teleport>
</template>

<script setup>
import { ref, computed } from 'vue'
import { Check, ChevronDown, ChevronUp, Loader2, RotateCcw, X } from 'lucide-vue-next'
import { useUploadQueue } from '@/composables/useUploadQueue'
import { useUploadGuards } from '@/composables/useUploadGuards'
import { describeUpload, formatBytes } from '@/lib/uploadMetrics'

const { items, pendingUploads, hasPendingUploads, overallProgress, cancel, retry, dismiss } = useUploadQueue()

// Aviso ao fechar a aba, tela acordada e progresso no título enquanto houver envio pendente.
useUploadGuards({ active: hasPendingUploads, progress: overallProgress })

const minimized = ref(false)

const headerText = computed(() => {
  if (hasPendingUploads.value) {
    const count = pendingUploads.value.length
    return `Enviando ${count} ${count === 1 ? 'arquivo' : 'arquivos'} · ${overallProgress.value}%`
  }
  return items.value.some((i) => i.status === 'error') ? 'Alguns envios falharam' : 'Envios'
})
</script>

<style scoped>
.tray-icon-btn {
  flex-shrink: 0;
  padding: 0.25rem;
  border-radius: 0.375rem;
  color: rgb(113, 113, 122);
  transition: background-color 0.15s, color 0.15s;
}
.tray-icon-btn:hover {
  background-color: rgb(244, 244, 245);
  color: rgb(24, 24, 27);
}
.dark .tray-icon-btn:hover {
  background-color: rgb(39, 39, 42);
  color: white;
}
</style>
