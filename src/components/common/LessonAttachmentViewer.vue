<template>
  <div
    class="bg-white dark:bg-zinc-700 rounded-lg shadow-md border border-zinc-200 dark:border-zinc-600 overflow-hidden"
    data-testid="lesson-attachment-viewer"
  >
    <p
      v-if="!selected"
      class="p-8 text-center text-sm text-zinc-500 dark:text-zinc-400"
      data-testid="attachment-empty"
    >
      {{ t('lesson_details.attachment_empty') }}
    </p>

    <template v-else>
      <div
        v-if="loading"
        class="flex justify-center items-center py-16 text-sm text-zinc-500 dark:text-zinc-400"
        data-testid="attachment-loading"
      >
        {{ t('lesson_details.attachment_loading') }}
      </div>

      <p
        v-else-if="error"
        class="py-16 px-6 text-center text-sm text-red-600 dark:text-red-400"
        data-testid="attachment-error"
      >
        {{ t('lesson_details.media_error') }}
      </p>

      <iframe
        v-else-if="selected.kind === 'pdf'"
        :src="selected.url"
        :title="selected.name"
        class="w-full h-[70vh] bg-zinc-100 dark:bg-zinc-800"
        data-testid="attachment-pdf"
      />

      <div
        v-else-if="selected.kind === 'image'"
        class="flex justify-center bg-zinc-100 dark:bg-zinc-800 p-4"
      >
        <img
          :src="selected.url"
          :alt="selected.name"
          class="max-h-[70vh] max-w-full object-contain"
          data-testid="attachment-image"
        />
      </div>

      <div
        v-else
        class="flex flex-col items-center gap-3 py-16 px-6 text-center bg-zinc-50 dark:bg-zinc-800"
        data-testid="attachment-no-preview"
      >
        <svg class="w-14 h-14 text-zinc-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path
            stroke-linecap="round"
            stroke-linejoin="round"
            stroke-width="1.5"
            d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
          />
        </svg>
        <p class="text-sm text-zinc-600 dark:text-zinc-300">
          {{ t('lesson_details.attachment_no_preview') }}
        </p>
      </div>

      <div
        class="flex flex-wrap items-center justify-between gap-3 p-4 border-t border-zinc-200 dark:border-zinc-600"
      >
        <div class="min-w-0">
          <p class="text-sm font-medium text-zinc-900 dark:text-white truncate" data-testid="attachment-name">
            {{ selected.name }}
          </p>
          <p v-if="selected.extension" class="text-xs uppercase text-zinc-500 dark:text-zinc-400">
            {{ selected.extension }}
          </p>
        </div>

        <div class="flex items-center gap-2 flex-shrink-0">
          <a
            v-if="selected.url"
            :href="selected.url"
            target="_blank"
            rel="noopener noreferrer"
            class="px-3 py-2 text-sm font-medium text-zinc-700 dark:text-zinc-200 border border-zinc-300 dark:border-zinc-500 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-600 transition-colors"
            data-testid="attachment-open"
          >
            {{ t('lesson_details.attachment_open') }}
          </a>
          <a
            v-if="selected.url"
            :href="selected.url"
            :download="selected.name"
            class="px-3 py-2 text-sm font-medium text-white bg-zinc-700 hover:bg-zinc-800 dark:bg-zinc-600 dark:hover:bg-zinc-500 rounded-lg transition-colors"
            data-testid="attachment-download"
          >
            {{ t('lesson_details.attachment_download') }}
          </a>
        </div>
      </div>

      <ul
        v-if="items.length > 1"
        class="border-t border-zinc-200 dark:border-zinc-600 divide-y divide-zinc-200 dark:divide-zinc-600"
        data-testid="attachment-list"
      >
        <li v-for="item in items" :key="item.key">
          <button
            type="button"
            class="w-full flex items-center gap-3 px-4 py-3 text-left text-sm hover:bg-zinc-50 dark:hover:bg-zinc-600/50 transition-colors"
            :class="item.key === selected.key ? 'bg-zinc-100 dark:bg-zinc-600 font-semibold' : ''"
            :data-testid="`attachment-item-${item.key}`"
            @click="select(item)"
          >
            <span class="truncate text-zinc-800 dark:text-zinc-100">{{ item.name }}</span>
            <span v-if="item.extension" class="ml-auto text-xs uppercase text-zinc-500 dark:text-zinc-400">
              {{ item.extension }}
            </span>
          </button>
        </li>
      </ul>
    </template>
  </div>
</template>

<script setup>
import { toRef } from 'vue'
import { useI18n } from 'vue-i18n'
import { useAttachmentPreview } from '@/composables/useAttachmentPreview'

const props = defineProps({
  attachments: { type: Array, default: () => [] },
})

const { t } = useI18n()
const { items, selected, select, loading, error } = useAttachmentPreview(toRef(props, 'attachments'))
</script>
