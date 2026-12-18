<template>
  <section class="w-full">
    <div class="rounded-3xl overflow-hidden bg-zinc-900">
      <div class="grid grid-cols-1 lg:grid-cols-2 items-stretch">
        <div class="p-8 md:p-12 flex flex-col justify-center">
          <h2 class="text-2xl md:text-3xl font-bold text-white leading-snug max-w-md">
            {{ t('home.subscription_banner.title') }}
          </h2>
          <p class="text-white/70 text-sm md:text-base mt-3 max-w-md">
            {{ t('home.subscription_banner.subtitle') }}
          </p>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-8 max-w-md">
            <div v-for="feature in features" :key="feature.label" class="flex items-center gap-3">
              <div class="w-9 h-9 rounded-full bg-white/10 flex items-center justify-center shrink-0">
                <font-awesome-icon :icon="['fas', feature.icon]" class="w-4 h-4 text-red-400" />
              </div>
              <span class="text-sm text-white/90">{{ feature.label }}</span>
            </div>
          </div>

          <div class="mt-8">
            <RouterLink
              to="/people/plans"
              class="inline-flex items-center justify-center px-6 py-3 bg-white text-zinc-900 font-semibold rounded-lg hover:bg-zinc-100 transition-colors"
            >
              {{ t('home.subscription_banner.cta') }}
            </RouterLink>
            <p class="text-xs text-white/60 mt-3">{{ t('home.subscription_banner.price_note') }}</p>
          </div>
        </div>

        <div class="relative flex items-center justify-center bg-gradient-to-br from-red-700 to-red-900 m-4 lg:ml-0 rounded-2xl overflow-hidden min-h-[220px] lg:min-h-0">
          <img
            src="/images/assets/home-view/subscription-banner-mentor.png"
            alt=""
            class="absolute inset-0 w-full h-full object-cover"
          />
        </div>
      </div>
    </div>
  </section>
</template>

<script setup>
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import { useI18n } from 'vue-i18n'

const { t } = useI18n()

const features = computed(() => [
  { icon: 'book-open', label: t('home.subscription_banner.feature_catalog') },
  { icon: 'certificate', label: t('home.subscription_banner.feature_certificates') },
  { icon: 'layer-group', label: t('home.subscription_banner.feature_areas') },
  { icon: 'trophy', label: t('home.subscription_banner.feature_exams') },
])
</script>
