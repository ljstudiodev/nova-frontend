<template>
  <Transition
    enter-active-class="transition-all duration-300 ease-out"
    enter-from-class="opacity-0 -translate-y-1"
    enter-to-class="opacity-100 translate-y-0"
    leave-active-class="transition-all duration-200 ease-in"
    leave-from-class="opacity-100 translate-y-0"
    leave-to-class="opacity-0 -translate-y-1"
  >
    <div
      v-if="error"
      class="flex items-start gap-3 border-l-4 border-red-500 dark:border-red-400 border border-red-200 dark:border-red-800/60 bg-red-50 dark:bg-red-950/40 rounded-sm p-4"
    >
      <svg
        class="w-5 h-5 text-red-500 dark:text-red-400 flex-shrink-0 mt-0.5"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
      >
        <path
          stroke-linecap="round"
          stroke-linejoin="round"
          stroke-width="2"
          d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z"
        />
      </svg>

      <div class="flex-1 min-w-0">
        <p class="text-sm font-semibold text-red-800 dark:text-red-300 leading-snug">
          {{ error.friendly }}
        </p>
        <p
          v-if="error.raw"
          class="text-xs text-red-500/80 dark:text-red-400/60 mt-1 leading-snug font-mono"
        >
          {{ error.raw }}
        </p>
      </div>

      <button
        v-if="dismissible"
        @click="$emit('dismiss')"
        class="flex-shrink-0 p-1 rounded hover:bg-red-100 dark:hover:bg-red-900/50 transition-colors"
        aria-label="Fechar"
      >
        <svg
          class="w-4 h-4 text-red-400 dark:text-red-500"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            stroke-linecap="round"
            stroke-linejoin="round"
            stroke-width="2"
            d="M6 18L18 6M6 6l12 12"
          />
        </svg>
      </button>
    </div>
  </Transition>
</template>

<script setup>
/**
 * ApiErrorAlert — displays a backend API error with two levels:
 *   - friendly: human-readable, descriptive message (prominent)
 *   - raw: original backend message (small, muted — for developers / support)
 *
 * Pair with useApiError composable:
 *   const { apiError, parseError, clearError } = useApiError()
 *   <ApiErrorAlert :error="apiError" @dismiss="clearError" />
 */
defineProps({
  error: {
    type: Object, // { friendly: string, raw: string | null } | null
    default: null,
  },
  dismissible: {
    type: Boolean,
    default: true,
  },
})

defineEmits(['dismiss'])
</script>
