<template>
  <div class="space-y-4">
    <h3 class="text-lg font-semibold text-zinc-900 dark:text-zinc-100 mb-4">
      {{ question.question }}
    </h3>

    <div class="grid grid-cols-2 gap-4">
      <button
        @click="selectOption(true)"
        :disabled="disabled"
        class="p-6 text-center rounded-lg border-2 transition-all duration-200"
        :class="[
          selectedAnswer === true
            ? 'border-green-500 bg-green-50 dark:bg-green-900/20 dark:border-green-600'
            : 'border-zinc-200 dark:border-zinc-700 hover:border-zinc-300 dark:hover:border-zinc-600 bg-white dark:bg-zinc-800',
          disabled ? 'cursor-not-allowed opacity-60' : 'cursor-pointer',
        ]"
      >
        <div class="flex flex-col items-center gap-3">
          <div
            class="w-16 h-16 rounded-full border-2 flex items-center justify-center transition-all"
            :class="[
              selectedAnswer === true
                ? 'border-green-500 bg-green-500 dark:border-green-600 dark:bg-green-600'
                : 'border-zinc-300 dark:border-zinc-600',
            ]"
          >
            <svg
              class="w-10 h-10"
              :class="selectedAnswer === true ? 'text-white' : 'text-zinc-400 dark:text-zinc-600'"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2.5"
                d="M5 13l4 4L19 7"
              />
            </svg>
          </div>

          <span
            class="text-xl font-bold"
            :class="
              selectedAnswer === true
                ? 'text-green-600 dark:text-green-400'
                : 'text-zinc-700 dark:text-zinc-300'
            "
          >
            Verdadeiro
          </span>
        </div>
      </button>

      <button
        @click="selectOption(false)"
        :disabled="disabled"
        class="p-6 text-center rounded-lg border-2 transition-all duration-200"
        :class="[
          selectedAnswer === false
            ? 'border-red-500 bg-red-50 dark:bg-red-900/20 dark:border-red-600'
            : 'border-zinc-200 dark:border-zinc-700 hover:border-zinc-300 dark:hover:border-zinc-600 bg-white dark:bg-zinc-800',
          disabled ? 'cursor-not-allowed opacity-60' : 'cursor-pointer',
        ]"
      >
        <div class="flex flex-col items-center gap-3">
          <div
            class="w-16 h-16 rounded-full border-2 flex items-center justify-center transition-all"
            :class="[
              selectedAnswer === false
                ? 'border-red-500 bg-red-500 dark:border-red-600 dark:bg-red-600'
                : 'border-zinc-300 dark:border-zinc-600',
            ]"
          >
            <svg
              class="w-10 h-10"
              :class="selectedAnswer === false ? 'text-white' : 'text-zinc-400 dark:text-zinc-600'"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2.5"
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </div>

          <span
            class="text-xl font-bold"
            :class="
              selectedAnswer === false
                ? 'text-red-600 dark:text-red-400'
                : 'text-zinc-700 dark:text-zinc-300'
            "
          >
            Falso
          </span>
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
    type: Boolean,
    default: null,
  },
  disabled: {
    type: Boolean,
    default: false,
  },
})

const emit = defineEmits(['update:modelValue'])

const selectedAnswer = ref(props.modelValue)

watch(
  () => props.modelValue,
  (newVal) => {
    selectedAnswer.value = newVal
  },
)

const selectOption = (value) => {
  if (!props.disabled) {
    selectedAnswer.value = value
    emit('update:modelValue', value)
  }
}
</script>
