<template>
  <div
    v-if="lesson"
    class="flex items-center gap-3 bg-black/75 backdrop-blur-sm rounded-xl p-3 shadow-2xl"
    style="max-width: 320px"
  >
    <!-- Info (esquerda) -->
    <div class="flex-1 min-w-0 pr-1">
      <p class="text-white/50 text-xs font-medium uppercase tracking-wide mb-1">A seguir</p>
      <p class="text-white/50 text-xs truncate mb-0.5">{{ lesson.node?.name }}</p>
      <p class="text-white text-sm font-semibold leading-snug line-clamp-2">
        {{ lesson.order }}. {{ lesson.name }}
      </p>
    </div>

    <!-- Thumbnail com borda animada (direita) -->
    <button
      class="relative flex-shrink-0 rounded-md overflow-visible focus:outline-none"
      @click="$emit('navigate')"
      :title="`Ir para ${lesson.name}`"
    >
      <!-- Thumbnail -->
      <div class="w-28 h-[63px] rounded-md overflow-hidden bg-zinc-800">
        <BlobImg
          v-if="lesson.thumbnail_path && !thumbnailError"
          :stored="lesson.thumbnail_path"
          :origin-id="lesson.id"
          origin="lessons"
          input-alias="thumbnail"
          :alt="lesson.name"
          class="w-full h-full object-cover"
          @error="thumbnailError = true"
        />
        <div v-else class="w-full h-full flex items-center justify-center">
          <svg class="w-7 h-7 text-zinc-500" fill="currentColor" viewBox="0 0 20 20">
            <path d="M6.3 2.841A1.5 1.5 0 004 4.11V15.89a1.5 1.5 0 002.3 1.269l9.344-5.89a1.5 1.5 0 000-2.538L6.3 2.84z" />
          </svg>
        </div>
      </div>

      <!-- SVG border animada clockwise a partir do centro do topo -->
      <svg
        class="absolute pointer-events-none"
        style="inset: -3px; width: calc(100% + 6px); height: calc(100% + 6px)"
        viewBox="0 0 118 69"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          d="M 59 1.5 H 110.5 A 6 6 0 0 1 116.5 7.5 V 61.5 A 6 6 0 0 1 110.5 67.5 H 7.5 A 6 6 0 0 1 1.5 61.5 V 7.5 A 6 6 0 0 1 7.5 1.5 H 59"
          stroke="white"
          stroke-width="2.5"
          stroke-linecap="round"
          stroke-linejoin="round"
          :stroke-dasharray="PERIMETER"
          :stroke-dashoffset="dashOffset"
          style="transition: stroke-dashoffset 0.4s linear"
        />
      </svg>
    </button>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import BlobImg from '@/components/common/BlobImg.vue'

const props = defineProps({
  lesson: { type: Object, default: null },
  progress: { type: Number, default: 0 }, // 0–100
})

defineEmits(['navigate'])

const thumbnailError = ref(false)

// Perímetro approx do rounded rect (115×66 rx=6): 2*(103)+2*(54)+2π*6 ≈ 352
const PERIMETER = 352

const dashOffset = computed(() => {
  return PERIMETER * (1 - Math.min(100, Math.max(0, props.progress)) / 100)
})
</script>
