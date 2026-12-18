<template>
  <div
    class="flex items-center justify-between gap-4 bg-white dark:bg-zinc-800 rounded-md shadow-sm border border-zinc-200 dark:border-zinc-700 px-4 py-3"
  >
    <div class="min-w-0">
      <p class="text-sm font-medium text-zinc-800 dark:text-zinc-100">{{ label }}</p>
      <p v-if="hint" class="text-xs text-zinc-500 dark:text-zinc-400">{{ hint }}</p>
    </div>
    <button
      :id="id"
      type="button"
      role="switch"
      data-testid="form-switch"
      :aria-checked="modelValue"
      :aria-label="label"
      class="relative inline-flex h-6 w-11 flex-shrink-0 items-center rounded-full transition-colors focus:outline-none"
      :class="modelValue ? 'switch-on' : 'bg-zinc-300 dark:bg-zinc-600'"
      @click="emit('update:modelValue', !modelValue)"
    >
      <span
        class="inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform"
        :class="modelValue ? 'translate-x-6' : 'translate-x-1'"
      ></span>
    </button>
  </div>
</template>

<script setup>
import { useTenantColors } from '@/composables/useTenantColors'

defineProps({
  modelValue: { type: Boolean, default: false },
  label: { type: String, required: true },
  hint: { type: String, default: '' },
  id: { type: String, default: undefined },
})

const emit = defineEmits(['update:modelValue'])

const { primaryColor } = useTenantColors()
</script>

<style scoped>
.switch-on {
  background-color: v-bind('primaryColor');
}
</style>
