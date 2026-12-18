<template>
  <div class="user-card" @click="$emit('click', user)">
    <div class="p-4 flex flex-col items-center text-center gap-3">
      <div class="relative">
        <div
          v-if="user.avatar || user.photo"
          class="w-14 h-14 rounded-full overflow-hidden border-2 border-zinc-200 dark:border-zinc-600 shadow-sm"
        >
          <img
            :src="user.avatar || user.photo"
            :alt="user.name"
            class="w-full h-full object-cover"
          />
        </div>
        <div
          v-else
          class="w-14 h-14 rounded-full flex items-center justify-center text-white text-xl font-bold shadow-sm"
          :style="{ backgroundColor: primaryColor }"
        >
          {{ initials }}
        </div>

        <span
          class="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full border-2 border-white dark:border-zinc-700"
          :class="user.is_active !== false ? 'bg-green-500' : 'bg-zinc-400'"
        ></span>
      </div>

      <div class="w-full min-w-0">
        <h3 class="text-sm font-semibold text-zinc-900 dark:text-zinc-50 truncate">
          {{ user.name }}
        </h3>
        <p class="text-xs text-zinc-500 dark:text-zinc-400 truncate mt-0.5">
          {{ user.email }}
        </p>
        <span
          class="inline-flex items-center mt-2 px-2 py-0.5 rounded-full text-xs font-medium"
          :class="roleBadgeClass"
        >
          {{ user.roles?.[0]?.name || 'Usuário' }}
        </span>
      </div>

      <!-- Campos extras -->
      <div
        v-if="user.professional_register || user.voucher || user.is_contact_public !== undefined"
        class="w-full space-y-1.5 pt-2 border-t border-zinc-100 dark:border-zinc-600"
      >
        <div v-if="user.professional_register" class="flex items-center gap-1.5 text-xs text-zinc-500 dark:text-zinc-400">
          <svg class="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 6H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V8a2 2 0 00-2-2h-5m-4 0V5a2 2 0 114 0v1m-4 0a2 2 0 104 0" />
          </svg>
          <span class="font-mono truncate">{{ user.professional_register }}</span>
        </div>

        <div v-if="user.voucher" class="flex items-center gap-1.5 text-xs text-zinc-500 dark:text-zinc-400">
          <svg class="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
          </svg>
          <span class="font-mono truncate">{{ user.voucher }}</span>
        </div>

        <div v-if="user.is_contact_public !== undefined && user.is_contact_public !== null" class="flex items-center gap-1.5 text-xs"
          :class="user.is_contact_public ? 'text-blue-500 dark:text-blue-400' : 'text-zinc-400 dark:text-zinc-500'"
        >
          <svg class="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3.055 11H5a2 2 0 012 2v1a2 2 0 002 2 2 2 0 012 2v2.945M8 3.935V5.5A2.5 2.5 0 0010.5 8h.5a2 2 0 012 2 2 2 0 104 0 2 2 0 012-2h1.064" />
          </svg>
          <span>{{ user.is_contact_public ? 'Contato público' : 'Contato privado' }}</span>
        </div>
      </div>
    </div>

    <div
      v-if="manageable"
      class="px-3 pb-3 flex gap-2 border-t border-zinc-100 dark:border-zinc-600 pt-3"
      data-testid="user-card-actions"
    >
      <button @click.stop="$emit('edit', user)" class="edit-button">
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
      <button @click.stop="$emit('delete', user)" class="delete-button">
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
</template>

<script setup>
import { computed } from 'vue'
import { useTenantColors } from '@/composables/useTenantColors'

const { primaryColor } = useTenantColors()

const props = defineProps({
  user: {
    type: Object,
    required: true,
  },
  /** Whether the logged-in user may edit/delete this user (hides the actions otherwise). */
  manageable: {
    type: Boolean,
    default: true,
  },
})

defineEmits(['click', 'edit', 'delete'])

const initials = computed(() => {
  if (!props.user.name) return '?'
  return props.user.name
    .split(' ')
    .slice(0, 2)
    .map((n) => n[0])
    .join('')
    .toUpperCase()
})

const roleBadgeClass = computed(() => {
  const role = (props.user.roles?.[0]?.name || '').toLowerCase()
  if (role === 'admin') return 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300'
  if (role === 'developer') return 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300'
  if (role === 'trainer') return 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300'
  if (role === 'student') return 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300'
  if (role === 'manager') return 'bg-cyan-100 text-cyan-700 dark:bg-cyan-900/30 dark:text-cyan-300'
  if (role === 'director') return 'bg-rose-100 text-rose-700 dark:bg-rose-900/30 dark:text-rose-300'
  return 'bg-zinc-100 text-zinc-600 dark:bg-zinc-700 dark:text-zinc-300'
})
</script>

<style scoped>
.user-card {
  background-color: white;
  border: 2px solid rgb(228, 228, 231);
  border-radius: 0.75rem;
  overflow: hidden;
  box-shadow: 0 1px 2px 0 rgb(0 0 0 / 0.05);
  cursor: pointer;
  transition: all 0.2s;
}

.user-card:hover {
  border-color: v-bind('primaryColor');
  box-shadow:
    0 10px 15px -3px rgb(0 0 0 / 0.1),
    0 4px 6px -4px rgb(0 0 0 / 0.1);
}

.dark .user-card {
  background-color: rgb(63, 63, 70);
  border-color: rgb(82, 82, 91);
}

.dark .user-card:hover {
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
