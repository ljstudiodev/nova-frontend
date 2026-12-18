<template>
  <!-- Full-bleed band (same left/right/-ml/-mr/w-screen escape as
       HeroSection.vue and HomeView.vue's <hr>) so the slightly-darker
       background spans the viewport, while the content inside keeps the
       page's usual max-w-[1340px] rail (DefaultLayout.vue) so it lines up
       with every other section instead of stretching edge to edge. -->
  <div class="relative left-1/2 right-1/2 -ml-[50vw] -mr-[50vw] w-screen bg-zinc-100 dark:bg-zinc-900">
    <section class="max-w-[1340px] mx-auto px-6 py-12 md:py-16">
      <h2 class="text-2xl md:text-3xl font-bold text-zinc-900 dark:text-zinc-50 max-w-3xl">
        {{ t('home.testimonials.title') }}
      </h2>

      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-8">
        <div
          v-for="item in items"
          :key="item.key"
          class="flex flex-col rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 p-5"
        >
          <font-awesome-icon :icon="['fas', 'quote-left']" class="w-5 h-5 text-zinc-300 dark:text-zinc-600" />

          <p class="text-sm text-zinc-700 dark:text-zinc-300 mt-3 flex-1">
            {{ item.quote }}
          </p>

          <div class="flex items-center gap-3 mt-5">
            <!-- Illustrative testimonials — there's no real reviews backend
                 yet, so avatars are initials-in-a-circle (same convention as
                 UserDropdown's userInitials) instead of stock/fabricated
                 photos standing in for people who don't exist. -->
            <div
              class="w-10 h-10 shrink-0 rounded-full flex items-center justify-center text-xs font-bold text-white"
              :class="item.avatarClass"
            >
              {{ item.initials }}
            </div>
            <div class="min-w-0">
              <p class="text-sm font-semibold text-zinc-900 dark:text-zinc-50 truncate">{{ item.name }}</p>
              <p class="text-xs text-zinc-500 dark:text-zinc-400 truncate">{{ item.role }}</p>
            </div>
          </div>

          <RouterLink
            :to="item.to"
            class="inline-flex items-center gap-1 mt-4 text-xs font-semibold text-red-600 hover:text-red-700 dark:text-red-500 dark:hover:text-red-400 transition-colors"
          >
            {{ item.link }}
            <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 8l4 4m0 0l-4 4m4-4H3" />
            </svg>
          </RouterLink>
        </div>
      </div>
    </section>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import { useI18n } from 'vue-i18n'

const { t } = useI18n()

function initialsOf(name) {
  const parts = name.trim().split(/\s+/)
  return parts.length >= 2 ? (parts[0][0] + parts[1][0]).toUpperCase() : name.substring(0, 2).toUpperCase()
}

// Same 4 technologies as TechnologiesCarousel.vue, in the same order/colors —
// each testimonial links into the real /technologies/:id page for the
// course it's about.
const items = computed(() => [
  {
    key: 'area-1',
    to: '/technologies/area-1',
    avatarClass: 'bg-gradient-to-br from-red-600 to-red-800',
    quote: t('home.testimonials.item1.quote'),
    name: t('home.testimonials.item1.name'),
    role: t('home.testimonials.item1.role'),
    link: t('home.testimonials.item1.link'),
    initials: initialsOf(t('home.testimonials.item1.name')),
  },
  {
    key: 'area-2',
    to: '/technologies/area-2',
    avatarClass: 'bg-gradient-to-br from-teal-600 to-teal-800',
    quote: t('home.testimonials.item2.quote'),
    name: t('home.testimonials.item2.name'),
    role: t('home.testimonials.item2.role'),
    link: t('home.testimonials.item2.link'),
    initials: initialsOf(t('home.testimonials.item2.name')),
  },
  {
    key: 'area-3',
    to: '/technologies/area-3',
    avatarClass: 'bg-gradient-to-br from-purple-600 to-purple-800',
    quote: t('home.testimonials.item3.quote'),
    name: t('home.testimonials.item3.name'),
    role: t('home.testimonials.item3.role'),
    link: t('home.testimonials.item3.link'),
    initials: initialsOf(t('home.testimonials.item3.name')),
  },
  {
    key: 'area-4',
    to: '/technologies/area-4',
    avatarClass: 'bg-gradient-to-br from-amber-500 to-orange-700',
    quote: t('home.testimonials.item4.quote'),
    name: t('home.testimonials.item4.name'),
    role: t('home.testimonials.item4.role'),
    link: t('home.testimonials.item4.link'),
    initials: initialsOf(t('home.testimonials.item4.name')),
  },
])
</script>
