<template>
  <div class="flex justify-center items-center py-12">
    <img :src="gifPath" :class="['object-contain', sizeClasses]" alt="Carregando..." />
  </div>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  size: {
    type: String,
    default: 'md',
    validator: (value) => ['sm', 'md', 'lg', 'xl'].includes(value),
  },
  color: {
    type: String,
    default: 'blue',
  },
})

const gifPath = '/images/app/loading.gif'

const sizeClasses = computed(() => {
  const sizes = {
    sm: 'h-6 w-6',
    md: 'h-12 w-12',
    lg: 'h-16 w-16',
    xl: 'h-24 w-24',
  }
  return sizes[props.size]
})
</script>
