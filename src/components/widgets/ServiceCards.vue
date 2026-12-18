<template>
  <div>
    <p v-if="intro" class="text-zinc-600 dark:text-zinc-400 max-w-xl mx-auto text-center mb-8">{{ intro }}</p>

    <div class="grid grid-cols-1 md:grid-cols-3 gap-5 mb-8">
      <div
        v-for="card in cards"
        :key="card.title"
        class="bg-white dark:bg-zinc-700 rounded-lg border border-zinc-200 dark:border-zinc-600 shadow-sm p-5 flex flex-col gap-3"
      >
        <div
          class="w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0"
          :style="{ background: primaryColor + '18', color: primaryColor }"
        >
          <font-awesome-icon :icon="card.icon" class="w-5 h-5" />
        </div>
        <h3 class="font-semibold text-zinc-900 dark:text-zinc-100">{{ card.title }}</h3>
        <p class="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">{{ card.description }}</p>
      </div>
    </div>

    <div v-if="ctaText" class="rounded-xl overflow-hidden relative">
      <div class="cta-bg absolute inset-0"></div>
      <div class="relative z-10 px-8 py-10 text-center text-white">
        <h3 class="text-xl font-bold mb-2">{{ ctaTitle }}</h3>
        <p class="text-white/80 mb-5 max-w-md mx-auto text-sm">{{ ctaDescription }}</p>
        <RouterLink :to="ctaLink" class="cta-btn">{{ ctaText }}</RouterLink>
      </div>
    </div>
  </div>
</template>

<script setup>
import { RouterLink } from 'vue-router'
import { useTenantColors } from '@/composables/useTenantColors'

const { primaryColor } = useTenantColors()

defineProps({
  cards: { type: Array, required: true },
  intro: { type: String, default: '' },
  ctaTitle: { type: String, default: '' },
  ctaDescription: { type: String, default: '' },
  ctaText: { type: String, default: '' },
  ctaLink: { type: String, default: '/' },
})
</script>

<style scoped>
.cta-bg {
  background-image:
    v-bind('`linear-gradient(135deg, ${primaryColor}ee, ${primaryColor}99)`'),
    repeating-linear-gradient(45deg, transparent, transparent 3px, rgba(255,255,255,0.04) 3px, rgba(255,255,255,0.04) 6px);
}
.cta-btn {
  display: inline-flex;
  align-items: center;
  padding: 0.625rem 1.75rem;
  background-color: white;
  color: #18181b;
  font-size: 0.875rem;
  font-weight: 700;
  border-radius: 0.5rem;
  transition: all 0.2s;
  box-shadow: 0 4px 16px rgba(0,0,0,0.2);
  text-decoration: none;
}
.cta-btn:hover { background-color: #f4f4f5; transform: translateY(-1px); }
</style>
