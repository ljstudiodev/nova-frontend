<template>
  <div
    :class="[
      'relative overflow-hidden flex items-center gap-3 w-64 max-w-[calc(100vw-2rem)] p-4 rounded-lg shadow-xl border cursor-pointer',
      variantClasses,
    ]"
    @click="close"
  >
    <div class="flex-shrink-0">
      <div
        v-if="variant === 'error' && code"
        class="w-8 h-8 rounded-full border-2 border-red-400 flex items-center justify-center text-xs font-bold leading-none text-red-400"
      >
        <span class="tabular-nums -translate-x-[0.5px] -translate-y-[0.5px]">{{ code }}</span>
      </div>
      <component v-else :is="icon" class="w-8 h-8" />
    </div>

    <div class="flex-1 min-w-0">
      <p class="text-sm">
        {{ message }}
      </p>
    </div>

    <div
      v-if="duration > 0"
      class="toast-progress-bar absolute bottom-0 left-0 h-0.5 bg-white/25"
      :style="{ animation: `toast-progress ${duration}ms linear forwards` }"
    />
  </div>
</template>

<script setup>
import { ref, computed, onMounted, h } from 'vue'

const props = defineProps({
  variant: {
    type: String,
    default: 'success',
    validator: (value) => ['success', 'error', 'warning', 'info'].includes(value),
  },
  code: {
    type: [String, Number],
    default: null,
  },
  message: {
    type: String,
    required: true,
  },
  duration: {
    type: Number,
    default: 5000,
  },
  position: {
    type: String,
    default: 'top-right',
    validator: (value) =>
      [
        'top-right',
        'top-left',
        'bottom-right',
        'bottom-left',
        'top-center',
        'bottom-center',
      ].includes(value),
  },
})

const emit = defineEmits(['close'])

let timeoutId = null

const variantClasses = computed(() => {
  const variants = {
    success: 'bg-green-900 border-green-700 text-green-100',
    error: 'bg-red-900 border-red-700 text-red-100',
    warning: 'bg-yellow-900 border-yellow-700 text-yellow-100',
    info: 'bg-blue-900 border-blue-700 text-blue-100',
  }
  return variants[props.variant]
})

const icon = computed(() => {
  const icons = {
    success: () =>
      h(
        'svg',
        {
          class: 'w-8 h-8 text-green-400',
          fill: 'none',
          stroke: 'currentColor',
          viewBox: '0 0 24 24',
        },
        [
          h('path', {
            'stroke-linecap': 'round',
            'stroke-linejoin': 'round',
            'stroke-width': '2',
            d: 'M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z',
          }),
        ],
      ),
    error: () =>
      h(
        'svg',
        {
          class: 'w-8 h-8 text-red-400',
          fill: 'none',
          stroke: 'currentColor',
          viewBox: '0 0 24 24',
        },
        [
          h('path', {
            'stroke-linecap': 'round',
            'stroke-linejoin': 'round',
            'stroke-width': '2',
            d: 'M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z',
          }),
        ],
      ),
    warning: () =>
      h(
        'svg',
        {
          class: 'w-8 h-8 text-yellow-400',
          fill: 'none',
          stroke: 'currentColor',
          viewBox: '0 0 24 24',
        },
        [
          h('path', {
            'stroke-linecap': 'round',
            'stroke-linejoin': 'round',
            'stroke-width': '2',
            d: 'M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z',
          }),
        ],
      ),
    info: () =>
      h(
        'svg',
        {
          class: 'w-8 h-8 text-blue-400',
          fill: 'none',
          stroke: 'currentColor',
          viewBox: '0 0 24 24',
        },
        [
          h('path', {
            'stroke-linecap': 'round',
            'stroke-linejoin': 'round',
            'stroke-width': '2',
            d: 'M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z',
          }),
        ],
      ),
  }
  return icons[props.variant]
})

const close = () => {
  if (timeoutId) {
    clearTimeout(timeoutId)
  }
  emit('close')
}

onMounted(() => {
  if (props.duration > 0) {
    timeoutId = setTimeout(() => {
      close()
    }, props.duration)
  }
})
</script>

<style scoped>
@media (prefers-reduced-motion: reduce) {
  .toast-progress-bar {
    animation: none;
  }
}
</style>

<style>
/* Sem `scoped` de propósito: um nome de @keyframes dentro de <style scoped>
   é renomeado com o hash do componente, mas o :style="{ animation: '...' }"
   no template referencia o nome original — a animação silenciosamente não
   fazia nada (barra ficava com width:0 o tempo todo). */
@keyframes toast-progress {
  from {
    width: 100%;
  }
  to {
    width: 0%;
  }
}
</style>
