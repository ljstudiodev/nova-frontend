<template>
  <div class="bg-white dark:bg-zinc-800 rounded-lg shadow-sm p-6 border border-zinc-200 dark:border-zinc-700">
    <h2 class="text-base font-bold text-zinc-800 dark:text-zinc-100 mb-4">{{ title }}</h2>

    <div v-if="items.length === 0" class="text-center text-zinc-400 py-12">
      {{ emptyLabel }}
    </div>

    <ol v-else class="space-y-2">
      <li
        v-for="(item, index) in items"
        :key="item.label"
        class="flex items-center gap-3 p-3 bg-zinc-50 dark:bg-zinc-700/50 rounded-lg"
      >
        <span
          class="w-6 h-6 shrink-0 rounded-full flex items-center justify-center text-xs font-bold tabular-nums"
          :class="index === 0 ? [color.iconBg, color.iconText] : 'bg-zinc-200 dark:bg-zinc-600 text-zinc-500 dark:text-zinc-300'"
        >
          {{ index + 1 }}
        </span>
        <!-- miniatura da capa do curso (opcional) -->
        <span
          v-if="item.thumbnail"
          class="relative w-16 aspect-video shrink-0 overflow-hidden rounded bg-zinc-200 dark:bg-zinc-600"
          data-testid="ranking-thumb"
        >
          <CourseCover :course="{ name: item.label, thumbnail_path: item.thumbnail }" />
        </span>
        <span class="flex-1 min-w-0 text-sm font-medium text-zinc-700 dark:text-zinc-300 truncate">
          {{ item.label }}
        </span>
        <span class="text-sm font-bold tabular-nums shrink-0" :class="color.accent">
          {{ item.value.toLocaleString('pt-BR') }}{{ item.suffix || '' }}
        </span>
      </li>
    </ol>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { getDashboardColor } from '@/lib/dashboardColors'
import CourseCover from '@/components/common/CourseCover.vue'

const props = defineProps({
  title: { type: String, required: true },
  items: { type: Array, default: () => [] }, // [{ label: String, value: Number, suffix?: String, thumbnail?: String }]
  colorName: { type: String, default: 'blue' },
  emptyLabel: { type: String, default: 'Nenhum dado disponível' },
})

const color = computed(() => getDashboardColor(props.colorName))
</script>
