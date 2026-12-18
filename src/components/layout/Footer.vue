<template>
  <footer class="bg-zinc-800 text-zinc-300 border-t border-zinc-700">
    <!-- Social proof: fictitious placeholder "logos" (typography-only, no real
         companies) until real client logo files are provided — swap the
         <span> row below for <img> logos at that point. -->
    <div class="border-b border-zinc-700 py-14">
      <div class="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
        <p class="text-base text-zinc-400 mb-8">
          Empresas de alto nível confiam no padrão <span class="font-bold" :style="{ color: primaryColor }">Nova Training</span> para construir conhecimento
        </p>
        <!-- Infinite marquee: the track holds the logo list TWICE back-to-back,
             then animates from translateX(0) to translateX(-50%) — since both
             halves are identical, the moment it finishes the first half it's
             visually indistinguishable from the start, so the loop reads as
             seamless instead of snapping/jumping. `overflow-hidden` on the
             wrapper crops whatever's outside the visible row. -->
        <div class="marquee-wrapper overflow-hidden">
          <div class="marquee-track flex items-center gap-x-16 opacity-70 w-max">
            <span
              v-for="(logo, index) in [...placeholderLogos, ...placeholderLogos]"
              :key="index"
              class="text-2xl flex-shrink-0 text-zinc-300"
              :class="logo.class"
            >
              {{ logo.name }}
            </span>
          </div>
        </div>
      </div>
    </div>

    <div class="border-t border-zinc-700"></div>

    <div class="max-w-full px-4 sm:px-6 lg:px-8 pt-6 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-sm">
      <RouterLink
        :to="{ name: 'terms' }"
        data-testid="footer-terms"
        class="text-zinc-400 hover:text-white transition-colors"
      >
        {{ t('legal.terms_title') }}
      </RouterLink>
      <RouterLink
        :to="{ name: 'privacy' }"
        data-testid="footer-privacy"
        class="text-zinc-400 hover:text-white transition-colors"
      >
        {{ t('legal.privacy_title') }}
      </RouterLink>
    </div>

    <div class="max-w-full px-4 sm:px-6 lg:px-8 py-6">
      <p class="text-center text-zinc-400 text-sm">
        {{ currentYear }} &copy; Nova Training. Todos os Direitos Reservados.
      </p>
    </div>

    <div class="max-w-full px-4 sm:px-6 lg:px-8 py-10 border-t border-zinc-700">
      <div class="flex flex-col items-center justify-center gap-3">
        <p class="text-xs text-zinc-500 uppercase tracking-widest">Powered By</p>
        <img
          src="/images/acme/logo.svg"
          alt="Acme Corp"
          class="h-8 opacity-80 hover:opacity-100 transition-opacity"
        />
      </div>
    </div>
  </footer>
</template>

<script setup>
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useTenantColors } from '@/composables/useTenantColors'

const { t } = useI18n()
const { primaryColor } = useTenantColors()
const currentYear = ref(new Date().getFullYear())

// Fictitious placeholder "logos" (typography-only, no real companies) until
// real client logo files are provided — swap for <img> logos at that point.
// Each gets a distinct font style so the row reads as varied logotypes
// rather than one repeated font.
const placeholderLogos = [
  { name: 'NORDVIA', class: 'font-bold tracking-wide' },
  { name: 'Solenne', class: 'italic font-light' },
  { name: 'Kestra Group', class: 'text-xl font-black uppercase tracking-widest' },
  { name: 'Brightfield', class: 'font-serif' },
  { name: 'VELOR//CO', class: 'font-mono font-bold' },
  { name: 'Meridian Labs', class: 'font-semibold tracking-tight' },
]
</script>

<style scoped>
a {
  transition: color 0.2s ease;
}

a:hover {
  color: #fff;
}

.marquee-track {
  animation: marquee-scroll 40s linear infinite;
}

@keyframes marquee-scroll {
  from {
    transform: translateX(0);
  }
  to {
    /* Exactly the width of one logo set (half the doubled track), since both
       halves are identical — lands back on the same visual frame it started. */
    transform: translateX(-50%);
  }
}

/* Fades the row's edges into the footer background instead of hard-cropping
   mid-logo at the wrapper's boundary. */
.marquee-wrapper {
  -webkit-mask-image: linear-gradient(90deg, transparent, black 8%, black 92%, transparent);
  mask-image: linear-gradient(90deg, transparent, black 8%, black 92%, transparent);
}
</style>
