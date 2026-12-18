<template>
  <div
    class="relative left-1/2 right-1/2 -ml-[50vw] -mr-[50vw] w-screen overflow-hidden hero-banner"
  >
    <div class="absolute inset-0 noise-overlay"></div>

    <div class="relative z-10 w-full h-full flex items-center px-4 py-10 sm:px-6 lg:px-8 lg:py-16">
      <div class="relative w-full max-w-7xl mx-auto">
        <!-- Decorative backdrop, not a layout column: absolutely centered
             and behind the text/card (z-0) so it doesn't push them apart —
             it's fine, expected even, for their edges to sit over it. -->
        <img
          v-if="readingDoodle"
          :src="readingDoodle"
          alt=""
          class="hidden lg:block absolute left-1/2 top-[calc(50%+30px)] -translate-x-1/2 -translate-y-1/2 z-0 w-[760px] max-w-none pointer-events-none select-none drop-shadow-2xl"
        />

        <div
          class="relative z-10 flex flex-col lg:flex-row lg:items-stretch lg:justify-between gap-8"
        >
          <div class="flex flex-col justify-between gap-8 text-left max-w-xl">
            <div class="space-y-5">
              <h1 class="text-4xl md:text-6xl font-bold text-white drop-shadow-lg">
                {{ t('home.hero.title') }}
              </h1>
              <p class="text-xl md:text-2xl text-white/90 max-w-lg drop-shadow">
                {{ t('home.hero.subtitle') }}
              </p>
            </div>

            <div
              class="inline-flex items-center gap-3 max-w-xs px-5 py-3.5 rounded-lg bg-white/10 border border-white/20 backdrop-blur-sm"
            >
              <div class="w-10 h-10 shrink-0 rounded-full bg-white/15 flex items-center justify-center">
                <font-awesome-icon :icon="['fas', 'certificate']" class="w-5 h-5 text-white" />
              </div>
              <div class="text-left">
                <p class="text-base font-semibold text-white leading-tight">
                  {{ t('home.hero.trust_title') }}
                </p>
                <p class="text-sm text-white/70 leading-tight">
                  {{ t('home.hero.trust_subtitle') }}
                </p>
              </div>
            </div>
          </div>

          <!-- Mobile has no room to float the image behind the content, so
               it just joins the stack here instead of being absolute. -->
          <img
            src="/doodles/carousel/ReadingDoodle.svg"
            alt=""
            class="lg:hidden w-full max-w-[320px] mx-auto drop-shadow-2xl"
          />

          <!-- Quick-start signup: only name + email, same field/button styling
             as SignupView (src/views/auth/SignupView.vue). Submitting hands
             off to the real /signup form instead of calling authStore.register
             directly — that endpoint also requires password/CPF/phone, which
             this teaser deliberately doesn't ask for. -->
          <div
            class="relative z-10 w-full max-w-sm mx-auto lg:mx-0 shrink-0 bg-white/85 dark:bg-zinc-800/85 backdrop-blur-sm rounded-sm shadow-2xl p-6 border border-white/10"
          >
            <h2 class="text-lg font-semibold text-zinc-900 dark:text-zinc-100">
              {{ t('auth.create_account') }}
            </h2>
            <p class="text-xs text-zinc-500 dark:text-zinc-400 mt-1 mb-4">
              {{ t('auth.signup_subtitle') }}
            </p>

            <form @submit.prevent="handleSignup" class="space-y-3">
              <div>
                <label class="block text-sm font-semibold text-zinc-700 dark:text-zinc-300 mb-1.5">
                  {{ t('auth.full_name') }}
                </label>
                <input
                  v-model="fullName"
                  type="text"
                  required
                  class="w-full px-4 py-2.5 border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 rounded-sm focus:ring-2 focus:ring-red-800/70 dark:focus:ring-red-600/70 focus:border-red-700 dark:focus:border-red-600 transition-all outline-none text-sm"
                />
              </div>

              <div>
                <label class="block text-sm font-semibold text-zinc-700 dark:text-zinc-300 mb-1.5">
                  {{ t('auth.email') }}
                </label>
                <input
                  v-model="email"
                  type="email"
                  required
                  class="w-full px-4 py-2.5 border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 rounded-sm focus:ring-2 focus:ring-red-800/70 dark:focus:ring-red-600/70 focus:border-red-700 dark:focus:border-red-600 transition-all outline-none text-sm"
                />
              </div>

              <button
                type="submit"
                class="w-full bg-gradient-to-r from-red-700 to-red-800 dark:from-red-600 dark:to-red-700 text-white py-2.5 px-4 rounded-sm hover:from-red-800 hover:to-red-900 dark:hover:from-red-700 dark:hover:to-red-800 transition-all font-medium shadow-md hover:shadow-lg border border-red-900/20 dark:border-red-800/20"
              >
                {{ t('home.hero.submit_button') }}
              </button>
            </form>

            <div class="relative flex items-center gap-3 my-4">
              <div class="flex-1 border-t border-zinc-300 dark:border-zinc-700"></div>
              <span class="text-xs text-zinc-500 dark:text-zinc-400">{{ t('auth.or') }}</span>
              <div class="flex-1 border-t border-zinc-300 dark:border-zinc-700"></div>
            </div>

            <button
              type="button"
              @click="handleGoogleSignup"
              class="w-full flex items-center justify-center gap-3 bg-white dark:bg-zinc-800 border-2 border-zinc-300 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 py-2.5 px-4 rounded-sm hover:bg-zinc-50 dark:hover:bg-zinc-750 hover:border-zinc-400 dark:hover:border-zinc-600 transition-all font-medium text-sm"
            >
              <svg class="w-5 h-5" viewBox="0 0 24 24">
                <path
                  fill="#4285F4"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                />
                <path
                  fill="#EA4335"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                />
              </svg>
              {{ t('auth.signup_with_google') }}
            </button>

            <p class="text-center text-xs text-zinc-500 dark:text-zinc-400 mt-4">
              {{ t('auth.have_account') }}
              <RouterLink
                to="/login"
                class="text-red-700 dark:text-red-500 font-semibold hover:underline"
              >
                {{ t('auth.do_login') }}
              </RouterLink>
            </p>
          </div>
        </div>
      </div>
    </div>

    <div
      class="absolute inset-0 bg-gradient-to-t from-black/30 via-transparent to-black/20 dark:from-black/40 dark:to-black/30 pointer-events-none"
    ></div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { useTenantColors } from '@/composables/useTenantColors'
import { useTenantDoodle } from '@/composables/useTenantDoodle'

const router = useRouter()
const { t } = useI18n()
const { bannerGradient } = useTenantColors()
const { doodleSrc } = useTenantDoodle()

// Decorative illustration behind the banner text, with the tenant's color
const readingDoodle = computed(() => doodleSrc('/doodles/carousel/ReadingDoodle.svg'))

const fullName = ref('')
const email = ref('')

function handleSignup() {
  router.push({ name: 'signup', query: { name: fullName.value, email: email.value } })
}

function handleGoogleSignup() {
  router.push({ name: 'signup', query: { google: '1' } })
}
</script>

<style scoped>
/* Same gradient/grain treatment as the logged-in home's Carousel banner
   (src/components/common/Carousel.vue) — duplicated rather than shared
   since Carousel's version lives inside its own scoped fallback slot and
   isn't reusable as a bare class from another component. */
.hero-banner {
  min-height: 360px;
  background: v-bind('bannerGradient');
}

.noise-overlay {
  background-image: url("data:image/svg+xml,%3Csvg width='100' height='100' xmlns='http://www.w3.org/2000/svg'%3E%3Cdefs%3E%3Cpattern id='grain' x='0' y='0' width='100' height='100' patternUnits='userSpaceOnUse'%3E%3Ccircle cx='25' cy='25' r='1.5' fill='rgba(255,255,255,0.04)'/%3E%3Ccircle cx='75' cy='25' r='1' fill='rgba(0,0,0,0.03)'/%3E%3Ccircle cx='50' cy='50' r='1.2' fill='rgba(255,255,255,0.03)'/%3E%3Ccircle cx='25' cy='75' r='1' fill='rgba(0,0,0,0.02)'/%3E%3Ccircle cx='75' cy='75' r='1.5' fill='rgba(255,255,255,0.04)'/%3E%3C/pattern%3E%3C/defs%3E%3Crect width='100' height='100' fill='url(%23grain)'/%3E%3C/svg%3E");
  opacity: 1;
}

.dark .noise-overlay {
  opacity: 0.7;
}
</style>
