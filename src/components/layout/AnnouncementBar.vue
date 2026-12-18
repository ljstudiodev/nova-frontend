<template>
  <div
    v-if="!authStore.isAuthenticated && isVisible"
    class="relative w-full bg-zinc-900 text-white"
  >
    <div
      class="max-w-[1340px] mx-auto px-10 sm:px-12 py-2 flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-center text-xs sm:text-sm"
    >
      <span class="font-bold whitespace-nowrap bg-red-600 rounded px-2 py-0.5">
        {{ t('promo_bar.ends_in') }} {{ formattedCountdown }}
      </span>
      <span class="text-zinc-300">{{ t('promo_bar.title') }}</span>
      <span class="hidden sm:inline text-zinc-600">|</span>
      <span class="text-zinc-300">{{ t('promo_bar.offer') }}</span>
      <RouterLink
        to="/courses"
        class="font-semibold text-white bg-red-600 hover:bg-red-700 rounded px-2.5 py-0.5 transition-colors whitespace-nowrap"
      >
        {{ t('promo_bar.cta') }}
      </RouterLink>
      <span class="text-zinc-300">
        {{ t('promo_bar.or') }}
        <RouterLink
          to="/people/plans"
          class="text-red-400 underline underline-offset-2 hover:text-red-300 transition-colors"
        >
          {{ t('promo_bar.subscription_link') }}
        </RouterLink>.
      </span>
    </div>

    <button
      type="button"
      @click="dismiss"
      class="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-md text-zinc-400 hover:text-white hover:bg-white/10 transition-colors"
      :aria-label="t('promo_bar.close')"
    >
      <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
      </svg>
    </button>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { RouterLink } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { useAuthStore } from '@/stores/auth.store'

const { t } = useI18n()
const authStore = useAuthStore()

const DISMISS_KEY = 'promo_bar_dismissed'

const isVisible = ref(true)
try {
  isVisible.value = sessionStorage.getItem(DISMISS_KEY) !== '1'
} catch {
  // sessionStorage unavailable — just show the bar every load
}

function dismiss() {
  isVisible.value = false
  try {
    sessionStorage.setItem(DISMISS_KEY, '1')
  } catch {
    // nothing to persist to — dismiss still holds for this render
  }
}

// ── Countdown ────────────────────────────────────────────────────────────
// Illustrative only, same as the reference banner this mirrors — resets to
// ~4h26m on every load rather than counting down to a real, backend-driven
// promotion end date (there's no such promotion/business rule to wire up
// yet). Swap `endsAt` for a real deadline once one exists.
const endsAt = new Date(Date.now() + (4 * 60 + 26) * 60 * 1000)
const remainingMs = ref(endsAt - Date.now())
let intervalId = null

const formattedCountdown = computed(() => {
  const totalSeconds = Math.max(0, Math.floor(remainingMs.value / 1000))
  const h = Math.floor(totalSeconds / 3600)
  const m = Math.floor((totalSeconds % 3600) / 60)
  const s = totalSeconds % 60
  return `${h}h ${String(m).padStart(2, '0')}m ${String(s).padStart(2, '0')}s`
})

onMounted(() => {
  intervalId = setInterval(() => {
    remainingMs.value = Math.max(0, endsAt - Date.now())
  }, 1000)
})

onUnmounted(() => {
  if (intervalId) clearInterval(intervalId)
})
</script>
