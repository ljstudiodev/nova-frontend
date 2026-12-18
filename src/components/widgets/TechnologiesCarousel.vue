<template>
  <section class="w-full">
    <div class="flex flex-col lg:flex-row lg:items-start gap-8">
      <div class="lg:w-72 shrink-0 space-y-3">
        <h2 class="text-2xl md:text-3xl font-bold text-zinc-900 dark:text-zinc-50 leading-snug">
          {{ t('home.tech_carousel.title_prefix') }}
          <em class="italic">{{ t('home.tech_carousel.title_italic') }}</em>{{ ' ' }}
          <strong class="font-bold">{{ t('home.tech_carousel.title_bold') }}</strong>
        </h2>
        <p class="text-sm text-zinc-600 dark:text-zinc-400">
          {{ t('home.tech_carousel.subtitle') }}
        </p>
      </div>

      <div class="flex-1 min-w-0">
        <!-- Below sm: a comfortable fixed card width, peeking/free-scrolling
             (3 full cards don't fit a phone screen). From sm: up, each card
             is exactly 1/3 of the row minus its share of the two gaps, so a
             "page" is always exactly 3 cards — no partial card peeking. -->
        <div ref="scrollerRef" class="tech-scroller flex gap-4 overflow-x-auto scroll-smooth pb-1" @scroll="onScroll">
          <RouterLink
            v-for="card in cards"
            :key="card.id"
            :to="card.to"
            class="group relative shrink-0 w-[200px] sm:w-[calc((100%-2rem)/3)] aspect-[4/5] rounded-2xl overflow-hidden"
            :class="card.bgClass"
            :style="card.tenantBg ? { background: bannerGradient } : null"
          >
            <img
              v-if="card.image"
              :src="card.image"
              :alt="card.label"
              class="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
            />
            <div v-else class="absolute inset-0 flex items-center justify-center">
              <font-awesome-icon :icon="['fas', card.icon]" class="w-16 h-16 sm:w-20 sm:h-20 text-white/90 drop-shadow-lg" />
            </div>

            <!-- Photo cards need a scrim for the label to stay legible
                 regardless of how bright that particular photo runs; the
                 icon/gradient cards are already dark enough without it. -->
            <div
              v-if="card.image"
              class="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/70 to-transparent pointer-events-none"
            ></div>

            <div
              class="absolute left-3 right-3 bottom-3 bg-white dark:bg-zinc-800 rounded-lg px-4 py-3 flex items-center justify-between gap-2 shadow-md group-hover:shadow-lg transition-shadow"
            >
              <span class="font-semibold text-zinc-900 dark:text-zinc-50 text-sm truncate">{{ card.label }}</span>
              <svg
                class="w-4 h-4 shrink-0 text-zinc-500 dark:text-zinc-400 group-hover:translate-x-0.5 transition-transform"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 8l4 4m0 0l-4 4m4-4H3" />
              </svg>
            </div>
          </RouterLink>
        </div>

        <div class="flex items-center justify-center gap-4 mt-6">
          <button
            type="button"
            @click="scrollByPage(-1)"
            class="w-9 h-9 rounded-full border border-zinc-300 dark:border-zinc-600 flex items-center justify-center text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-700 transition-colors"
            :aria-label="t('home.tech_carousel.prev')"
          >
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7" />
            </svg>
          </button>

          <div class="flex items-center gap-1.5">
            <button
              v-for="page in pageCount"
              :key="page"
              type="button"
              @click="scrollToPage(page - 1)"
              class="h-1.5 rounded-full transition-all"
              :class="page - 1 === activePage ? 'w-6' : 'w-1.5 bg-zinc-300 dark:bg-zinc-600'"
              :style="page - 1 === activePage ? { backgroundColor: primaryColor } : null"
              :aria-label="`${t('home.tech_carousel.page')} ${page}`"
            ></button>
          </div>

          <button
            type="button"
            @click="scrollByPage(1)"
            class="w-9 h-9 rounded-full border border-zinc-300 dark:border-zinc-600 flex items-center justify-center text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-700 transition-colors"
            :aria-label="t('home.tech_carousel.next')"
          >
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup>
import { ref, computed } from 'vue'
import { RouterLink } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { useTenantColors } from '@/composables/useTenantColors'

const { t } = useI18n()
const { primaryColor, bannerGradient } = useTenantColors()

const CARDS_PER_PAGE = 3

const ASSETS_PATH = '/images/assets/technologies-carousel'

const cards = computed(() => [
  { id: 'area-1', to: '/technologies/area-1', label: t('nav.tech_area_1'), image: `${ASSETS_PATH}/mobile-networks.png`, tenantBg: true },
  { id: 'area-2', to: '/technologies/area-2', label: t('nav.tech_area_2'), image: `${ASSETS_PATH}/optical-fiber.png`, bgClass: 'bg-gradient-to-br from-teal-600 to-teal-800' },
  { id: 'area-3', to: '/technologies/area-3', label: t('nav.tech_area_3'), image: `${ASSETS_PATH}/communications.png`, bgClass: 'bg-gradient-to-br from-purple-600 to-purple-800' },
  { id: 'area-4', to: '/technologies/area-4', label: t('nav.tech_area_4'), image: `${ASSETS_PATH}/iot.png`, bgClass: 'bg-gradient-to-br from-amber-500 to-orange-700' },
  { id: 'area-5', to: '/technologies/area-5', label: t('nav.tech_area_5'), image: `${ASSETS_PATH}/cloud.webp`, bgClass: 'bg-gradient-to-br from-blue-600 to-blue-800' },
])

const pageCount = computed(() => Math.ceil(cards.value.length / CARDS_PER_PAGE))

// ── Pagination ────────────────────────────────────────────────────────────
// Each "page" is exactly one scroller-width-worth of scroll (3 cards fill it
// exactly, see the sm:w-[calc(...)] above), so paging is just scrolling by
// multiples of clientWidth — no per-card offset math needed, and nothing
// here depends on CSS scroll-snap (which proved unreliable to land on exact
// targets when driven by a smooth programmatic scrollTo).
const scrollerRef = ref(null)
const activePage = ref(0)

function maxScrollLeft() {
  if (!scrollerRef.value) return 0
  return scrollerRef.value.scrollWidth - scrollerRef.value.clientWidth
}

function scrollToPage(pageIndex) {
  if (!scrollerRef.value) return
  const clamped = Math.min(Math.max(pageIndex, 0), pageCount.value - 1)
  const target = Math.min(clamped * scrollerRef.value.clientWidth, maxScrollLeft())
  scrollerRef.value.scrollTo({ left: target, behavior: 'smooth' })
}

function scrollByPage(direction) {
  scrollToPage(activePage.value + direction)
}

function onScroll() {
  if (!scrollerRef.value) return
  const { scrollLeft, clientWidth } = scrollerRef.value
  const max = maxScrollLeft()

  // Right at (or past) the end counts as the last page even if the final
  // page's own width doesn't divide evenly by clientWidth (5 cards / 3 per
  // page leaves a half-empty last page whose scroll position is clamped to
  // maxScrollLeft, not a full extra clientWidth step).
  activePage.value = scrollLeft >= max - 1 ? pageCount.value - 1 : Math.round(scrollLeft / clientWidth)
}
</script>

<style scoped>
.tech-scroller {
  scrollbar-width: none;
  -ms-overflow-style: none;
}

.tech-scroller::-webkit-scrollbar {
  display: none;
}
</style>
