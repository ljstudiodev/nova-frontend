<template>
  <div class="tenant-card" @click="$emit('click', tenant)">
    <div
      class="h-24 relative overflow-hidden"
      :style="{
        background: tenant.dominant_color,
      }"
    >
      <div class="absolute inset-0 bg-black/10"></div>

      <div class="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2">
        <div
          v-if="tenant.logo && !logoError"
          class="w-16 h-16 rounded-lg bg-white dark:bg-zinc-600 shadow-lg flex items-center justify-center p-2 border-2 border-white/50"
        >
          <BlobImg
            :stored="tenant.logo"
            :origin-id="tenant.id"
            origin="tenants"
            input-alias="logo"
            alt="Logo"
            class="w-full h-full object-contain"
            @error="logoError = true"
          />
        </div>
        <div
          v-else
          class="w-16 h-16 rounded-lg bg-white dark:bg-zinc-800 shadow-lg flex items-center justify-center border-2 border-white/50"
        >
          <svg class="w-8 h-8 text-zinc-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"
            />
          </svg>
        </div>
      </div>

      <div class="absolute top-2 right-2">
        <span
          class="inline-flex items-center px-2 py-1 rounded-md text-xs font-mono font-medium bg-white/90 dark:bg-zinc-800/90 text-zinc-700 dark:text-zinc-300 backdrop-blur-sm"
        >
          #{{ tenant.id }}
        </span>
      </div>
    </div>

    <div class="p-4 space-y-3">
      <div class="text-center">
        <h3 class="text-lg font-bold text-zinc-900 dark:text-zinc-50 truncate">
          {{ tenant.name }}
        </h3>
      </div>

      <div class="grid grid-cols-2 gap-3 pt-2 border-t border-zinc-200 dark:border-zinc-600">
        <div class="flex flex-col items-center">
          <span class="text-xs text-zinc-500 dark:text-zinc-400 mb-1">Ícone</span>
          <div
            v-if="tenant.icon && !iconError"
            class="w-10 h-10 rounded-lg overflow-hidden bg-zinc-100 dark:bg-zinc-600 flex items-center justify-center border border-zinc-200 dark:border-zinc-500"
          >
            <BlobImg
              :stored="tenant.icon"
              :origin-id="tenant.id"
              origin="tenants"
              input-alias="icon"
              alt="Ícone"
              class="w-full h-full object-contain p-1"
              @error="iconError = true"
            />
          </div>
          <div
            v-else
            class="w-10 h-10 rounded-lg bg-zinc-100 dark:bg-zinc-600 flex items-center justify-center border border-zinc-200 dark:border-zinc-500"
          >
            <span class="text-xs text-zinc-400">N/A</span>
          </div>
        </div>

        <div class="flex flex-col items-center">
          <span class="text-xs text-zinc-500 dark:text-zinc-400 mb-1">Cores</span>
          <div class="flex gap-1.5">
            <div
              v-if="tenant.dominant_color"
              class="w-6 h-6 rounded-md border-2 border-zinc-300 dark:border-zinc-500 shadow-sm"
              :style="{ backgroundColor: tenant.dominant_color }"
              :title="`Dominante: ${tenant.dominant_color}`"
            ></div>
            <div
              v-if="tenant.secondary_color"
              class="w-6 h-6 rounded-md border-2 border-zinc-300 dark:border-zinc-500 shadow-sm"
              :style="{ backgroundColor: tenant.secondary_color }"
              :title="`Secundária: ${tenant.secondary_color}`"
            ></div>
            <span
              v-if="!tenant.dominant_color && !tenant.secondary_color"
              class="text-xs text-zinc-400"
            >
              N/A
            </span>
          </div>
        </div>
      </div>

      <div class="flex gap-2 pt-2">
        <button @click.stop="$emit('edit', tenant)" class="edit-button">
          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
            />
          </svg>
          Editar
        </button>
        <button @click.stop="$emit('delete', tenant)" class="delete-button">
          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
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
import BlobImg from '@/components/common/BlobImg.vue'
import { ref } from 'vue'
import { useTenantColors } from '@/composables/useTenantColors'

const { primaryColor } = useTenantColors()

const logoError = ref(false)
const iconError = ref(false)

const props = defineProps({
  tenant: {
    type: Object,
    required: true,
  },
})

defineEmits(['click', 'edit', 'delete'])
</script>

<style scoped>
.tenant-card {
  position: relative;
  background-color: white;
  border: 2px solid rgb(228, 228, 231);
  border-radius: 0.75rem;
  overflow: hidden;
  box-shadow: 0 1px 2px 0 rgb(0 0 0 / 0.05);
  cursor: pointer;
  transition: all 0.2s;
}

.tenant-card:hover {
  border-color: v-bind('primaryColor');
  box-shadow:
    0 10px 15px -3px rgb(0 0 0 / 0.1),
    0 4px 6px -4px rgb(0 0 0 / 0.1);
}

.dark .tenant-card {
  background-color: rgb(63, 63, 70);
  border-color: rgb(82, 82, 91);
}

.dark .tenant-card:hover {
  border-color: v-bind('primaryColor');
}

.edit-button {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  padding: 0.5rem 0.75rem;
  background-color: rgb(244, 244, 245);
  color: rgb(63, 63, 70);
  border-radius: 0.5rem;
  font-size: 0.875rem;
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
  padding: 0.5rem 0.75rem;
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
