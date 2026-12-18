<template>
  <div class="training-card">
    <div class="training-header">
      <div class="absolute inset-0 bg-black/10"></div>
      <div class="absolute inset-0 flex items-center justify-center">
        <svg class="w-16 h-16 text-white/30" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path
            stroke-linecap="round"
            stroke-linejoin="round"
            stroke-width="1.5"
            d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01"
          />
        </svg>
      </div>

      <div class="absolute top-3 right-3">
        <span
          class="inline-flex items-center gap-1 px-3 py-1 bg-white/90 dark:bg-zinc-900/90 backdrop-blur-sm text-zinc-800 dark:text-zinc-100 text-xs font-semibold rounded-full"
        >
          <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"
            />
          </svg>
          {{ trail.courses?.length || 0 }}
        </span>
      </div>
    </div>

    <div class="p-5">
      <h3 class="training-title">
        {{ trail.name }}
      </h3>

      <p
        v-if="trail.description"
        class="text-sm text-zinc-600 dark:text-zinc-400 mb-4 line-clamp-2"
      >
        {{ trail.description }}
      </p>

      <div class="flex items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400 mb-4">
        <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path
            stroke-linecap="round"
            stroke-linejoin="round"
            stroke-width="2"
            d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
          />
        </svg>
        {{ formatDate(trail.created_at) }}
      </div>

      <div class="flex items-center gap-2">
        <button @click="$emit('view', trail)" class="view-button">Ver Detalhes</button>

        <button v-if="canManage" @click="$emit('edit', trail)" class="edit-button" title="Editar">
          <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
            />
          </svg>
        </button>

        <button v-if="canManage" @click="$emit('delete', trail)" class="delete-button" title="Deletar">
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
  </div>
</template>

<script setup>
import { useTenantColors } from '@/composables/useTenantColors'
import { formatDate } from '@/lib/utils'

const { primaryColor } = useTenantColors()

defineProps({
  trail: {
    type: Object,
    required: true,
  },
  canManage: {
    type: Boolean,
    default: true,
  },
})

defineEmits(['view', 'edit', 'delete'])

</script>

<style scoped>
.training-card {
  background-color: white;
  border: 1px solid rgb(228, 228, 231);
  border-radius: 0.5rem;
  overflow: hidden;
  box-shadow: 0 1px 2px 0 rgb(0 0 0 / 0.05);
  transition: all 0.3s;
}

.training-card:hover {
  border-color: v-bind('primaryColor');
  box-shadow:
    0 10px 15px -3px rgb(0 0 0 / 0.1),
    0 4px 6px -4px rgb(0 0 0 / 0.1);
}

.dark .training-card {
  background-color: rgb(39, 39, 42);
  border-color: rgb(63, 63, 70);
}

.dark .training-card:hover {
  border-color: v-bind('primaryColor');
}

.training-header {
  height: 8rem;
  background: linear-gradient(to bottom right, v-bind('primaryColor'), v-bind('primaryColor'));
  filter: brightness(1);
  position: relative;
  overflow: hidden;
}

.dark .training-header {
  filter: brightness(0.85);
}

.training-title {
  font-size: 1.125rem;
  font-weight: 600;
  color: rgb(24, 24, 27);
  margin-bottom: 0.5rem;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  transition: color 0.3s;
}

.training-card:hover .training-title {
  color: v-bind('primaryColor');
}

.dark .training-title {
  color: rgb(244, 244, 245);
}

.dark .training-card:hover .training-title {
  color: v-bind('primaryColor');
  filter: brightness(1.2);
}

.view-button {
  flex: 1;
  padding: 0.5rem 1rem;
  background-color: rgb(244, 244, 245);
  color: rgb(63, 63, 70);
  font-size: 0.875rem;
  font-weight: 500;
  border-radius: 0.5rem;
  transition: all 0.2s;
}

.view-button:hover {
  background-color: rgb(228, 228, 231);
}

.dark .view-button {
  background-color: rgb(63, 63, 70);
  color: rgb(244, 244, 245);
}

.dark .view-button:hover {
  background-color: rgb(82, 82, 91);
}

.edit-button {
  padding: 0.5rem;
  background-color: rgb(244, 244, 245);
  color: rgb(63, 63, 70);
  border-radius: 0.5rem;
  transition: all 0.2s;
}

.edit-button:hover {
  background-color: rgb(228, 228, 231);
}

.dark .edit-button {
  background-color: rgb(63, 63, 70);
  color: rgb(244, 244, 245);
}

.dark .edit-button:hover {
  background-color: rgb(82, 82, 91);
}

.delete-button {
  padding: 0.5rem;
  background-color: v-bind('primaryColor + "08"');
  color: v-bind('primaryColor');
  border-radius: 0.5rem;
  transition: all 0.2s;
}

.delete-button:hover {
  background-color: v-bind('primaryColor + "15"');
}

.dark .delete-button {
  background-color: v-bind('primaryColor + "15"');
  color: v-bind('primaryColor');
  filter: brightness(1.2);
}

.dark .delete-button:hover {
  background-color: v-bind('primaryColor + "25"');
}

.line-clamp-2 {
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
</style>
