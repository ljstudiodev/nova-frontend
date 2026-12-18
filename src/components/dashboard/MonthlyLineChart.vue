<template>
  <div class="bg-white dark:bg-zinc-800 rounded-lg shadow-sm p-6 border border-zinc-200 dark:border-zinc-700">
    <div class="flex items-center justify-between gap-3 flex-wrap mb-4">
      <h2 class="text-base font-bold text-zinc-800 dark:text-zinc-100">{{ title }}</h2>
      <slot name="actions" />
    </div>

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

      <!-- Area fill under the line — same color as the line/dots, very low
           opacity so it reads as a soft wash instead of competing with the
           gridlines or the value labels. -->
      <path :d="areaPath" :class="color.bar" opacity="0.12" stroke="none" />

      <path
        :d="linePath"
        :class="color.line"
        fill="none"
        stroke-width="2.5"
        stroke-linejoin="round"
        stroke-linecap="round"
      />

      <g v-for="(point, index) in points" :key="point.label">
        <title v-if="point.title">{{ point.title }}: {{ point.value.toLocaleString('pt-BR') }}</title>
        <text
          v-if="showValue(index)"
          :x="point.x"
          :y="chartTop - 10"
          text-anchor="middle"
          class="fill-zinc-700 dark:fill-zinc-200 text-[13px] font-bold tabular-nums"
        >
          {{ point.value.toLocaleString('pt-BR') }}
        </text>
        <circle
          :cx="point.x"
          :cy="point.y"
          :r="index === maxIndex ? 5 : dense ? 2.5 : 3.5"
          :class="[color.bar, 'stroke-white dark:stroke-zinc-800']"
          stroke-width="2"
        />
        <text
          v-if="index % labelStep === 0"
          :x="point.x"
          :y="chartTop + chartHeight + 20"
          text-anchor="middle"
          class="fill-zinc-500 dark:fill-zinc-400 text-xs"
        >
          {{ point.label }}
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
   * of its own, so it stays reusable for any "value per label" series.
   * Meant for a single, undifferentiated total per point (e.g. total
   * courses acquired that month) — not a per-category breakdown, which
   * reads better as bars (see MonthlyBarChart / RankingList). */
  data: { type: Array, default: () => [] }, // [{ label: String, value: Number, title?: String }]
  colorName: { type: String, default: 'blue' },
  emptyLabel: { type: String, default: 'Nenhum dado disponível' },
})

const color = computed(() => getDashboardColor(props.colorName))

const viewBoxWidth = 600
const chartHeight = 140
const chartTop = 34
const viewBoxHeight = chartTop + chartHeight + 36
const chartBottom = chartTop + chartHeight

const maxValue = computed(() => Math.max(...props.data.map((d) => d.value), 1))
const maxIndex = computed(() => props.data.indexOf(props.data.find((d) => d.value === maxValue.value)))

// Com muitos pontos (30 dias, 12 semanas) os rótulos não cabem: mostra um a cada `labelStep`
// no eixo e o valor só no pico e no último ponto; o título completo fica no tooltip (<title>).
const DENSE_FROM = 12
const dense = computed(() => props.data.length > DENSE_FROM)
const labelStep = computed(() => (dense.value ? Math.ceil(props.data.length / 8) : 1))
const showValue = (index) => !dense.value || index === maxIndex.value || index === props.data.length - 1

const slotWidth = computed(() => viewBoxWidth / Math.max(props.data.length, 1))

const points = computed(() =>
  props.data.map((point, index) => {
    const y = maxValue.value > 0 ? chartBottom - (point.value / maxValue.value) * chartHeight : chartBottom
    return {
      label: point.label,
      title: point.title,
      value: point.value,
      x: slotWidth.value * index + slotWidth.value / 2,
      y,
    }
  }),
)

const linePath = computed(() =>
  points.value.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' '),
)

const areaPath = computed(() => {
  if (points.value.length === 0) return ''
  const first = points.value[0]
  const last = points.value[points.value.length - 1]
  return `M ${first.x} ${chartBottom} ${points.value.map((p) => `L ${p.x} ${p.y}`).join(' ')} L ${last.x} ${chartBottom} Z`
})
</script>
