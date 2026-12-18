<template>
  <div class="max-w-full mx-auto px-2 pb-2 min-h-screen">
    <PageHeader
      :title="t('news.title')"
      :subtitle="t('news.subtitle')"
      :show-breadcrumbs="true"
    />

    <!-- Filter: all newsletters / only from authors I follow -->
    <div
      v-if="!loading && newsletters.length > 0"
      class="flex flex-wrap items-center gap-2 mb-6"
      role="tablist"
      data-testid="news-filter"
    >
      <button
        v-for="option in filterOptions"
        :key="option.value"
        type="button"
        role="tab"
        :aria-selected="filter === option.value"
        :data-testid="`news-filter-${option.value}`"
        class="news-filter-btn inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium border transition-colors"
        :class="
          filter === option.value
            ? 'news-filter-on'
            : 'bg-white dark:bg-zinc-700 border-zinc-200 dark:border-zinc-600 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-600'
        "
        @click="setFilter(option.value)"
      >
        {{ option.label }}
        <span class="text-xs opacity-80">({{ option.count }})</span>
      </button>
    </div>

    <!-- Loading -->
    <div v-if="loading" class="flex justify-center items-center py-20">
      <div class="animate-spin rounded-full h-10 w-10 border-b-2" :style="{ borderColor: primaryColor }" />
    </div>

    <!-- Empty state -->
    <div
      v-else-if="!loading && newsletters.length === 0"
      class="flex flex-col items-center justify-center py-20 text-zinc-400 dark:text-zinc-500"
    >
      <font-awesome-icon :icon="['fas', 'newspaper']" class="text-4xl mb-3" />
      <p class="text-sm">{{ t('news.empty') }}</p>
    </div>

    <div
      v-else-if="!featuredArticle"
      data-testid="news-following-empty"
      class="flex flex-col items-center justify-center py-20 text-zinc-400 dark:text-zinc-500 text-center"
    >
      <font-awesome-icon :icon="['fas', 'user-check']" class="text-4xl mb-3" />
      <p class="text-sm">
        {{ followingAuthorsCount > 0 ? t('news.following_empty') : t('news.following_none') }}
      </p>
    </div>

    <template v-else>
      <!-- Featured Article -->
      <div
        class="bg-white dark:bg-zinc-700 rounded-lg border border-zinc-200 dark:border-zinc-600 shadow-md overflow-hidden mb-8"
        :class="{ 'followed-card': isFromFollowed(featuredArticle) }"
      >
        <div class="grid grid-cols-1 md:grid-cols-2">
          <div class="h-56 md:h-auto overflow-hidden">
            <img
              v-if="featuredArticle.media_path"
              :src="featuredArticle.media_path"
              :alt="featuredArticle.title"
              class="w-full h-full object-cover"
            />
            <div
              v-else
              class="w-full h-full bg-zinc-200 dark:bg-zinc-600 flex items-center justify-center"
            >
              <font-awesome-icon :icon="['fas', 'newspaper']" class="text-4xl text-zinc-400" />
            </div>
          </div>
          <div class="p-6 flex flex-col justify-between">
            <div>
              <span class="featured-badge">{{ t('news.featured') }}</span>
              <span
                v-if="isFromFollowed(featuredArticle)"
                data-testid="following-badge"
                class="following-badge ml-2"
              >
                {{ t('news.following_badge') }}
              </span>
              <h2 class="text-xl font-bold text-zinc-900 dark:text-zinc-100 mt-3 mb-2 leading-snug">
                {{ featuredArticle.title }}
              </h2>
              <p class="text-sm text-zinc-500 dark:text-zinc-400 leading-relaxed line-clamp-4">
                {{ featuredArticle.content }}
              </p>
            </div>
            <div class="mt-4 pt-4 border-t border-zinc-200 dark:border-zinc-600">
              <AuthorFollowRow
                v-if="featuredArticle.user?.name"
                :name="featuredArticle.user.name"
                :to="profileLink(featuredArticle.user)"
                :photo="featuredArticle.user.photo || ''"
                :subtitle="featuredArticle.created_at"
                :can-follow="false"
                size="sm"
              />
              <span v-else class="text-xs text-zinc-400 dark:text-zinc-500">
                <font-awesome-icon :icon="['fas', 'calendar']" class="mr-1" />
                {{ featuredArticle.created_at }}
              </span>
            </div>
          </div>
        </div>
      </div>

      <!-- News Grid -->
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        <div
          v-for="article in gridArticles"
          :key="article.id"
          class="bg-white dark:bg-zinc-700 rounded-lg border border-zinc-200 dark:border-zinc-600 shadow-sm overflow-hidden flex flex-col hover:shadow-md transition-shadow cursor-pointer"
          :class="{ 'followed-card': isFromFollowed(article) }"
        >
          <div class="h-40 overflow-hidden relative">
            <span
              v-if="isFromFollowed(article)"
              data-testid="following-badge"
              class="following-badge absolute top-3 left-3 z-10"
            >
              {{ t('news.following_badge') }}
            </span>
            <img
              v-if="article.media_path"
              :src="article.media_path"
              :alt="article.title"
              class="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
            />
            <div
              v-else
              class="w-full h-full bg-zinc-200 dark:bg-zinc-600 flex items-center justify-center"
            >
              <font-awesome-icon :icon="['fas', 'newspaper']" class="text-3xl text-zinc-400" />
            </div>
          </div>
          <div class="p-4 flex flex-col flex-1">
            <h3 class="font-semibold text-zinc-900 dark:text-zinc-100 mb-2 leading-snug line-clamp-2">
              {{ article.title }}
            </h3>
            <p class="text-sm text-zinc-500 dark:text-zinc-400 leading-relaxed line-clamp-3 flex-1">
              {{ article.content }}
            </p>
            <div class="mt-3 pt-3 border-t border-zinc-200 dark:border-zinc-600">
              <AuthorFollowRow
                v-if="article.user?.name"
                :name="article.user.name"
                :to="profileLink(article.user)"
                :photo="article.user.photo || ''"
                :subtitle="article.created_at"
                :can-follow="false"
                size="sm"
              />
              <span v-else class="text-xs text-zinc-400 dark:text-zinc-500">
                <font-awesome-icon :icon="['fas', 'calendar']" class="mr-1" />
                {{ article.created_at }}
              </span>
            </div>
          </div>
        </div>
      </div>
    </template>
  </div>
</template>

<script setup>
import { computed, onMounted } from 'vue'
import { useI18n } from 'vue-i18n'
import { useTenantColors } from '@/composables/useTenantColors'
import { PageHeader } from '@/components/headers'
import { AuthorFollowRow } from '@/components/common'
import { useAuthStore } from '@/stores/auth.store'
import { useNewsData } from '@/composables/useNewsData'
import { useFollowing } from '@/composables/useFollowing'

const { t } = useI18n()
const { primaryColor } = useTenantColors()

const authStore = useAuthStore()
const { following, isFollowing, ensureLoaded } = useFollowing({ authStore, t })
const followingAuthorsCount = computed(() => following.value.length)

const {
  loading,
  newsletters,
  filter,
  followingCount,
  featuredArticle,
  gridArticles,
  isFromFollowed,
  setFilter,
  loadNews,
} = useNewsData({ isFollowing })

const profileLink = (user) => (user?.id ? { name: 'person-profile', params: { id: user.id } } : null)

const filterOptions = computed(() => [
  { value: 'all', label: t('news.filter_all'), count: newsletters.value.length },
  { value: 'following', label: t('news.filter_following'), count: followingCount.value },
])

onMounted(() => {
  loadNews()
  ensureLoaded()
})
</script>

<style scoped>
.news-filter-on {
  color: white;
  background-color: v-bind('primaryColor');
  border-color: v-bind('primaryColor');
}

/* Newsletter de autor que eu sigo: contorno na cor do tenant + selo */
.followed-card {
  box-shadow: 0 0 0 2px v-bind('primaryColor');
  border-color: v-bind('primaryColor');
}

.following-badge {
  display: inline-flex;
  align-items: center;
  padding: 0.2rem 0.6rem;
  font-size: 0.7rem;
  font-weight: 600;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  border-radius: 9999px;
  color: white;
  background-color: rgb(24 24 27 / 0.8);
  backdrop-filter: blur(2px);
}

.featured-badge {
  display: inline-flex;
  align-items: center;
  padding: 0.25rem 0.75rem;
  background-color: v-bind('primaryColor');
  color: white;
  font-size: 0.7rem;
  font-weight: 600;
  letter-spacing: 0.05em;
  text-transform: uppercase;
  border-radius: 9999px;
}
</style>
