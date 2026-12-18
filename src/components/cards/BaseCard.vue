<template>
  <div
    class="group relative bg-white dark:bg-zinc-700 rounded-xl border-2 border-zinc-200 dark:border-zinc-600 hover:border-red-500 dark:hover:border-red-400 transition-all duration-200 overflow-hidden shadow-sm hover:shadow-lg cursor-pointer"
    @click="$emit('click')"
  >
    <div
      class="h-32 relative overflow-hidden"
      :style="{
        background: backgroundColor || '#f3f4f6',
      }"
    >
      <div class="absolute inset-0 bg-black/5"></div>

      <div class="relative h-full flex items-center justify-center p-6">
        <div
          class="w-20 h-20 rounded-lg bg-white dark:bg-zinc-800 shadow-lg flex items-center justify-center p-2.5 border-2 border-white/50"
        >
          <img
            v-if="imageSrc"
            :src="imageSrc"
            :alt="imageAlt"
            class="w-full h-full object-contain"
            @error="handleImageError"
          />
          <div
            v-else
            class="w-full h-full flex items-center justify-center text-zinc-400 dark:text-zinc-500"
          >
            <PhImage :size="32" weight="light" />
          </div>
        </div>
      </div>

      <slot name="image-overlay"></slot>
    </div>

    <div class="p-3 space-y-2.5">
      <slot name="content">
        <div class="flex items-center justify-between gap-2">
          <h3 class="font-semibold text-zinc-900 dark:text-zinc-50 text-base truncate flex-1">
            {{ title }}
          </h3>
        </div>
      </slot>

      <slot name="footer"></slot>
    </div>
  </div>
</template>

<script setup>
import { PhImage } from '@phosphor-icons/vue'

const props = defineProps({
  imageSrc: {
    type: String,
    default: '',
  },
  imageAlt: {
    type: String,
    default: '',
  },
  title: {
    type: String,
    default: '',
  },
  backgroundColor: {
    type: String,
    default: '',
  },
  fallbackImage: {
    type: String,
    default: '',
  },
})

defineEmits(['click'])

const handleImageError = (event) => {
  if (props.fallbackImage) {
    event.target.src = props.fallbackImage
  } else {
    event.target.style.display = 'none'
  }
}
</script>
