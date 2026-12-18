<template>
  <div class="space-y-4">
    <h3 class="text-lg font-semibold text-zinc-900 dark:text-zinc-100 mb-4">
      {{ question.question }}
    </h3>

    <div class="space-y-3">
      <div
        v-for="(item, index) in orderedItems"
        :key="item.id"
        draggable="true"
        @dragstart="handleDragStart(index)"
        @dragenter="handleDragEnter(index)"
        @dragover.prevent
        @dragleave="handleDragLeave"
        @drop="handleDrop(index)"
        :class="[
          'p-4 rounded-lg border-2 transition-all duration-200 cursor-move',
          draggedIndex === index
            ? 'opacity-50 scale-95'
            : dragOverIndex === index
              ? 'border-red-500 bg-red-50 dark:bg-red-900/20 dark:border-red-600 scale-105'
              : 'border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800',
          disabled ? 'cursor-not-allowed opacity-60' : '',
        ]"
      >
        <div class="flex items-center gap-3">
          <div class="flex items-center gap-3 flex-1">
            <div
              class="flex-shrink-0 w-8 h-8 rounded-full bg-zinc-600 dark:bg-zinc-500 text-white flex items-center justify-center text-sm font-bold"
            >
              {{ index + 1 }}
            </div>

            <span class="text-zinc-900 dark:text-zinc-100 font-medium">
              {{ item.text }}
            </span>
          </div>

          <svg
            class="w-5 h-5 text-zinc-400 dark:text-zinc-600 flex-shrink-0"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              d="M4 8h16M4 16h16"
            />
          </svg>
        </div>
      </div>
    </div>

    <p class="text-sm text-zinc-500 dark:text-zinc-400 flex items-center gap-2">
      <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path
          stroke-linecap="round"
          stroke-linejoin="round"
          stroke-width="2"
          d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
        />
      </svg>
      Arraste os itens para ordená-los corretamente
    </p>
  </div>
</template>

<script setup>
import { ref, watch } from 'vue'

const props = defineProps({
  question: {
    type: Object,
    required: true,
  },
  modelValue: {
    type: Array,
    default: () => [],
  },
  disabled: {
    type: Boolean,
    default: false,
  },
})

const emit = defineEmits(['update:modelValue'])

const orderedItems = ref([...props.question.items])
const draggedIndex = ref(null)
const dragOverIndex = ref(null)

watch(
  () => props.modelValue,
  (newVal) => {
    if (newVal && newVal.length > 0) {
      orderedItems.value = newVal.map((id) => props.question.items.find((item) => item.id === id))
    }
  },
  { immediate: true },
)

const handleDragStart = (index) => {
  if (!props.disabled) {
    draggedIndex.value = index
  }
}

const handleDragEnter = (index) => {
  if (!props.disabled) {
    dragOverIndex.value = index
  }
}

const handleDragLeave = () => {
  dragOverIndex.value = null
}

const handleDrop = (index) => {
  if (!props.disabled && draggedIndex.value !== null) {
    const items = [...orderedItems.value]
    const draggedItem = items[draggedIndex.value]

    items.splice(draggedIndex.value, 1)
    items.splice(index, 0, draggedItem)

    orderedItems.value = items

    const orderedIds = items.map((item) => item.id)
    emit('update:modelValue', orderedIds)

    draggedIndex.value = null
    dragOverIndex.value = null
  }
}
</script>
