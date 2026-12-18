<template>
  <div data-testid="signature-upload" class="space-y-3">
    <div
      class="flex h-28 items-center justify-center rounded-md border border-dashed border-zinc-300 bg-white p-3 dark:border-zinc-500"
    >
      <img
        v-if="preview"
        :src="preview"
        :alt="t('signature.preview_alt')"
        data-testid="signature-preview"
        class="max-h-full max-w-full object-contain"
      />
      <p v-else class="text-sm text-zinc-400">{{ t('signature.empty') }}</p>
    </div>

    <div class="flex flex-wrap items-center gap-3">
      <button
        type="button"
        data-testid="signature-choose"
        :disabled="disabled"
        class="rounded-md border border-zinc-300 bg-white px-4 py-2 text-sm font-medium text-zinc-700 shadow-sm transition hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-zinc-500 dark:bg-zinc-600 dark:text-zinc-100 dark:hover:bg-zinc-500"
        @click="input?.click()"
      >
        {{ preview ? t('signature.replace') : t('signature.choose') }}
      </button>
      <button
        v-if="preview"
        type="button"
        data-testid="signature-remove"
        :disabled="disabled"
        class="text-sm text-zinc-500 underline-offset-2 hover:underline disabled:opacity-50 dark:text-zinc-300"
        @click="$emit('clear')"
      >
        {{ t('signature.remove') }}
      </button>
      <span class="text-xs text-zinc-500 dark:text-zinc-400">{{ t('signature.hint') }}</span>
    </div>

    <input
      ref="input"
      type="file"
      accept="image/png,image/jpeg"
      class="hidden"
      data-testid="signature-input"
      @change="onChange"
    />

    <p v-if="error" data-testid="signature-error" class="text-sm text-red-600 dark:text-red-400">{{ error }}</p>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'

defineProps({
  /** Data URI da imagem escolhida ('' quando não há). */
  preview: { type: String, default: '' },
  /** Mensagem de erro já traduzida. */
  error: { type: String, default: '' },
  disabled: { type: Boolean, default: false },
})
const emit = defineEmits(['select', 'clear'])

const { t } = useI18n()
const input = ref(null)

function onChange(event) {
  const file = event.target.files?.[0]
  // Permite escolher o mesmo arquivo de novo depois de remover.
  event.target.value = ''
  if (file) emit('select', file)
}
</script>
