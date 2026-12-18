<template>
  <div class="text-center py-12">
    <slot name="icon">
      <svg
        class="mx-auto h-12 w-12 text-zinc-400"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
      >
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" :d="iconPath" />
      </svg>
    </slot>

    <h3 class="mt-2 text-sm font-medium text-zinc-900 dark:text-zinc-100">
      {{ title }}
    </h3>

    <p v-if="description" class="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
      {{ description }}
    </p>

    <div v-if="$slots.action || actionText" class="mt-6">
      <slot name="action">
        <BaseButton
          v-if="actionText"
          :text="actionText"
          :icon-left="actionIcon"
          @click="$emit('action-click')"
        />
      </slot>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import BaseButton from '../buttons/BaseButton.vue'

const props = defineProps({
  title: {
    type: String,
    required: true,
  },
  description: {
    type: String,
    default: '',
  },
  actionText: {
    type: String,
    default: '',
  },
  actionIcon: {
    type: [Object, String],
    default: null,
  },
  icon: {
    type: String,
    default: 'document',
    validator: (value) => ['document', 'folder', 'users', 'chart', 'inbox'].includes(value),
  },
})

defineEmits(['action-click'])

const iconPath = computed(() => {
  const icons = {
    document:
      'M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z',
    folder: 'M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z',
    users:
      'M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z',
    chart:
      'M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z',
    inbox:
      'M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4',
  }
  return icons[props.icon]
})
</script>
