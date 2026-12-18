<template>
  <Teleport to="body">
    <Transition name="achievement-toast">
      <div
        v-if="count > 0"
        key="grouped"
        class="fixed top-6 right-6 z-[100] flex items-center gap-3 bg-zinc-900 border border-zinc-700 rounded-full shadow-2xl shadow-black/40 py-3 pl-5 pr-3 max-w-sm cursor-pointer"
        role="status"
        data-testid="grouped-toast"
        @click="$emit('open')"
      >
        <div class="min-w-0">
          <p class="text-sm font-semibold text-zinc-100">{{ t('achievements.new_many', { count }) }}</p>
          <p class="text-xs font-semibold uppercase tracking-wide text-zinc-400">{{ t('achievements.view_all') }}</p>
        </div>
        <button
          type="button"
          class="flex-shrink-0 w-7 h-7 rounded-full text-zinc-400 hover:text-zinc-100 hover:bg-zinc-700 transition"
          data-testid="grouped-close"
          :aria-label="t('achievements.close')"
          @click.stop="$emit('close')"
        >
          ×
        </button>
      </div>
      <div
        v-else-if="badge"
        key="single"
        class="fixed top-6 right-6 z-[100] flex items-center gap-3 bg-zinc-900 border border-zinc-700 rounded-full shadow-2xl shadow-black/40 py-2 pl-2 pr-7 max-w-sm cursor-pointer"
        role="status"
        @click="$emit('close')"
      >
        <AchievementBadge
          :icon-key="badge.icon_key"
          :level="badge.level"
          :background-color="badge.background_color"
          :size="48"
          animate-entrance
        />
        <div class="min-w-0">
          <p class="text-xs font-semibold uppercase tracking-wide" :style="{ color: levelHexColor(badge.level) }">
            {{ t('achievements.unlocked') }}
          </p>
          <p class="text-sm font-semibold text-zinc-100 truncate">{{ badge.name }}</p>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup>
import { watch, onUnmounted } from 'vue'
import { useI18n } from 'vue-i18n'
import { levelHexColor } from '@/lib/achievementLevels'
import AchievementBadge from './AchievementBadge.vue'

/**
 * AchievementUnlockedToast — compact global notification for a newly unlocked
 * achievement. Unlike the full-screen celebration modal in AchievementsView
 * (which only fires while already on /achievements), this is meant to be
 * mounted once at the app shell level (DefaultLayout) so it can pop up from any
 * screen. `useAchievementNotifier` decides when there is a new achievement and
 * feeds one at a time; closing it (X, click or timeout) marks it as seen.
 */
const props = defineProps({
  /** The badge to celebrate, or null/undefined to hide the toast. */
  badge: { type: Object, default: null },
  /**
   * Quantas conquistas novas o aviso agrupado resume. Com `count > 0` o toast mostra "Você tem N conquistas
   * novas" (clicar emite `open`, o × emite `close`) e ignora `badge`.
   */
  count: { type: Number, default: 0 },
  /** Auto-dismiss delay in ms. Set to 0 to disable auto-dismiss. */
  duration: { type: Number, default: 5000 },
})

const emit = defineEmits(['close', 'open'])

const { t } = useI18n()

let timer = null

watch(
  () => [props.badge, props.count],
  ([badge, count]) => {
    clearTimeout(timer)
    if ((badge || count > 0) && props.duration > 0) {
      timer = setTimeout(() => emit('close'), props.duration)
    }
  },
)

onUnmounted(() => clearTimeout(timer))
</script>

<style scoped>
.achievement-toast-enter-active,
.achievement-toast-leave-active {
  transition: all 0.25s ease;
}

.achievement-toast-enter-from,
.achievement-toast-leave-to {
  opacity: 0;
  transform: translateY(-12px);
}
</style>
