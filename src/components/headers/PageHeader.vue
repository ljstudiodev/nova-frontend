<template>
  <div class="relative" :class="compact ? 'mb-0' : 'mb-6'" data-testid="page-header">
    <div
      v-if="showBreadcrumbs"
      class="relative z-10 left-1/2 right-1/2 -ml-[50vw] -mr-[50vw] w-screen bg-zinc-700 dark:bg-zinc-800 shadow-[0_4px_8px_0_rgba(0,0,0,0.45)]"
    >
      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3">
        <nav class="flex items-center gap-2 text-sm" aria-label="Breadcrumb">
          <a
            href="/"
            class="flex items-center gap-1.5 text-zinc-300 dark:text-zinc-400 hover:text-white dark:hover:text-zinc-100 transition-colors group"
          >
            <svg class="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
              <path
                d="M10.707 2.293a1 1 0 00-1.414 0l-7 7a1 1 0 001.414 1.414L4 10.414V17a1 1 0 001 1h2a1 1 0 001-1v-2a1 1 0 011-1h2a1 1 0 011 1v2a1 1 0 001 1h2a1 1 0 001-1v-6.586l.293.293a1 1 0 001.414-1.414l-7-7z"
              />
            </svg>
            <span class="group-hover:underline">Início</span>
          </a>

          <svg
            class="w-4 h-4 text-zinc-500 dark:text-zinc-600"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              d="M9 5l7 7-7 7"
            />
          </svg>

          <span class="text-white dark:text-white font-medium">{{ title }}</span>
        </nav>
      </div>
    </div>

    <div
      class="hero-banner relative left-1/2 right-1/2 -ml-[50vw] -mr-[50vw] w-screen text-white dark:text-white"
      :class="compact ? 'py-8' : 'py-12'"
      data-testid="page-header-hero"
    >
      <div class="noise-overlay"></div>
      <HeroDecoration />

      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div class="flex items-center justify-between">
          <div>
            <slot name="back" />
            <h1 class="text-3xl md:text-4xl font-bold mb-2 drop-shadow-lg">
              {{ title }}
            </h1>
            <p v-if="subtitle" class="text-lg text-zinc-100 dark:text-zinc-200 drop-shadow">
              {{ subtitle }}
            </p>
          </div>

          <slot name="actions">
            <button v-if="showButton" @click="$emit('action-click')" class="button-action">
              <svg
                v-if="showIcon"
                class="w-5 h-5 mr-2"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="2"
                  d="M12 6v6m0 0v6m0-6h6m-6 0H6"
                />
              </svg>
              {{ buttonText }}
            </button>
          </slot>
        </div>
      </div>

      <div
        class="absolute inset-0 bg-gradient-to-t from-black/15 via-transparent to-black/10 dark:from-black/25 dark:to-black/15 pointer-events-none"
      ></div>
    </div>
  </div>
</template>

<script setup>
import { useTenantColors } from '@/composables/useTenantColors'
import HeroDecoration from './HeroDecoration.vue'

const { primaryColor, secondaryColor } = useTenantColors()

defineProps({
  title: {
    type: String,
    required: true,
  },
  subtitle: {
    type: String,
    default: '',
  },
  showButton: {
    type: Boolean,
    default: false,
  },
  buttonText: {
    type: String,
    default: 'Novo',
  },
  showIcon: {
    type: Boolean,
    default: true,
  },
  showBreadcrumbs: {
    type: Boolean,
    default: false,
  },
  /** Faixa mais baixa (menos espaço acima e abaixo; a letra é a mesma), para telas de fluxo como assistentes. */
  compact: {
    type: Boolean,
    default: false,
  },
})

defineEmits(['action-click'])
</script>

<style scoped>
/* Same treatment as the public home's hero (src/components/widgets/HeroSection.vue)
   — plain color + soft grain + bottom fade, no hatch texture. Background
   color stays tenant-driven (v-bind primaryColor) since this header is
   reused across every admin view and needs each tenant's identity;
   HeroSection's fixed brand-red gradient is the one thing NOT copied here. */
.hero-banner {
  position: relative;

  background-color: v-bind('primaryColor');
}

.noise-overlay {
  position: absolute;
  inset: 0;
  background-image: url("data:image/svg+xml,%3Csvg width='100' height='100' xmlns='http://www.w3.org/2000/svg'%3E%3Cdefs%3E%3Cpattern id='grain' x='0' y='0' width='100' height='100' patternUnits='userSpaceOnUse'%3E%3Ccircle cx='25' cy='25' r='1.5' fill='rgba(255,255,255,0.04)'/%3E%3Ccircle cx='75' cy='25' r='1' fill='rgba(0,0,0,0.03)'/%3E%3Ccircle cx='50' cy='50' r='1.2' fill='rgba(255,255,255,0.03)'/%3E%3Ccircle cx='25' cy='75' r='1' fill='rgba(0,0,0,0.02)'/%3E%3Ccircle cx='75' cy='75' r='1.5' fill='rgba(255,255,255,0.04)'/%3E%3C/pattern%3E%3C/defs%3E%3Crect width='100' height='100' fill='url(%23grain)'/%3E%3C/svg%3E");
  opacity: 1;
  pointer-events: none;
}

.dark .noise-overlay {
  opacity: 0.7;
}

.button-action {
  display: inline-flex;
  align-items: center;
  padding: 0.625rem 1.25rem;
  background-color: white;
  color: #18181b;
  font-size: 0.875rem;
  font-weight: 600;
  border-radius: 0.5rem;
  transition: all 0.2s;
  box-shadow:
    0 10px 15px -3px rgba(0, 0, 0, 0.1),
    0 4px 6px -2px rgba(0, 0, 0, 0.05);
}

.button-action:hover {
  background-color: #f4f4f5;
  box-shadow:
    0 20px 25px -5px rgba(0, 0, 0, 0.1),
    0 10px 10px -5px rgba(0, 0, 0, 0.04);
  transform: translateY(-1px);
}

.button-action:focus {
  outline: none;
  box-shadow:
    0 0 0 2px white,
    0 0 0 4px v-bind('primaryColor');
}

.dark .button-action {
  background-color: #fafafa;
  color: #09090b;
}

.dark .button-action:hover {
  background-color: white;
}
</style>
