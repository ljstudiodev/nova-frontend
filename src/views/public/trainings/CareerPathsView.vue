<template>
  <div class="max-w-full mx-auto px-2 pb-12 min-h-screen">
    <PageHeader
      :title="t('career_paths.title')"
      :subtitle="t('career_paths.subtitle')"
      :show-breadcrumbs="true"
    />

    <!-- Intro strip -->
    <div class="mb-10 text-center max-w-2xl mx-auto">
      <p class="text-zinc-600 dark:text-zinc-400 text-base leading-relaxed">
        {{ t('career_paths.intro') }}
      </p>
      <div class="flex items-center justify-center gap-6 mt-5">
        <div class="stat-pill">
          <span class="stat-number">{{ paths.length }}</span>
          <span class="stat-label">{{ t('career_paths.stat_paths') }}</span>
        </div>
        <div class="stat-pill">
          <span class="stat-number">{{ totalCourses }}+</span>
          <span class="stat-label">{{ t('career_paths.stat_courses') }}</span>
        </div>
        <div class="stat-pill">
          <span class="stat-number">{{ totalHours }}h</span>
          <span class="stat-label">{{ t('career_paths.stat_hours') }}</span>
        </div>
      </div>
    </div>

    <!-- Career path cards (staggered) -->
    <div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
      <div
        v-for="(path, index) in paths"
        :key="path.id"
        class="career-card"
        :style="{ animationDelay: `${index * 0.1}s` }"
        @click="selectPath(path)"
        :class="{ 'ring-2 ring-offset-2': selectedPath?.id === path.id }"
      >
        <!-- Gradient accent bar -->
        <div class="h-1.5 w-full rounded-t-xl" :style="{ background: path.gradient }"></div>

        <div class="p-6 flex flex-col h-full">
          <!-- Header -->
          <div class="flex items-start gap-4 mb-4">
            <div
              class="w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 text-white text-xl"
              :style="{ background: path.gradient }"
            >
              <component :is="path.iconComponent" class="w-6 h-6" weight="bold" />
            </div>
            <div class="flex-1 min-w-0">
              <div class="flex items-center gap-2 flex-wrap">
                <h2 class="text-lg font-bold text-zinc-900 dark:text-zinc-100 leading-tight">
                  {{ path.title }}
                </h2>
                <span v-if="path.featured" class="featured-pill">{{ t('career_paths.popular') }}</span>
              </div>
              <p class="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                {{ path.courseCount }} {{ t('career_paths.courses') }} · {{ path.hours }}h
              </p>
            </div>
          </div>

          <!-- Description -->
          <p class="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed mb-5 flex-1">
            {{ path.description }}
          </p>

          <!-- Skill pills -->
          <div class="flex flex-wrap gap-1.5 mb-5">
            <span
              v-for="skill in path.skills"
              :key="skill"
              class="skill-chip"
              :style="{ color: path.accentColor, background: path.accentColor + '18' }"
            >
              {{ skill }}
            </span>
          </div>

          <!-- Levels -->
          <div class="flex items-center gap-2 mb-5">
            <span class="text-xs text-zinc-500 dark:text-zinc-400">{{ t('career_paths.level') }}</span>
            <div class="flex gap-1">
              <div
                v-for="i in 3"
                :key="i"
                class="h-1.5 w-8 rounded-full transition-colors"
                :style="{ background: i <= path.level ? path.accentColor : '#d4d4d8' }"
              ></div>
            </div>
            <span class="text-xs font-medium" :style="{ color: path.accentColor }">
              {{ levelLabel(path.level) }}
            </span>
          </div>

          <!-- CTA -->
          <button class="cta-button" :style="{ background: path.gradient }">
            {{ t('career_paths.explore') }}
            <svg class="w-4 h-4 ml-1.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7" />
            </svg>
          </button>
        </div>
      </div>
    </div>

    <!-- Bottom CTA -->
    <div class="mt-14 rounded-2xl overflow-hidden relative">
      <div class="bottom-cta-bg absolute inset-0"></div>
      <div class="relative z-10 px-8 py-12 text-center text-white">
        <h3 class="text-2xl font-bold mb-2">{{ t('career_paths.cta_title') }}</h3>
        <p class="text-white/80 mb-6 max-w-lg mx-auto">{{ t('career_paths.cta_description') }}</p>
        <button class="bottom-cta-button" @click="goToCatalog">
          {{ t('career_paths.cta_button') }}
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { useTenantColors } from '@/composables/useTenantColors'
import { PageHeader } from '@/components/headers'
import { PhSquaresFour, PhStar, PhTriangle, PhHexagon, PhDiamond, PhCircle } from '@phosphor-icons/vue'

const { t } = useI18n()
const router = useRouter()
const { primaryColor } = useTenantColors()

const selectedPath = ref(null)

const paths = [
  {
    id: 1,
    title: 'Carreira 1',
    description: 'Descrição de exemplo do conteúdo carreira 1. Texto genérico para ilustrar a apresentação do programa.',
    skills: ['Habilidade 1', 'Habilidade 2', 'Habilidade 3', 'Habilidade 4'],
    gradient: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
    accentColor: '#6366f1',
    iconComponent: PhStar,
    courseCount: 24,
    hours: 180,
    level: 3,
    featured: true,
  },
  {
    id: 2,
    title: 'Carreira 2',
    description: 'Descrição de exemplo do conteúdo carreira 2. Texto genérico para ilustrar a apresentação do programa.',
    skills: ['Habilidade 1', 'Habilidade 2', 'Habilidade 3', 'Habilidade 4'],
    gradient: 'linear-gradient(135deg, #06b6d4, #0ea5e9)',
    accentColor: '#06b6d4',
    iconComponent: PhSquaresFour,
    courseCount: 18,
    hours: 140,
    level: 2,
    featured: false,
  },
  {
    id: 3,
    title: 'Carreira 3',
    description: 'Descrição de exemplo do conteúdo carreira 3. Texto genérico para ilustrar a apresentação do programa.',
    skills: ['Habilidade 1', 'Habilidade 2', 'Habilidade 3', 'Habilidade 4'],
    gradient: 'linear-gradient(135deg, #10b981, #059669)',
    accentColor: '#10b981',
    iconComponent: PhDiamond,
    courseCount: 14,
    hours: 96,
    level: 2,
    featured: false,
  },
  {
    id: 4,
    title: 'Carreira 4',
    description: 'Descrição de exemplo do conteúdo carreira 4. Texto genérico para ilustrar a apresentação do programa.',
    skills: ['Habilidade 1', 'Habilidade 2', 'Habilidade 3', 'Habilidade 4'],
    gradient: 'linear-gradient(135deg, #f59e0b, #f97316)',
    accentColor: '#f59e0b',
    iconComponent: PhTriangle,
    courseCount: 16,
    hours: 112,
    level: 2,
    featured: true,
  },
  {
    id: 5,
    title: 'Carreira 5',
    description: 'Descrição de exemplo do conteúdo carreira 5. Texto genérico para ilustrar a apresentação do programa.',
    skills: ['Habilidade 1', 'Habilidade 2', 'Habilidade 3', 'Habilidade 4'],
    gradient: 'linear-gradient(135deg, #ef4444, #dc2626)',
    accentColor: '#ef4444',
    iconComponent: PhHexagon,
    courseCount: 12,
    hours: 88,
    level: 3,
    featured: false,
  },
  {
    id: 6,
    title: 'Carreira 6',
    description: 'Descrição de exemplo do conteúdo carreira 6. Texto genérico para ilustrar a apresentação do programa.',
    skills: ['Habilidade 1', 'Habilidade 2', 'Habilidade 3', 'Habilidade 4'],
    gradient: 'linear-gradient(135deg, #ec4899, #a855f7)',
    accentColor: '#ec4899',
    iconComponent: PhCircle,
    courseCount: 10,
    hours: 72,
    level: 1,
    featured: false,
  },
]

const totalCourses = computed(() => paths.reduce((sum, p) => sum + p.courseCount, 0))
const totalHours = computed(() => paths.reduce((sum, p) => sum + p.hours, 0))

function levelLabel(level) {
  if (level === 1) return t('career_paths.level_basic')
  if (level === 2) return t('career_paths.level_intermediate')
  return t('career_paths.level_advanced')
}

function selectPath(path) {
  selectedPath.value = selectedPath.value?.id === path.id ? null : path
}

function goToCatalog() {
  router.push({ name: 'courses-catalog' })
}
</script>

<style scoped>
/* Staggered entrance animation */
@keyframes fadeInUp {
  from {
    opacity: 0;
    transform: translateY(28px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.career-card {
  background: white;
  border-radius: 0.75rem;
  border: 1px solid #e4e4e7;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.06);
  overflow: hidden;
  display: flex;
  flex-direction: column;
  cursor: pointer;
  opacity: 0;
  animation: fadeInUp 0.55s cubic-bezier(0.22, 1, 0.36, 1) forwards;
  transition: box-shadow 0.2s, transform 0.2s;
}

.career-card:hover {
  box-shadow: 0 8px 30px rgba(0, 0, 0, 0.1);
  transform: translateY(-3px);
}

.dark .career-card {
  background: #3f3f46;
  border-color: #52525b;
}

.dark .career-card:hover {
  box-shadow: 0 8px 30px rgba(0, 0, 0, 0.3);
}

.featured-pill {
  display: inline-flex;
  align-items: center;
  padding: 0.15rem 0.5rem;
  font-size: 0.65rem;
  font-weight: 700;
  letter-spacing: 0.05em;
  text-transform: uppercase;
  border-radius: 9999px;
  background-color: v-bind('primaryColor');
  color: white;
}

.skill-chip {
  display: inline-flex;
  align-items: center;
  padding: 0.2rem 0.55rem;
  font-size: 0.7rem;
  font-weight: 500;
  border-radius: 9999px;
}

.cta-button {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  padding: 0.625rem 1rem;
  color: white;
  font-size: 0.875rem;
  font-weight: 600;
  border-radius: 0.625rem;
  transition: filter 0.2s, transform 0.1s;
}

.cta-button:hover {
  filter: brightness(1.08);
  transform: translateY(-1px);
}

.cta-button:active {
  transform: translateY(0);
}

/* Stat pills */
.stat-pill {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.1rem;
}

.stat-number {
  font-size: 1.5rem;
  font-weight: 800;
  color: v-bind('primaryColor');
  line-height: 1;
}

.stat-label {
  font-size: 0.7rem;
  font-weight: 500;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: #a1a1aa;
}

/* Bottom CTA */
.bottom-cta-bg {
  background: v-bind('`linear-gradient(135deg, ${primaryColor}, ${primaryColor}cc)`');
  background-image:
    v-bind('`linear-gradient(135deg, ${primaryColor}ee, ${primaryColor}99)`'),
    repeating-linear-gradient(45deg, transparent, transparent 3px, rgba(255,255,255,0.04) 3px, rgba(255,255,255,0.04) 6px);
}

.bottom-cta-button {
  display: inline-flex;
  align-items: center;
  padding: 0.75rem 2rem;
  background-color: white;
  color: #18181b;
  font-size: 0.9rem;
  font-weight: 700;
  border-radius: 0.625rem;
  transition: all 0.2s;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.2);
}

.bottom-cta-button:hover {
  background-color: #f4f4f5;
  transform: translateY(-1px);
  box-shadow: 0 6px 24px rgba(0, 0, 0, 0.25);
}
</style>
