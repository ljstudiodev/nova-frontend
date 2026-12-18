<template>
  <div
    class="bg-white dark:bg-zinc-800 rounded-lg shadow-sm p-5 border border-zinc-200 dark:border-zinc-700 transition-shadow hover:shadow-md"
  >
    <div class="flex items-center justify-between gap-3">
      <div class="min-w-0">
        <p class="text-sm text-zinc-500 dark:text-zinc-400 mb-1 leading-tight">{{ label }}</p>
        <p class="text-2xl font-bold text-zinc-800 dark:text-zinc-100 tabular-nums">
          {{ formattedValue }}<span v-if="suffix" class="text-lg font-semibold">{{ suffix }}</span>
        </p>
      </div>
      <div
        class="w-11 h-11 shrink-0 rounded-lg flex items-center justify-center"
        :class="color.iconBg"
      >
        <font-awesome-icon :icon="['fas', icon]" class="text-lg" :class="color.iconText" />
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { getDashboardColor } from '@/lib/dashboardColors'

const props = defineProps({
  label: { type: String, required: true },
  value: { type: [Number, String], required: true },
  icon: { type: String, required: true },
  /** One of the named keys in @/lib/dashboardColors — see that file for the list. */
  colorName: { type: String, default: 'blue' },
  /** Appended right after the value, e.g. "%". */
  suffix: { type: String, default: '' },
})

const color = computed(() => getDashboardColor(props.colorName))

// Locale-formatted when it's actually a number (1234 → "1.234"); a string
// value (already-formatted, or a placeholder like "—") passes through as-is.
const formattedValue = computed(() =>
  typeof props.value === 'number' ? props.value.toLocaleString('pt-BR') : props.value,
)
</script>
