<template>
  <div class="bg-white dark:bg-zinc-800 rounded-lg shadow-sm p-6 border border-zinc-200 dark:border-zinc-700">
    <h2 class="text-base font-bold text-zinc-800 dark:text-zinc-100 mb-4">{{ title }}</h2>

    <div v-if="data.length === 0" class="text-center text-zinc-400 py-12">
      {{ emptyLabel }}
    </div>

    <svg
      v-else
      :viewBox="`0 0 ${viewBoxWidth} ${viewBoxHeight}`"
      class="w-full"
      :style="{ height: `${viewBoxHeight}px` }"
      role="img"
      :aria-label="title"
    >
      <!-- Gridlines: 4 even steps up from the baseline, faint enough to read
           as texture rather than data. -->
      <line
        v-for="step in 4"
        :key="step"
        x1="0"
        :x2="viewBoxWidth"
        :y1="chartTop + (chartHeight / 4) * step"
        :y2="chartTop + (chartHeight / 4) * step"
        class="stroke-zinc-100 dark:stroke-zinc-700"
        stroke-width="1"
      />

      <g v-for="(bar, index) in bars" :key="bar.label">
        <text
          :x="bar.centerX"
          :y="chartTop - 10"
          text-anchor="middle"
          class="fill-zinc-700 dark:fill-zinc-200 text-[13px] font-bold tabular-nums"
        >
          {{ bar.value.toLocaleString('pt-BR') }}
        </text>
        <rect
          :x="bar.x"
          :y="bar.y"
          :width="barWidth"
          :height="bar.height"
          rx="4"
          :class="color.bar"
          :opacity="index === maxIndex ? 1 : 0.55"
        />
        <text
          :x="bar.centerX"
          :y="chartTop + chartHeight + 20"
          text-anchor="middle"
          class="fill-zinc-500 dark:fill-zinc-400 text-xs"
        >
          {{ bar.label }}
        </text>
      </g>
    </svg>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { getDashboardColor } from '@/lib/dashboardColors'

const props = defineProps({
  title: { type: String, required: true },
  /** Pre-formatted for display — this component does no date/locale logic
   * of its own, so it stays reusable for any "value per label" series. */
  data: { type: Array, default: () => [] }, // [{ label: String, value: Number }]
  colorName: { type: String, default: 'blue' },
  emptyLabel: { type: String, default: 'Nenhum dado disponível' },
})

const color = computed(() => getDashboardColor(props.colorName))

const viewBoxWidth = 600
const chartHeight = 140
const chartTop = 34
const viewBoxHeight = chartTop + chartHeight + 36

const maxValue = computed(() => Math.max(...props.data.map((d) => d.value), 1))
const maxIndex = computed(() => props.data.indexOf(props.data.find((d) => d.value === maxValue.value)))

const slotWidth = computed(() => viewBoxWidth / Math.max(props.data.length, 1))
const barWidth = computed(() => Math.min(slotWidth.value * 0.5, 56))

const bars = computed(() =>
  props.data.map((point, index) => {
    const height = maxValue.value > 0 ? (point.value / maxValue.value) * chartHeight : 0
    const centerX = slotWidth.value * index + slotWidth.value / 2
    return {
      label: point.label,
      value: point.value,
      centerX,
      x: centerX - barWidth.value / 2,
      y: chartTop + chartHeight - height,
      height: Math.max(height, 2), // a real-but-tiny value still reads as a sliver, not nothing
    }
  }),
)
</script>
