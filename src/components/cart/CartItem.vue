<template>
  <div
    class="flex gap-4 p-4 bg-white dark:bg-zinc-700 rounded-lg border border-zinc-200 dark:border-zinc-600"
  >
    <!-- miniatura da capa (some quando o curso não tem) -->
    <div
      v-if="item.course.thumbnail_path"
      class="relative w-24 aspect-video self-start flex-shrink-0 overflow-hidden rounded-md bg-zinc-200 dark:bg-zinc-600"
      data-testid="cart-item-cover"
    >
      <CourseCover :course="item.course" />
    </div>

    <div class="flex-1">
      <h3 class="font-semibold text-zinc-900 dark:text-white mb-1">
        {{ item.course.name }}
      </h3>

      <p v-if="item.course.description" class="text-sm text-zinc-600 dark:text-zinc-400 mb-2">
        {{ truncateDescription(item.course.description) }}
      </p>

      <div class="flex items-center gap-2 text-sm text-zinc-500 dark:text-zinc-400">
        <span v-if="item.course.training">{{ item.course.training.name }}</span>
      </div>
    </div>

    <div class="flex flex-col items-end justify-between">
      <button
        @click="$emit('remove', item.id)"
        class="text-zinc-400 hover:text-[var(--color-primary)] dark:hover:text-red-400 transition-colors"
        aria-label="Remover do carrinho"
      >
        <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path
            stroke-linecap="round"
            stroke-linejoin="round"
            stroke-width="2"
            d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
          />
        </svg>
      </button>

      <div class="text-right">
        <div class="font-bold text-lg text-zinc-900 dark:text-white">
          R$ {{ formatPrice(item.course.price) }}
        </div>

        <div class="flex items-center gap-2 mt-2">
          <button
            @click="decreaseQuantity"
            class="w-7 h-7 flex items-center justify-center bg-zinc-200 dark:bg-zinc-600 hover:bg-zinc-300 dark:hover:bg-zinc-500 rounded transition-colors"
            :disabled="item.quantity <= 1"
          >
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M20 12H4" />
            </svg>
          </button>

          <span class="w-8 text-center font-medium text-zinc-900 dark:text-white">
            {{ item.quantity }}
          </span>

          <button
            @click="increaseQuantity"
            class="w-7 h-7 flex items-center justify-center bg-zinc-200 dark:bg-zinc-600 hover:bg-zinc-300 dark:hover:bg-zinc-500 rounded transition-colors"
          >
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M12 4v16m8-8H4"
              />
            </svg>
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { formatPrice } from '@/lib/utils'
import CourseCover from '@/components/common/CourseCover.vue'

const props = defineProps({
  item: {
    type: Object,
    required: true,
  },
})

const emit = defineEmits(['remove', 'update-quantity'])

const truncateDescription = (text) => {
  if (!text) return ''
  return text.length > 100 ? text.substring(0, 100) + '...' : text
}

const increaseQuantity = () => {
  emit('update-quantity', props.item.id, props.item.quantity + 1)
}

const decreaseQuantity = () => {
  if (props.item.quantity > 1) {
    emit('update-quantity', props.item.id, props.item.quantity - 1)
  }
}
</script>
