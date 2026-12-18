<template>
  <article class="newsletter-card group" :class="{ 'is-readonly': readonly }" @click="!readonly && $emit('edit')">
    <!-- Image panel -->
    <div class="card-image-panel flex-shrink-0">
      <BlobImg
        v-if="newsletter.media_path && !imageError"
        :stored="newsletter.media_path"
        :origin-id="newsletter.id"
        origin="newsletters"
        input-alias="media"
        :alt="newsletter.title"
        class="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
        @error="imageError = true"
      />
      <div v-else class="placeholder-bg w-full h-full flex items-center justify-center">
        <svg class="w-12 h-12 text-white/40" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"
            d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
        </svg>
      </div>
    </div>

    <!-- Content panel -->
    <div class="flex flex-col flex-1 min-w-0 p-6 gap-3">
      <!-- Meta row -->
      <div class="flex items-center justify-between gap-3 flex-wrap">
        <div class="flex items-center gap-2">
          <div class="author-avatar flex-shrink-0">
            {{ getInitials(newsletter.user?.name) }}
          </div>
          <span class="text-sm font-medium text-zinc-700 dark:text-zinc-300 truncate max-w-[180px]">
            {{ newsletter.user?.name || '—' }}
          </span>
        </div>
        <span class="text-xs text-zinc-400 dark:text-zinc-500 whitespace-nowrap flex-shrink-0">
          {{ formatDate(newsletter.created_at) }}
        </span>
      </div>

      <BaseBadge
        v-if="showStatus"
        class="self-start"
        size="sm"
        :variant="isInactive ? 'default' : 'success'"
        :text="isInactive ? t('newsletters_manage.inactive') : t('newsletters_manage.active')"
      />

      <!-- Title -->
      <h3 class="text-lg font-bold leading-snug text-zinc-900 dark:text-zinc-50 line-clamp-2">
        {{ newsletter.title }}
      </h3>

      <!-- Excerpt -->
      <p class="text-sm text-zinc-500 dark:text-zinc-400 leading-relaxed line-clamp-3 flex-1">
        {{ newsletter.content }}
      </p>

      <!-- Actions -->
      <div v-if="!readonly" class="flex items-center gap-2 pt-3 border-t border-zinc-100 dark:border-zinc-700 mt-auto">
        <button
          class="edit-btn flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-sm font-medium transition-all"
          @click.stop="$emit('edit')"
        >
          <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
              d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
          </svg>
          {{ t('newsletters_manage.edit') }}
        </button>

        <button
          class="delete-btn flex items-center justify-center p-2 rounded-lg transition-all"
          @click.stop="$emit('delete')"
          :title="t('newsletters_manage.delete')"
        >
          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
              d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
          </svg>
        </button>
      </div>
    </div>
  </article>
</template>

<script setup>
import BlobImg from '@/components/common/BlobImg.vue'
import { BaseBadge } from '@/components/badges'
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useTenantColors } from '@/composables/useTenantColors'
import { getInitials, formatDate } from '@/lib/utils'

const { t } = useI18n()
const { primaryColor } = useTenantColors()

const props = defineProps({
  newsletter: { type: Object, required: true },
  /** Mostra o badge Ativa/Inativa (só na gestão; o leitor só vê newsletters ativas). */
  showStatus: { type: Boolean, default: false },
  /** Só leitura (perfil público): sem editar/excluir. */
  readonly: { type: Boolean, default: false },
})

defineEmits(['edit', 'delete'])

const imageError = ref(false)

// Newsletter sem o campo (backend antigo) conta como ativa.
const isInactive = computed(() => props.newsletter.is_active === false || props.newsletter.is_active === 0)
</script>

<style scoped>
.newsletter-card.is-readonly {
  cursor: default;
}

.newsletter-card {
  display: flex;
  flex-direction: row;
  background-color: white;
  border: 1.5px solid rgb(228, 228, 231);
  border-radius: 1rem;
  overflow: hidden;
  box-shadow: 0 1px 3px 0 rgb(0 0 0 / 0.06);
  cursor: pointer;
  transition: box-shadow 0.25s, border-color 0.25s, transform 0.2s;
  min-height: 200px;
}

.newsletter-card:hover {
  border-color: v-bind('primaryColor');
  box-shadow:
    0 8px 24px -4px rgb(0 0 0 / 0.12),
    0 0 0 1px v-bind('primaryColor + "30"');
  transform: translateY(-1px);
}

.dark .newsletter-card {
  background-color: rgb(39, 39, 42);
  border-color: rgb(63, 63, 70);
}

.dark .newsletter-card:hover {
  border-color: v-bind('primaryColor');
}

/* Image panel */
.card-image-panel {
  width: 220px;
  min-width: 220px;
  position: relative;
  overflow: hidden;
  background-color: rgb(244, 244, 245);
}

.dark .card-image-panel {
  background-color: rgb(63, 63, 70);
}

.placeholder-bg {
  background: linear-gradient(
    135deg,
    v-bind('primaryColor + "CC"') 0%,
    v-bind('primaryColor + "80"') 100%
  );
}

/* Author avatar */
.author-avatar {
  width: 28px;
  height: 28px;
  border-radius: 50%;
  background-color: v-bind('primaryColor + "20"');
  color: v-bind('primaryColor');
  font-size: 0.625rem;
  font-weight: 700;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

/* Edit button */
.edit-btn {
  background-color: rgb(244, 244, 245);
  color: rgb(63, 63, 70);
}

.edit-btn:hover {
  background-color: v-bind('primaryColor + "15"');
  color: v-bind('primaryColor');
}

.dark .edit-btn {
  background-color: rgb(63, 63, 70);
  color: rgb(212, 212, 216);
}

.dark .edit-btn:hover {
  background-color: v-bind('primaryColor + "20"');
  color: v-bind('primaryColor');
}

/* Delete button */
.delete-btn {
  color: rgb(161, 161, 170);
  background-color: transparent;
}

.delete-btn:hover {
  color: rgb(239, 68, 68);
  background-color: rgb(254, 242, 242);
}

.dark .delete-btn {
  color: rgb(113, 113, 122);
}

.dark .delete-btn:hover {
  color: rgb(252, 165, 165);
  background-color: rgb(69, 10, 10);
}
</style>
