<template>
  <div class="max-w-full mx-auto px-2 pb-10 min-h-screen">
    <PageHeader
      :title="t('technologies.title')"
      :subtitle="t('technologies.subtitle')"
      :show-breadcrumbs="true"
    />

    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
      <RouterLink
        v-for="(tech, index) in techs"
        :key="tech.id"
        :to="`/technologies/${tech.slug}`"
        class="tech-card"
        :style="{ animationDelay: `${index * 0.07}s` }"
      >
        <div
          class="h-28 flex items-center justify-center relative overflow-hidden"
          :style="{ background: tech.gradient }"
        >
          <div class="absolute inset-0 opacity-10"
            style="background-image: repeating-linear-gradient(45deg, transparent, transparent 8px, rgba(255,255,255,0.3) 8px, rgba(255,255,255,0.3) 9px)">
          </div>
          <font-awesome-icon :icon="tech.icon" class="w-10 h-10 text-white relative z-10" />
        </div>

        <div class="p-4">
          <div class="flex items-center justify-between mb-1.5">
            <h3 class="font-bold text-zinc-900 dark:text-zinc-100 text-sm">{{ tech.title }}</h3>
            <span class="text-xs text-zinc-400 dark:text-zinc-500">{{ tech.courseCount }} cursos</span>
          </div>
          <p class="text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed line-clamp-3">{{ tech.description }}</p>

          <div class="mt-3 flex items-center gap-1 text-xs font-medium" :style="{ color: tech.accentColor }">
            <span>Ver conteúdos</span>
            <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M9 5l7 7-7 7" />
            </svg>
          </div>
        </div>
      </RouterLink>
    </div>
  </div>
</template>

<script setup>
import { useI18n } from 'vue-i18n'
import { RouterLink } from 'vue-router'
import { useTenantColors } from '@/composables/useTenantColors'
import { PageHeader } from '@/components/headers'

const { t } = useI18n()
const { primaryColor } = useTenantColors()

const techs = [
  {
    id: 1, slug: 'area-1',
    title: 'Área 1',
    description: 'Descrição de exemplo da área 1. Texto genérico para ilustrar o conteúdo desta seção.',
    icon: ['fas', 'signal'],
    gradient: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
    accentColor: '#6366f1',
    courseCount: 14,
  },
  {
    id: 2, slug: 'area-2',
    title: 'Área 2',
    description: 'Descrição de exemplo da área 2. Texto genérico para ilustrar o conteúdo desta seção.',
    icon: ['fas', 'bolt'],
    gradient: 'linear-gradient(135deg, #f59e0b, #f97316)',
    accentColor: '#f59e0b',
    courseCount: 18,
  },
  {
    id: 3, slug: 'area-3',
    title: 'Área 3',
    description: 'Descrição de exemplo da área 3. Texto genérico para ilustrar o conteúdo desta seção.',
    icon: ['fas', 'phone'],
    gradient: 'linear-gradient(135deg, #10b981, #059669)',
    accentColor: '#10b981',
    courseCount: 11,
  },
  {
    id: 4, slug: 'area-4',
    title: 'Área 4',
    description: 'Descrição de exemplo da área 4. Texto genérico para ilustrar o conteúdo desta seção.',
    icon: ['fas', 'wifi'],
    gradient: 'linear-gradient(135deg, #06b6d4, #0ea5e9)',
    accentColor: '#06b6d4',
    courseCount: 9,
  },
  {
    id: 5, slug: 'area-5',
    title: 'Área 5',
    description: 'Descrição de exemplo da área 5. Texto genérico para ilustrar o conteúdo desta seção.',
    icon: ['fas', 'cloud'],
    gradient: 'linear-gradient(135deg, #ec4899, #a855f7)',
    accentColor: '#ec4899',
    courseCount: 12,
  },
]
</script>

<style scoped>
@keyframes fadeInUp {
  from { opacity: 0; transform: translateY(20px); }
  to   { opacity: 1; transform: translateY(0); }
}
.tech-card {
  background: white;
  border-radius: 0.75rem;
  border: 1px solid #e4e4e7;
  overflow: hidden;
  display: block;
  opacity: 0;
  animation: fadeInUp 0.45s cubic-bezier(0.22, 1, 0.36, 1) forwards;
  transition: box-shadow 0.2s, transform 0.2s;
  text-decoration: none;
}
.tech-card:hover { box-shadow: 0 8px 24px rgba(0,0,0,0.1); transform: translateY(-2px); }
.dark .tech-card { background: #3f3f46; border-color: #52525b; }
.dark .tech-card:hover { box-shadow: 0 8px 24px rgba(0,0,0,0.3); }
</style>
