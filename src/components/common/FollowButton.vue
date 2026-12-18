<template>
  <span
    v-if="locked"
    data-testid="follow-locked"
    class="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold rounded-full bg-zinc-100 dark:bg-zinc-800 text-zinc-500 dark:text-zinc-400"
    :title="t('follow.mandatory_hint')"
  >
    <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
      <path
        stroke-linecap="round"
        stroke-linejoin="round"
        stroke-width="2"
        d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
      />
    </svg>
    {{ t('follow.mandatory') }}
  </span>
  <button
    v-else
    type="button"
    data-testid="follow-btn"
    :disabled="loading"
    :aria-pressed="following"
    :title="following ? t('follow.unfollow') : undefined"
    class="follow-btn inline-flex items-center justify-center gap-1.5 px-4 py-2 text-sm font-semibold rounded-full whitespace-nowrap transition-all duration-150 active:scale-95 disabled:opacity-60 disabled:cursor-not-allowed"
    :class="following ? 'follow-btn-on' : 'follow-btn-off'"
    @click.stop="emit('toggle')"
  >
    <svg
      v-if="loading"
      class="w-4 h-4 animate-spin"
      fill="none"
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4" />
      <path
        class="opacity-75"
        fill="currentColor"
        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
      />
    </svg>
    <svg
      v-else-if="following"
      class="w-4 h-4"
      fill="none"
      stroke="currentColor"
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M5 13l4 4L19 7" />
    </svg>
    <svg v-else class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
      <path
        stroke-linecap="round"
        stroke-linejoin="round"
        stroke-width="2.5"
        d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z"
      />
    </svg>
    {{ label }}
  </button>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useTenantColors } from '@/composables/useTenantColors'

const props = defineProps({
  following: { type: Boolean, default: false },
  loading: { type: Boolean, default: false },
  /** Mandatory subscription: shown as a badge, cannot be toggled. */
  locked: { type: Boolean, default: false },
})
const emit = defineEmits(['toggle'])

const { t } = useI18n()
const { primaryColor } = useTenantColors()

const label = computed(() => {
  if (props.loading) return t('follow.loading')
  return props.following ? t('follow.following') : t('follow.follow')
})
</script>

<style scoped>
/* Seguir: pílula cheia na cor do tenant */
.follow-btn-off {
  color: white;
  background-color: v-bind('primaryColor');
  box-shadow: 0 1px 2px rgb(0 0 0 / 0.15);
}

.follow-btn-off:hover:not(:disabled) {
  filter: brightness(0.92);
  box-shadow: 0 2px 6px rgb(0 0 0 / 0.2);
}

/* Seguindo: pílula neutra, como o "Inscrito" do YouTube */
.follow-btn-on {
  color: #3f3f46;
  background-color: #e4e4e7;
}

.follow-btn-on:hover:not(:disabled) {
  background-color: #d4d4d8;
}

:is(.dark) .follow-btn-on {
  color: #fafafa;
  background-color: #52525b;
}

:is(.dark) .follow-btn-on:hover:not(:disabled) {
  background-color: #71717a;
}
</style>
