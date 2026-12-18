import { ref, computed } from 'vue'
import newsletterService from '@/services/newsletter.service'

export const NEWS_FILTERS = ['all', 'following']

/**
 * useNewsData — loads newsletter/news articles for NewsView.
 *
 * Owns: loading state, newsletters list, the "all / following" filter and the
 * derived computeds (featuredArticle, gridArticles) built from what the
 * filter leaves visible.
 *
 * @param {Object}   [deps]
 * @param {Function} [deps.isFollowing]  (authorId) => boolean — whether the
 *   logged-in user follows that author (see `useFollowing`).
 */
export function useNewsData({ isFollowing = () => false } = {}) {
  const loading = ref(true)
  const newsletters = ref([])
  const filter = ref('all')

  const isFromFollowed = (article) => !!article?.user?.id && !!isFollowing(article.user.id)

  const followedNewsletters = computed(() => newsletters.value.filter(isFromFollowed))
  const followingCount = computed(() => followedNewsletters.value.length)

  const visibleNewsletters = computed(() =>
    filter.value === 'following' ? followedNewsletters.value : newsletters.value,
  )

  const featuredArticle = computed(() => visibleNewsletters.value[0] ?? null)
  const gridArticles = computed(() => visibleNewsletters.value.slice(1))

  const setFilter = (value) => {
    if (NEWS_FILTERS.includes(value)) filter.value = value
  }

  const loadNews = async () => {
    try {
      const response = await newsletterService.list({ perPage: 50 })
      newsletters.value = response.data ?? []
    } catch {
      newsletters.value = []
    } finally {
      loading.value = false
    }
  }

  return {
    loading,
    newsletters,
    filter,
    visibleNewsletters,
    followingCount,
    featuredArticle,
    gridArticles,
    isFromFollowed,
    setFilter,
    loadNews,
  }
}
