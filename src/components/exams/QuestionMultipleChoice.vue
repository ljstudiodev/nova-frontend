<template>
  <div class="space-y-4">
    <h3 class="text-lg font-semibold text-zinc-900 dark:text-zinc-100 mb-4">
      {{ question.question }}
    </h3>

    <div class="space-y-3">
      <button
        v-for="(option, optionIndex) in question.options"
        :key="option.id"
        @click="selectOption(option.id)"
        :disabled="disabled"
        class="w-full p-4 text-left rounded-lg border-2 transition-all duration-200"
        :class="[
          selectedAnswer === option.id
            ? 'border-red-500 bg-red-50 dark:bg-red-900/20 dark:border-red-600'
            : 'border-zinc-200 dark:border-zinc-700 hover:border-zinc-300 dark:hover:border-zinc-600 bg-white dark:bg-zinc-800',
          disabled ? 'cursor-not-allowed opacity-60' : 'cursor-pointer',
        ]"
      >
        <div class="flex items-center gap-3">
          <div
            class="flex-shrink-0 w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all"
            :class="[
              selectedAnswer === option.id
                ? 'border-red-500 bg-red-500 dark:border-red-600 dark:bg-red-600'
                : 'border-zinc-300 dark:border-zinc-600',
            ]"
          >
            <svg
              v-if="selectedAnswer === option.id"
              class="w-4 h-4 text-white"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="3"
                d="M5 13l4 4L19 7"
              />
            </svg>
          </div>

          <div class="flex items-center gap-2">
            <span
              class="font-semibold text-zinc-700 dark:text-zinc-300"
              :class="{ 'text-red-600 dark:text-red-400': selectedAnswer === option.id }"
            >
              {{ String.fromCharCode(65 + optionIndex) }})
            </span>
            <span
              class="text-zinc-900 dark:text-zinc-100"
              :class="{ 'font-medium': selectedAnswer === option.id }"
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
    type: String,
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

const selectOption = (optionId) => {
  if (!props.disabled) {
    selectedAnswer.value = optionId
    emit('update:modelValue', optionId)
  }
}
</script>
