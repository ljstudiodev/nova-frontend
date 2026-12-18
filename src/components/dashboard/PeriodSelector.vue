<template>
  <div
    class="period-selector inline-flex rounded-md border border-zinc-200 dark:border-zinc-600 overflow-hidden print:hidden"
    role="group"
    :aria-label="label"
    data-testid="period-selector"
  >
    <button
      v-for="option in options"
      :key="option.value"
      type="button"
      :data-testid="`period-${option.value}`"
      :aria-pressed="modelValue === option.value"
      :disabled="disabled"
      class="px-3 py-1 text-xs font-medium transition-colors disabled:opacity-60"
      :class="
        modelValue === option.value
          ? 'period-on text-white'
          : 'bg-white dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-700'
      "
      @click="select(option.value)"
    >
      {{ option.label }}
    </button>
  </div>
</template>

<script setup>
import { useTenantColors } from '@/composables/useTenantColors'

const props = defineProps({
  modelValue: { type: String, required: true },
  /** [{ value, label }] — one button per period. */
  options: { type: Array, required: true },
  label: { type: String, default: '' },
  disabled: { type: Boolean, default: false },
})

const emit = defineEmits(['update:modelValue'])

const { primaryColor } = useTenantColors()

const select = (value) => {
  if (value !== props.modelValue) emit('update:modelValue', value)
}
</script>

<style scoped>
.period-on {
  background-color: v-bind('primaryColor');
}
</style>
