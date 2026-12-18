<template>
  <div class="max-w-full mx-auto px-2 pb-2 min-h-screen">
    <PageHeader
      :title="t('achievements.title')"
      :subtitle="t('achievements.subtitle')"
      :show-breadcrumbs="true"
      :show-button="false"
    >
      <template #actions>
        <div
          class="flex-shrink-0 bg-white/15 border border-white/30 rounded-xl px-5 py-3 text-center"
          data-testid="earned-count"
        >
          <p class="text-2xl font-bold text-white">{{ earnedCount }}</p>
          <p class="text-xs text-white/70 mt-0.5">{{ t('achievements.stat_earned') }}</p>
        </div>
      </template>
    </PageHeader>

    <div class="max-w-5xl mx-auto px-4 pt-6 pb-10">
      <!-- Loading -->
      <div v-if="loading" class="flex justify-center py-16">
        <div class="animate-spin rounded-full h-8 w-8 border-b-2" :style="{ borderColor: primaryColor }"></div>
      </div>

      <AlertBox v-else-if="error" variant="error" :message="error" />

      <!-- Family grid -->
      <div v-else class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
      <div
        v-for="family in families"
        :key="family.familyKey"
        class="group relative bg-white dark:bg-zinc-800 border-2 rounded-xl p-4 flex flex-col items-center text-center transition-all"
        :class="family.highestEarned
          ? 'border-zinc-200 dark:border-zinc-600 hover:shadow-md hover:-translate-y-0.5'
          : 'border-zinc-100 dark:border-zinc-700'"
      >
        <!-- Badge + level navigation arrows: browse Bronze→Platinum for this
             family regardless of what's actually been earned, so the admin's
             visual work on the locked tiers is discoverable too. Arrows sit
             fully outside the badge circle (not overlapping it) and only
             reveal themselves when the card is hovered. -->
        <div class="relative inline-flex mb-3">
          <button
            v-if="canGoPrevLevel(family)"
            type="button"
            class="level-nav-arrow absolute -left-7 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100"
            :aria-label="t('achievements.previous_level')"
            @click="goPrevLevel(family)"
          >
            <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M15 19l-7-7 7-7" />
            </svg>
          </button>

          <AchievementBadge
            :icon-key="viewedLevel(family).icon_key"
            :level="viewedLevel(family).level"
            :background-color="viewedLevel(family).background_color"
            :earned="viewedLevel(family).earned"
            :size="64"
          />

          <button
            v-if="canGoNextLevel(family)"
            type="button"
            class="level-nav-arrow absolute -right-7 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100"
            :aria-label="t('achievements.next_level')"
            @click="goNextLevel(family)"
          >
            <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M9 5l7 7-7 7" />
            </svg>
          </button>
        </div>

        <!-- Level pips -->
        <div class="flex items-center gap-1 mb-2">
          <span
            v-for="(level, index) in family.levels"
            :key="level.id"
            class="w-2 h-2 rounded-full transition-transform"
            :class="[!level.earned && 'bg-zinc-200 dark:bg-zinc-600', { 'scale-125': index === viewedLevelIndex(family) }]"
            :style="level.earned ? { backgroundColor: levelHexColor(level.level) } : {}"
          ></span>
        </div>

        <!-- Name -->
        <p class="text-sm font-semibold text-zinc-800 dark:text-zinc-200 leading-tight mb-1">
          {{ viewedLevel(family).name }}
        </p>
        <p class="text-xs text-zinc-500 dark:text-zinc-400 leading-snug mb-3">
          {{ viewedLevel(family).description }}
        </p>

        <!-- Progress towards the viewed level, or its earned date if already unlocked -->
        <div v-if="!viewedLevel(family).earned" class="w-full mt-auto">
          <AchievementProgress :criteria="viewedLevel(family).criteria" />
        </div>
        <div v-else class="mt-auto">
          <span class="text-xs text-zinc-400 dark:text-zinc-500">{{ formatDate(viewedLevel(family).earned_at) }}</span>
        </div>
      </div>
      </div>
    </div>

    <!-- Unlock celebration -->
    <Transition name="celebration">
      <div
        v-if="currentCelebration"
        class="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4"
      >
        <div class="bg-white dark:bg-zinc-800 rounded-2xl shadow-2xl max-w-sm w-full p-8 text-center">
          <AchievementBadge
            class="mx-auto mb-4"
            :icon-key="currentCelebration.icon_key"
            :level="currentCelebration.level"
            :background-color="currentCelebration.background_color"
            :size="96"
          />
          <p class="text-xs font-semibold uppercase tracking-wide mb-1" :style="{ color: primaryColor }">
            {{ t('achievements.unlocked') }}
          </p>
          <h3 class="text-xl font-bold text-zinc-900 dark:text-zinc-100 mb-1">{{ currentCelebration.name }}</h3>
          <p class="text-sm text-zinc-500 dark:text-zinc-400 mb-6">{{ currentCelebration.description }}</p>
          <button
            @click="dismissCelebration"
            class="w-full py-2.5 rounded-lg text-white font-medium text-sm transition"
            :style="{ background: primaryColor }"
          >
            {{ celebrationQueue.length > 1 ? t('achievements.next') : t('achievements.close') }}
          </button>
        </div>
      </div>
    </Transition>

  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useI18n } from 'vue-i18n'
import { useTenantColors } from '@/composables/useTenantColors'
import { useAchievements } from '@/composables/useAchievements'
import { useAuthStore } from '@/stores/auth.store'
import { PageHeader } from '@/components/headers'
import { AlertBox } from '@/components/feedback'
import { AchievementBadge, AchievementProgress } from '@/components/achievements'
import { levelHexColor } from '@/lib/achievementLevels'

const { t } = useI18n()
const { primaryColor } = useTenantColors()
const authStore = useAuthStore()

const { loading, error, families, earnedCount, newlyEarned, fetchCatalog, dismissNewAchievement } = useAchievements({ t })

const celebrationQueue = ref([])
const currentCelebration = computed(() => celebrationQueue.value[0] || null)

// ── Level navigation (arrows on each family card) ──
// Keyed by familyKey → the index into `family.levels` currently shown.
// Starts on the highest earned level (or Bronze if none earned yet) so
// browsing is opt-in, not a surprise on first load.
const viewedLevelIndexes = ref({})

const viewedLevelIndex = (family) => {
  if (family.familyKey in viewedLevelIndexes.value) return viewedLevelIndexes.value[family.familyKey]
  return family.highestEarned ? family.levels.indexOf(family.highestEarned) : 0
}

const viewedLevel = (family) => family.levels[viewedLevelIndex(family)]

const canGoPrevLevel = (family) => viewedLevelIndex(family) > 0
const canGoNextLevel = (family) => viewedLevelIndex(family) < family.levels.length - 1

const goPrevLevel = (family) => {
  const index = viewedLevelIndex(family)
  if (index > 0) viewedLevelIndexes.value = { ...viewedLevelIndexes.value, [family.familyKey]: index - 1 }
}

const goNextLevel = (family) => {
  const index = viewedLevelIndex(family)
  if (index < family.levels.length - 1) {
    viewedLevelIndexes.value = { ...viewedLevelIndexes.value, [family.familyKey]: index + 1 }
  }
}

const dismissCelebration = () => {
  const achievement = celebrationQueue.value.shift()
  if (achievement) dismissNewAchievement(achievement.id)
}

const formatDate = (dateStr) => {
  if (!dateStr) return ''
  return new Date(dateStr).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' })
}

onMounted(async () => {
  await fetchCatalog(authStore.user?.id)
  celebrationQueue.value = [...newlyEarned.value]
})
</script>

<style scoped>
.level-nav-arrow {
  @apply z-20 w-6 h-6 rounded-full bg-white dark:bg-zinc-700 border border-zinc-200 dark:border-zinc-600
         shadow flex items-center justify-center text-zinc-500 dark:text-zinc-300
         hover:text-zinc-800 dark:hover:text-zinc-100 hover:shadow-md transition-all;
}

.celebration-enter-active,
.celebration-leave-active {
  transition: opacity 0.2s ease;
}

.celebration-enter-from,
.celebration-leave-to {
  opacity: 0;
}
</style>
