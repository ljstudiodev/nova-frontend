<template>
  <div
    class="view-toggle flex items-center bg-zinc-100 dark:bg-zinc-700 rounded-sm p-1 border border-zinc-200 dark:border-zinc-600"
  >
    <button
      v-for="option in options"
      :key="option.value"
      :class="[
        'flex items-center px-3 py-2 rounded-sm text-sm font-medium transition-all',
        modelValue === option.value
          ? 'bg-white dark:bg-zinc-600 text-zinc-900 dark:text-zinc-50 shadow-sm'
          : 'text-zinc-600 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-zinc-100',
      ]"
      :title="option.label"
      @click="$emit('update:modelValue', option.value)"
    >
      <component
        :is="option.icon"
        :size="18"
        :weight="modelValue === option.value ? 'fill' : 'regular'"
      />
      <span class="hidden sm:inline">{{ option.label }}</span>
    </button>
  </div>
</template>

<script setup>
import { PhTable, PhSquaresFour } from '@phosphor-icons/vue'

const props = defineProps({
  modelValue: {
    type: String,
    required: true,
    validator: (value) => ['table', 'cards'].includes(value),
  },
})

defineEmits(['update:modelValue'])

const options = [
  {
    value: 'table',
    icon: PhTable,
  },
  {
    value: 'cards',
    icon: PhSquaresFour,
  },
]
</script>
