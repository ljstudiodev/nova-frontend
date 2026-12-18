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
                {{ title }}
              </h1>
              <p class="text-xs text-zinc-500 dark:text-zinc-400">
                {{ subtitle }}
              </p>
            </div>
          </div>

          <div class="flex items-center gap-3">
            <slot name="actions"></slot>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
defineProps({
  title: {
    type: String,
    required: true,
  },
  subtitle: {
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
