<template>
  <div class="space-y-2">
    <div class="flex items-center justify-between text-sm">
      <span class="text-zinc-600 dark:text-zinc-400">
        Questão {{ currentQuestion }} de {{ totalQuestions }}
      </span>
      <span class="font-semibold text-zinc-900 dark:text-zinc-100">
        {{ progressPercentage }}%
      </span>
    </div>

    <div class="w-full h-2 bg-zinc-200 dark:bg-zinc-700 rounded-full overflow-hidden">
      <div
        class="h-full bg-gradient-to-r from-red-500 to-red-600 transition-all duration-300"
        :style="{ width: `${progressPercentage}%` }"
      ></div>
    </div>

    <div class="flex gap-1 flex-wrap">
      <div
        v-for="index in totalQuestions"
        :key="index"
        class="w-8 h-8 rounded-lg flex items-center justify-center text-xs font-semibold transition-all"
        :class="[
          index === currentQuestion
            ? 'bg-red-600 text-white scale-110'
            : answeredQuestions.includes(index)
              ? 'bg-green-500 text-white'
              : 'bg-zinc-200 dark:bg-zinc-700 text-zinc-600 dark:text-zinc-400',
        ]"
      >
        {{ index }}
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  currentQuestion: {
    type: Number,
    required: true,
  },
  totalQuestions: {
    type: Number,
    required: true,
  },
  answeredQuestions: {
    type: Array,
    default: () => [],
  },
})

const progressPercentage = computed(() => {
  return Math.round((props.answeredQuestions.length / props.totalQuestions) * 100)
})
</script>
