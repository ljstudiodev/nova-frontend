<template>
  <div
    class="group relative bg-white dark:bg-zinc-700 rounded-xl shadow-md dark:shadow-lg hover:shadow-xl dark:hover:shadow-xl transition-all duration-300 overflow-hidden transform hover:-translate-y-1 flex flex-col border border-zinc-200 dark:border-zinc-600 cursor-pointer"
    @click="$emit('view-details')"
  >
    <div class="relative h-40 overflow-hidden flex-shrink-0 bg-zinc-100 dark:bg-zinc-500 p-6">
      <BlobImg
        v-if="training.entity?.logo && !logoError"
        :stored="training.entity.logo"
        :origin-id="training.entity.id"
        origin="entities"
        input-alias="logo"
        :alt="training.entity.name"
        class="w-full h-full object-contain group-hover:scale-110 transition-transform duration-300"
        @error="logoError = true"
      />
      <div v-else-if="logoError" class="absolute inset-0 flex items-center justify-center">
        <PhBuilding class="w-16 h-16 text-zinc-300 dark:text-zinc-500" weight="duotone" />
      </div>
      <div
        v-else
        class="w-full h-full flex items-center justify-center text-zinc-400 dark:text-zinc-500 text-5xl font-bold"
      >
        {{ getInitials(training.entity?.name || training.name) }}
      </div>

      <div
        class="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-10 transition-all duration-300"
      ></div>
    </div>

    <div class="p-5 flex flex-col flex-grow bg-white dark:bg-zinc-700">
      <h3 class="text-lg font-bold text-zinc-900 dark:text-zinc-50 mb-3 line-clamp-2 min-h-[1rem]">
        {{ training.name }}
      </h3>

      <div class="space-y-2 mb-4">
        <div
          v-if="training.entity"
          class="flex items-center gap-2 text-sm text-zinc-600 dark:text-zinc-300 mb-8"
        >
          <svg class="w-4 h-4 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"
            />
          </svg>
          <span class="truncate">{{ training.entity.name }}</span>
        </div>

        <div class="mb-3">
          <span
            class="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300"
          >
            {{ props.getTrainingTypeLabel(training.training_type) }}
          </span>
        </div>

        <div
          v-if="training.training_dependency_id"
          class="flex items-center gap-2 text-sm text-amber-600 dark:text-amber-400"
        >
          <svg class="w-4 h-4 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
            />
          </svg>
          <span class="text-xs font-medium">Possui dependência</span>
        </div>
      </div>

      <div class="flex-grow"></div>

      <div
        class="flex items-center justify-end gap-2 pt-4 border-t border-zinc-200 dark:border-zinc-600 mt-auto"
      >
        <button
          class="inline-flex items-center justify-center p-2 text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/30 rounded-lg transition-all"
          @click.stop="$emit('edit')"
          title="Editar"
        >
          <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
            />
          </svg>
        </button>

        <button
          class="inline-flex items-center justify-center p-2 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/30 rounded-lg transition-all"
          @click.stop="$emit('delete')"
          title="Excluir"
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
      </div>
    </div>

    <div
      class="absolute inset-0 rounded-xl border-2 border-transparent group-hover:border-zinc-400 dark:group-hover:border-zinc-600 transition-colors duration-300 pointer-events-none"
    ></div>
  </div>
</template>

<script setup>
import BlobImg from '@/components/common/BlobImg.vue'
import { ref, defineProps, defineEmits } from 'vue'
import { PhBuilding } from '@phosphor-icons/vue'
import { getInitials } from '@/lib/utils'

const logoError = ref(false)

const props = defineProps({
  training: {
    type: Object,
    required: true,
  },
  getTrainingTypeLabel: {
    type: Function,
    required: false,
    default: (type) => type,
  },
})

defineEmits(['view-details', 'edit', 'delete'])

</script>

<style scoped>
.line-clamp-2 {
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
</style>
