<template>
  <section class="w-full">
    <h2 class="text-2xl md:text-3xl font-bold text-zinc-900 dark:text-zinc-50">
      {{ t('home.courses_showcase.title') }}
    </h2>
    <p class="text-sm text-zinc-600 dark:text-zinc-400 mt-2 mb-6">
      {{ t('home.courses_showcase.subtitle') }}
    </p>

    <div class="flex items-center gap-6 border-b border-zinc-200 dark:border-zinc-700 overflow-x-auto mb-6">
      <button
        v-for="tab in tabs"
        :key="tab.id"
        type="button"
        @click="activeTabId = tab.id"
        class="pb-3 text-sm font-medium whitespace-nowrap border-b-2 -mb-px transition-colors"
        :class="activeTabId === tab.id
          ? 'border-red-600 text-zinc-900 dark:text-zinc-50'
          : 'border-transparent text-zinc-500 dark:text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200'"
      >
        {{ tab.label }}
      </button>
    </div>

    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      <RouterLink
        v-for="course in activeTab.courses"
        :key="course.title"
        to="/courses"
        class="group block rounded-lg border border-zinc-200 dark:border-zinc-700 overflow-hidden bg-white dark:bg-zinc-800 hover:shadow-lg hover:border-zinc-300 dark:hover:border-zinc-600 transition-all"
      >
        <div class="relative h-32 flex items-center justify-center" :class="course.bgClass">
          <font-awesome-icon :icon="['fas', course.icon]" class="w-10 h-10 text-white/90" />
          <span class="absolute bottom-2 left-2 bg-black/70 text-white text-xs font-semibold px-2 py-0.5 rounded">
            {{ course.provider }}
          </span>
        </div>

        <div class="p-4">
          <span
            v-if="course.badge"
            class="inline-block text-xs font-bold px-2 py-0.5 rounded mb-2"
            :class="course.badge === 'Bestseller' ? 'bg-amber-100 text-amber-900' : 'bg-purple-100 text-purple-900'"
          >
            {{ course.badge }}
          </span>

          <h3 class="font-semibold text-sm text-zinc-900 dark:text-zinc-50 leading-snug line-clamp-2 mb-2 min-h-[2.5rem]">
            {{ course.title }}
          </h3>

          <div class="flex items-center gap-1 text-xs mb-2">
            <span class="font-bold text-amber-700 dark:text-amber-500">{{ course.rating.toFixed(1) }}</span>
            <span class="flex text-amber-500">
              <font-awesome-icon v-for="n in 5" :key="n" :icon="['fas', 'star']" class="w-3 h-3" />
            </span>
            <span class="text-zinc-400 dark:text-zinc-500">({{ course.reviews.toLocaleString('pt-BR') }})</span>
          </div>

          <div class="flex items-center gap-2">
            <span class="font-bold text-zinc-900 dark:text-zinc-50">{{ formatPrice(course.price) }}</span>
            <span class="text-xs text-zinc-400 dark:text-zinc-500 line-through">{{ formatPrice(course.originalPrice) }}</span>
          </div>
        </div>
      </RouterLink>
    </div>

    <RouterLink
      to="/courses"
      class="inline-flex items-center gap-1.5 mt-6 text-sm font-semibold text-red-600 hover:text-red-700 dark:text-red-500 dark:hover:text-red-400 transition-colors"
    >
      {{ t('home.courses_showcase.show_all', { category: activeTab.label }) }}
      <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 8l4 4m0 0l-4 4m4-4H3" />
      </svg>
    </RouterLink>
  </section>
</template>

<script setup>
import { ref, computed } from 'vue'
import { RouterLink } from 'vue-router'
import { useI18n } from 'vue-i18n'

const { t } = useI18n()

function formatPrice(value) {
  return `R$ ${value.toFixed(2).replace('.', ',')}`
}

// ── Placeholder content ─────────────────────────────────────────────────
// There's no public courses/list endpoint yet (see conversation — the
// backend still requires auth on it), so these titles/ratings/prices are
// illustrative mock data, not a real catalog query. Every card link goes to
// the general /courses catalog rather than a fabricated course id, since a
// fake id would just 401/404 once clicked. Swap `tabs` for a real
// courseService.list({ training_type }) call once that endpoint opens up —
// the tab ids already match the training_type values courses_catalog.js
// filters by.
const tabs = computed(() => [
  {
    id: 'technical',
    label: t('courses_catalog.type_technical'),
    courses: [
      { title: 'Curso 1', provider: 'Nova Training', icon: 'book-open', bgClass: 'bg-gradient-to-br from-red-600 to-red-800', badge: 'Bestseller', rating: 4.8, reviews: 2140, price: 24.9, originalPrice: 89.9 },
      { title: 'Curso 2', provider: 'Nova Training', icon: 'list-check', bgClass: 'bg-gradient-to-br from-teal-600 to-teal-800', badge: null, rating: 4.6, reviews: 980, price: 29.9, originalPrice: 99.9 },
      { title: 'Curso 3', provider: 'Nova Training', icon: 'bolt', bgClass: 'bg-gradient-to-br from-purple-600 to-purple-800', badge: 'Premium', rating: 4.7, reviews: 512, price: 24.9, originalPrice: 79.9 },
      { title: 'Curso 4', provider: 'Nova Training', icon: 'phone', bgClass: 'bg-gradient-to-br from-red-700 to-red-900', badge: null, rating: 4.5, reviews: 1330, price: 34.9, originalPrice: 109.9 },
    ],
  },
  {
    id: 'operations',
    label: t('courses_catalog.type_operations'),
    courses: [
      { title: 'Curso 5', provider: 'Nova Training', icon: 'cloud', bgClass: 'bg-gradient-to-br from-blue-600 to-blue-800', badge: 'Bestseller', rating: 4.7, reviews: 1870, price: 29.9, originalPrice: 99.9 },
      { title: 'Curso 6', provider: 'Nova Training', icon: 'wifi', bgClass: 'bg-gradient-to-br from-amber-500 to-orange-700', badge: null, rating: 4.4, reviews: 640, price: 24.9, originalPrice: 79.9 },
      { title: 'Curso 7', provider: 'Nova Training', icon: 'cloud', bgClass: 'bg-gradient-to-br from-zinc-700 to-zinc-900', badge: 'Premium', rating: 4.8, reviews: 3020, price: 39.9, originalPrice: 119.9 },
      { title: 'Curso 8', provider: 'Nova Training', icon: 'shield-halved', bgClass: 'bg-gradient-to-br from-red-600 to-red-800', badge: null, rating: 4.6, reviews: 905, price: 29.9, originalPrice: 89.9 },
    ],
  },
  {
    id: 'financial',
    label: t('courses_catalog.type_financial'),
    courses: [
      { title: 'Curso 9', provider: 'Nova Training', icon: 'sack-dollar', bgClass: 'bg-gradient-to-br from-emerald-600 to-emerald-800', badge: null, rating: 4.5, reviews: 410, price: 24.9, originalPrice: 79.9 },
      { title: 'Curso 10', provider: 'Nova Training', icon: 'chart-line', bgClass: 'bg-gradient-to-br from-teal-600 to-teal-800', badge: 'Bestseller', rating: 4.6, reviews: 780, price: 29.9, originalPrice: 99.9 },
      { title: 'Curso 11', provider: 'Nova Training', icon: 'coins', bgClass: 'bg-gradient-to-br from-amber-600 to-amber-800', badge: null, rating: 4.3, reviews: 265, price: 24.9, originalPrice: 79.9 },
      { title: 'Curso 12', provider: 'Nova Training', icon: 'file-invoice-dollar', bgClass: 'bg-gradient-to-br from-blue-600 to-blue-800', badge: null, rating: 4.4, reviews: 190, price: 24.9, originalPrice: 69.9 },
    ],
  },
  {
    id: 'commercial',
    label: t('courses_catalog.type_commercial'),
    courses: [
      { title: 'Curso 13', provider: 'Nova Training', icon: 'handshake', bgClass: 'bg-gradient-to-br from-purple-600 to-purple-800', badge: 'Bestseller', rating: 4.7, reviews: 1520, price: 24.9, originalPrice: 89.9 },
      { title: 'Curso 14', provider: 'Nova Training', icon: 'file-signature', bgClass: 'bg-gradient-to-br from-red-600 to-red-800', badge: null, rating: 4.5, reviews: 470, price: 24.9, originalPrice: 79.9 },
      { title: 'Curso 15', provider: 'Nova Training', icon: 'headset', bgClass: 'bg-gradient-to-br from-teal-600 to-teal-800', badge: 'Premium', rating: 4.6, reviews: 890, price: 29.9, originalPrice: 99.9 },
      { title: 'Curso 16', provider: 'Nova Training', icon: 'people-arrows', bgClass: 'bg-gradient-to-br from-orange-600 to-orange-800', badge: null, rating: 4.4, reviews: 320, price: 24.9, originalPrice: 79.9 },
    ],
  },
])

const activeTabId = ref(tabs.value[0].id)
const activeTab = computed(() => tabs.value.find((tab) => tab.id === activeTabId.value) ?? tabs.value[0])
</script>
