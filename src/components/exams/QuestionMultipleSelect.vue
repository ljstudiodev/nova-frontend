<template>
  <div class="space-y-4">
    <h3 class="text-lg font-semibold text-zinc-900 dark:text-zinc-100 mb-2">
      {{ question.question }}
    </h3>
    <p class="text-sm text-zinc-500 dark:text-zinc-400 mb-4">Selecione todas as corretas.</p>

    <div class="space-y-3">
      <button
        v-for="option in question.options"
        :key="option.id"
        @click="toggleOption(option.id)"
        :disabled="disabled"
        class="w-full p-4 text-left rounded-lg border-2 transition-all duration-200"
        :class="[
          isSelected(option.id)
            ? 'border-red-500 bg-red-50 dark:bg-red-900/20 dark:border-red-600'
            : 'border-zinc-200 dark:border-zinc-700 hover:border-zinc-300 dark:hover:border-zinc-600 bg-white dark:bg-zinc-800',
          disabled ? 'cursor-not-allowed opacity-60' : 'cursor-pointer',
        ]"
      >
        <div class="flex items-center gap-3">
          <div
            class="flex-shrink-0 w-6 h-6 rounded border-2 flex items-center justify-center transition-all"
            :class="[
              isSelected(option.id)
                ? 'border-red-500 bg-red-500 dark:border-red-600 dark:bg-red-600'
                : 'border-zinc-300 dark:border-zinc-600',
            ]"
          >
            <svg
              v-if="isSelected(option.id)"
              class="w-4 h-4 text-white"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="3" d="M5 13l4 4L19 7" />
            </svg>
          </div>

          <div class="flex items-center gap-2">
            <span
              class="font-semibold text-zinc-700 dark:text-zinc-300"
              :class="{ 'text-red-600 dark:text-red-400': isSelected(option.id) }"
            >
              {{ option.id + 1 }})
            </span>
            <span
              class="text-zinc-900 dark:text-zinc-100"
              :class="{ 'font-medium': isSelected(option.id) }"
            >
              {{ option.text }}
            </span>
          </div>
        </div>
      </button>
    </div>
  </div>
</template>

<script setup>
import { ref, watch } from 'vue'

const props = defineProps({
  question: {
    type: Object,
    required: true,
  },
  modelValue: {
    type: Array,
    default: () => [],
  },
  disabled: {
    type: Boolean,
    default: false,
  },
})

const emit = defineEmits(['update:modelValue'])

const selected = ref(Array.isArray(props.modelValue) ? [...props.modelValue] : [])

watch(
  () => props.modelValue,
  (newVal) => {
    selected.value = Array.isArray(newVal) ? [...newVal] : []
  },
)

const isSelected = (id) => selected.value.includes(id)

const toggleOption = (id) => {
  if (props.disabled) return
  const idx = selected.value.indexOf(id)
  if (idx > -1) {
    selected.value.splice(idx, 1)
  } else {
    selected.value.push(id)
  }
  emit('update:modelValue', [...selected.value])
}
</script>
