<template>
  <div class="entity-card" @click="$emit('edit')">
    <div
      class="h-32 relative overflow-hidden"
      :style="{
        background: entity.dominant_color || '#f3f4f6',
      }"
    >
      <div class="absolute inset-0 bg-black/5"></div>

      <div class="relative h-full flex items-center justify-center p-6">
        <!-- Logo carregou com sucesso -->
        <div
          v-if="logoUrl && !logoError"
          class="w-20 h-20 rounded-lg bg-white dark:bg-zinc-600 shadow-lg flex items-center justify-center p-2.5 border-2 border-white/50"
        >
          <img
            :src="logoUrl"
            :alt="entity.name"
            class="w-full h-full object-contain"
            @error="logoError = true"
          />
        </div>
        <!-- Logo existia mas falhou (404 / erro) -->
        <div
          v-else-if="logoError || logoFailed"
          class="w-20 h-20 rounded-lg bg-white dark:bg-zinc-600 shadow-lg flex items-center justify-center border-2 border-white/50"
        >
          <PhBuilding class="w-9 h-9 text-zinc-400 dark:text-zinc-500" weight="duotone" />
        </div>
        <!-- Sem logo configurado -->
        <div
          v-else
          class="w-20 h-20 rounded-lg bg-white dark:bg-zinc-600 shadow-lg flex items-center justify-center border-2 border-white/50"
        >
          <div
            class="text-3xl font-black opacity-70"
            :style="{ color: entity.dominant_color || '#9ca3af' }"
          >
            {{ getInitials(entity.name) }}
          </div>
        </div>
      </div>
    </div>

    <div class="p-3 space-y-2.5">
      <div class="text-center">
        <h3
          class="text-base font-bold text-zinc-900 dark:text-zinc-50 truncate"
          :title="entity.name"
        >
          {{ entity.name }}
        </h3>
      </div>

      <div
        class="flex items-center justify-center gap-2 pt-1.5 border-t border-zinc-200 dark:border-zinc-600"
      >
        <div
          v-if="entity.dominant_color"
          class="w-7 h-7 rounded-lg border-2 border-zinc-300 dark:border-zinc-500 shadow-sm"
          :style="{ backgroundColor: entity.dominant_color }"
          :title="`Dominante: ${entity.dominant_color}`"
        ></div>
        <div
          v-if="entity.secondary_color"
          class="w-7 h-7 rounded-lg border-2 border-zinc-300 dark:border-zinc-500 shadow-sm"
          :style="{ backgroundColor: entity.secondary_color }"
          :title="`Secundária: ${entity.secondary_color}`"
        ></div>
      </div>

      <div class="flex gap-2 pt-1.5">
        <button @click.stop="$emit('edit')" class="edit-button" title="Editar">
          <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
            />
          </svg>
          Editar
        </button>
        <button @click.stop="$emit('delete')" class="delete-button" title="Excluir">
          <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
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
import { ref, defineProps, defineEmits } from 'vue'
import { PhBuilding } from '@phosphor-icons/vue'
import { useTenantColors } from '@/composables/useTenantColors'
import { getInitials } from '@/lib/utils'
import { useBlobImage } from '@/composables/useBlobImage'

const { primaryColor } = useTenantColors()

const logoError = ref(false)

const props = defineProps({
  entity: {
    type: Object,
    required: true,
  },
})

defineEmits(['edit', 'delete'])

const getImageUrl = (path) => {
  if (!path) return ''
  if (path.startsWith('http')) return path
  if (path.startsWith('/storage/')) return `${import.meta.env.VITE_API_URL}${path}`
  return path
}

// Logo gravada pelo webhook do Azure não é uma URL carregável: pede a URL de leitura ao backend
const { url: logoUrl, failed: logoFailed } = useBlobImage({
  stored: () => props.entity.logo,
  originId: () => props.entity.id,
  origin: 'entities',
  inputAlias: 'logo',
  fallback: getImageUrl,
})

const getContrastColor = (backgroundColor) => {
  if (!backgroundColor || !backgroundColor.startsWith('#')) return '#ffffff'

  const hex = backgroundColor.replace('#', '')
  const r = parseInt(hex.substr(0, 2), 16)
  const g = parseInt(hex.substr(2, 2), 16)
  const b = parseInt(hex.substr(4, 2), 16)

  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255

  return luminance > 0.5 ? '#000000' : '#ffffff'
}

</script>

<style scoped>
.entity-card {
  position: relative;
  background-color: white;
  border: 2px solid rgb(228, 228, 231);
  border-radius: 0.75rem;
  overflow: hidden;
  box-shadow: 0 1px 2px 0 rgb(0 0 0 / 0.05);
  cursor: pointer;
  transition: all 0.2s;
}

.entity-card:hover {
  border-color: v-bind('primaryColor');
  box-shadow:
    0 10px 15px -3px rgb(0 0 0 / 0.1),
    0 4px 6px -4px rgb(0 0 0 / 0.1);
}

.dark .entity-card {
  background-color: rgb(63, 63, 70);
  border-color: rgb(82, 82, 91);
}

.dark .entity-card:hover {
  border-color: v-bind('primaryColor');
}

.edit-button {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.25rem;
  padding: 0.375rem 0.5rem;
  background-color: rgb(244, 244, 245);
  color: rgb(63, 63, 70);
  border-radius: 0.5rem;
  font-size: 0.75rem;
  font-weight: 500;
  transition: all 0.2s;
}

.edit-button:hover {
  background-color: rgb(228, 228, 231);
}

.dark .edit-button {
  background-color: rgb(82, 82, 91);
  color: rgb(228, 228, 231);
}

.dark .edit-button:hover {
  background-color: rgb(113, 113, 122);
}

.delete-button {
  padding: 0.375rem 0.5rem;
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
</style>
