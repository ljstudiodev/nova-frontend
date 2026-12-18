<template>
  <div class="relative">
    <div
      class="hero-banner relative left-1/2 right-1/2 -ml-[50vw] -mr-[50vw] w-screen bg-white dark:bg-zinc-700 border-b border-zinc-200 dark:border-zinc-600 sticky top-0 z-40 shadow-sm py-4"
    >
      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div class="flex items-center justify-between">
          <div class="flex items-center gap-4">
            <button
              @click="$emit('back')"
              class="flex items-center gap-2 text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white transition-colors"
            >
              <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="2"
                  d="M15 19l-7-7 7-7"
                />
              </svg>
              <span class="text-sm font-medium">Voltar</span>
            </button>

            <div class="h-8 w-px bg-zinc-300 dark:bg-zinc-600"></div>

            <div>
              <h1 class="text-lg font-bold text-zinc-900 dark:text-white">
                {{ courseName }}
              </h1>
              <p class="text-xs text-zinc-500 dark:text-zinc-400">{{ progress }}% concluído</p>
            </div>
          </div>

          <div class="flex items-center gap-3">
            <div
              class="flex items-center gap-2 px-3 py-1.5 bg-zinc-100 dark:bg-zinc-600 rounded-lg"
            >
              <svg
                class="w-4 h-4 text-zinc-600 dark:text-zinc-400"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="2"
                  d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
              <span class="text-sm text-zinc-700 dark:text-zinc-300">
                {{ lessonsCount }} aulas
              </span>
            </div>

            <span
              class="inline-flex items-center px-3 py-1.5 rounded-lg text-xs font-medium"
              :class="statusClass"
            >
              {{ statusLabel }}
            </span>
          </div>
        </div>

        <div class="mt-3">
          <div class="w-full h-2 bg-zinc-200 dark:bg-zinc-600 rounded-full overflow-hidden">
            <div
              class="h-full bg-green-600 transition-all duration-500"
              :style="{ width: `${progress}%` }"
            ></div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
defineProps({
  courseName: {
    type: String,
    required: true,
  },
  progress: {
    type: Number,
    default: 0,
  },
  lessonsCount: {
    type: Number,
    default: 0,
  },
  statusClass: {
    type: String,
    default: '',
  },
  statusLabel: {
    type: String,
    default: '',
  },
})

defineEmits(['back'])
</script>

<style scoped>
.hero-banner {
  position: relative;
}
</style>
