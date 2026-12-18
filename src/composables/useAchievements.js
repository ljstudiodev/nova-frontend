import { ref, computed } from 'vue'
import { storeToRefs } from 'pinia'
import { useAchievementStore } from '@/stores/achievement.store'

const LEVEL_ORDER = ['BRONZE', 'SILVER', 'GOLD', 'PLATINUM']

/**
 * useAchievements — loads the full achievement catalog for a user and
 * groups the 4 level-variants of each achievement (family_key) into a
 * single card: highest level earned, progress towards the next one.
 *
 * Also surfaces any achievement flagged `is_new` (earned since the user's last
 * visit) so the view can trigger the unlock celebration modal/toast.
 */
export function useAchievements({ t = (key) => key } = {}) {
  const store = useAchievementStore()
  const { achievements } = storeToRefs(store)
  const loading = ref(false)
  const error = ref('')

  const fetchCatalog = async (userId) => {
    loading.value = true
    error.value = ''
    try {
      await store.fetchCatalog(userId)
      // A tela celebra as novas no modal; o aviso global não repete as mesmas.
      store.claimForModal(newlyEarned.value.map((a) => a.id))
    } catch {
      error.value = t('achievements.error_load')
    } finally {
      loading.value = false
    }
  }

  /** Achievements grouped by family_key, sorted BRONZE → PLATINUM. */
  const families = computed(() => {
    const grouped = new Map()

    for (const achievement of achievements.value) {
      if (!grouped.has(achievement.family_key)) grouped.set(achievement.family_key, [])
      grouped.get(achievement.family_key).push(achievement)
    }

    return Array.from(grouped.entries()).map(([familyKey, levels]) => {
      const sorted = [...levels].sort(
        (a, b) => LEVEL_ORDER.indexOf(a.level) - LEVEL_ORDER.indexOf(b.level),
      )
      const earnedLevels = sorted.filter((b) => b.earned)
      const highestEarned = earnedLevels[earnedLevels.length - 1] || null
      const nextLocked = sorted.find((b) => !b.earned) || null

      return {
        familyKey,
        levels: sorted,
        highestEarned,
        nextLocked,
        displayAchievement: highestEarned || sorted[0],
        earnedCount: earnedLevels.length,
        totalCount: sorted.length,
      }
    })
  })

  const earnedCount = computed(() => achievements.value.filter((a) => a.earned).length)
  const totalCount = computed(() => achievements.value.length)

  /** Achievements earned since the user's last visit — drives the celebration UI. */
  const newlyEarned = computed(() => achievements.value.filter((a) => a.earned && a.is_new))

  /** Fecha a celebração e grava no servidor que a conquista foi vista (ver `markSeen` da store). */
  const dismissNewAchievement = (id) => store.markSeen(id)

  return {
    achievements,
    loading,
    error,
    families,
    earnedCount,
    totalCount,
    newlyEarned,
    fetchCatalog,
    dismissNewAchievement,
  }
}
