<template>
  <div class="max-w-full mx-auto px-2 pb-12 min-h-screen">
    <PageHeader
      :title="t('specializations.title')"
      :subtitle="t('specializations.subtitle')"
      :show-breadcrumbs="true"
    />

    <!-- Intro strip -->
    <div class="mb-8 text-center max-w-2xl mx-auto">
      <p class="text-zinc-600 dark:text-zinc-400 text-base leading-relaxed">
        {{ t('specializations.intro') }}
      </p>
      <div class="flex items-center justify-center gap-8 mt-5">
        <div class="stat-pill">
          <span class="stat-number">{{ specializations.length }}</span>
          <span class="stat-label">{{ t('specializations.stat_programs') }}</span>
        </div>
        <div class="h-8 w-px bg-zinc-200 dark:bg-zinc-600"></div>
        <div class="stat-pill">
          <span class="stat-number">{{ totalModules }}</span>
          <span class="stat-label">{{ t('specializations.stat_modules') }}</span>
        </div>
        <div class="h-8 w-px bg-zinc-200 dark:bg-zinc-600"></div>
        <div class="stat-pill">
          <span class="stat-number">{{ totalHours }}h</span>
          <span class="stat-label">{{ t('specializations.stat_content') }}</span>
        </div>
      </div>
    </div>

    <!-- Category filter -->
    <div class="flex items-center gap-2 mb-7 flex-wrap">
      <button
        v-for="cat in categories"
        :key="cat"
        @click="activeCategory = cat"
        class="category-tab"
        :class="{ active: activeCategory === cat }"
      >
        {{ cat }}
      </button>
    </div>

    <!-- Cards grid -->
    <div class="grid grid-cols-1 lg:grid-cols-2 gap-5">
      <div
        v-for="(spec, index) in filteredSpecs"
        :key="spec.id"
        class="spec-card"
        :style="{ animationDelay: `${index * 0.08}s` }"
      >
        <!-- Left accent bar -->
        <div
          class="absolute left-0 top-0 bottom-0 w-1 rounded-l-xl"
          :style="{ background: spec.gradient }"
        ></div>

        <div class="pl-5 pr-5 pt-5 pb-4 flex flex-col flex-1 ml-1">
          <!-- Header row -->
          <div class="flex items-start justify-between gap-3 mb-3">
            <div class="flex-1 min-w-0">
              <span class="category-chip" :style="{ color: spec.accentColor, background: spec.accentColor + '18' }">
                {{ spec.category }}
              </span>
              <h2 class="text-base font-bold text-zinc-900 dark:text-zinc-100 mt-1.5 leading-tight">
                {{ spec.title }}
              </h2>
            </div>

            <!-- Certificate badge -->
            <div
              class="flex-shrink-0 w-10 h-10 rounded-xl flex items-center justify-center"
              :style="{ background: spec.accentColor + '18' }"
              :title="t('specializations.includes_certificate')"
            >
              <PhCertificate class="w-5 h-5" weight="bold" :style="{ color: spec.accentColor }" />
            </div>
          </div>

          <!-- Module path dots -->
          <div class="flex items-center gap-0 mb-4">
            <template v-for="i in spec.modules" :key="i">
              <div
                class="module-dot"
                :style="{ background: spec.accentColor }"
              ></div>
              <div
                v-if="i < spec.modules"
                class="module-connector"
                :style="{ background: spec.accentColor + '40' }"
              ></div>
            </template>
            <span class="ml-3 text-xs font-medium text-zinc-500 dark:text-zinc-400 whitespace-nowrap">
              {{ spec.modules }} {{ t('specializations.modules') }}
            </span>
          </div>

          <!-- Description -->
          <p class="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed mb-4 line-clamp-3 flex-1">
            {{ spec.description }}
          </p>

          <!-- Prerequisites -->
          <div v-if="spec.prerequisites.length" class="flex items-center gap-2 flex-wrap mb-4">
            <span class="text-xs text-zinc-500 dark:text-zinc-400 flex-shrink-0">
              <font-awesome-icon :icon="['fas', 'circle-info']" class="mr-1" />{{ t('specializations.prerequisite') }}
            </span>
            <span
              v-for="req in spec.prerequisites"
              :key="req"
              class="prereq-chip"
            >
              {{ req }}
            </span>
          </div>

          <!-- Footer -->
          <div class="flex items-center justify-between pt-3.5 border-t border-zinc-200 dark:border-zinc-600">
            <div class="flex items-center gap-4 text-xs text-zinc-500 dark:text-zinc-400">
              <span class="flex items-center gap-1.5">
                <font-awesome-icon :icon="['fas', 'layer-group']" class="w-3 h-3" />
                {{ spec.modules }} {{ t('specializations.modules') }}
              </span>
              <span class="flex items-center gap-1.5">
                <font-awesome-icon :icon="['fas', 'clock']" class="w-3 h-3" />
                {{ spec.hours }}h
              </span>
              <span class="flex items-center gap-1.5">
                <font-awesome-icon :icon="['fas', 'signal']" class="w-3 h-3" />
                {{ levelLabel(spec.level) }}
              </span>
            </div>

            <button class="cta-button" :style="{ color: spec.accentColor, background: spec.accentColor + '12' }">
              {{ t('specializations.cta') }}
              <svg class="w-3.5 h-3.5 ml-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M9 5l7 7-7 7" />
              </svg>
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- Empty state -->
    <div v-if="filteredSpecs.length === 0" class="text-center py-16">
      <p class="text-zinc-500 dark:text-zinc-400">{{ t('specializations.empty') }}</p>
      <button class="mt-4 text-sm underline" :style="{ color: primaryColor }" @click="activeCategory = 'Todos'">
        {{ t('specializations.show_all') }}
      </button>
    </div>

    <!-- Bottom CTA -->
    <div class="mt-14 rounded-2xl overflow-hidden relative">
      <div class="bottom-cta-bg absolute inset-0"></div>
      <div class="relative z-10 px-8 py-12 text-center text-white">
        <h3 class="text-2xl font-bold mb-2">{{ t('specializations.cta_title') }}</h3>
        <p class="text-white/80 mb-6 max-w-lg mx-auto">{{ t('specializations.cta_description') }}</p>
        <button class="bottom-cta-button" @click="router.push({ name: 'bootcamps' })">
          {{ t('specializations.cta_button') }}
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
import { PhCertificate } from '@phosphor-icons/vue'

const { t } = useI18n()
const router = useRouter()
const { primaryColor } = useTenantColors()

const activeCategory = ref('Todos')

const specializations = [
  {
    id: 1,
    title: 'Especialização 1',
    description: 'Descrição de exemplo do conteúdo especialização 1. Texto genérico para ilustrar a apresentação do programa.',
    category: 'Categoria A',
    modules: 6,
    hours: 120,
    level: 3,
    prerequisites: ['Pré-requisito'],
    accentColor: '#6366f1',
    gradient: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
  },
  {
    id: 2,
    title: 'Especialização 2',
    description: 'Descrição de exemplo do conteúdo especialização 2. Texto genérico para ilustrar a apresentação do programa.',
    category: 'Categoria A',
    modules: 5,
    hours: 96,
    level: 3,
    prerequisites: ['Pré-requisito'],
    accentColor: '#06b6d4',
    gradient: 'linear-gradient(135deg, #06b6d4, #0ea5e9)',
  },
  {
    id: 3,
    title: 'Especialização 3',
    description: 'Descrição de exemplo do conteúdo especialização 3. Texto genérico para ilustrar a apresentação do programa.',
    category: 'Categoria B',
    modules: 4,
    hours: 72,
    level: 2,
    prerequisites: [],
    accentColor: '#10b981',
    gradient: 'linear-gradient(135deg, #10b981, #059669)',
  },
  {
    id: 4,
    title: 'Especialização 4',
    description: 'Descrição de exemplo do conteúdo especialização 4. Texto genérico para ilustrar a apresentação do programa.',
    category: 'Categoria C',
    modules: 5,
    hours: 88,
    level: 2,
    prerequisites: ['Pré-requisito'],
    accentColor: '#f59e0b',
    gradient: 'linear-gradient(135deg, #f59e0b, #f97316)',
  },
  {
    id: 5,
    title: 'Especialização 5',
    description: 'Descrição de exemplo do conteúdo especialização 5. Texto genérico para ilustrar a apresentação do programa.',
    category: 'Categoria D',
    modules: 4,
    hours: 80,
    level: 2,
    prerequisites: ['Pré-requisito'],
    accentColor: '#ec4899',
    gradient: 'linear-gradient(135deg, #ec4899, #a855f7)',
  },
  {
    id: 6,
    title: 'Especialização 6',
    description: 'Descrição de exemplo do conteúdo especialização 6. Texto genérico para ilustrar a apresentação do programa.',
    category: 'Categoria A',
    modules: 6,
    hours: 112,
    level: 3,
    prerequisites: ['Pré-requisito'],
    accentColor: '#8b5cf6',
    gradient: 'linear-gradient(135deg, #8b5cf6, #6366f1)',
  },
]

const categories = computed(() => ['Todos', ...new Set(specializations.map((s) => s.category))])

const filteredSpecs = computed(() =>
  activeCategory.value === 'Todos'
    ? specializations
    : specializations.filter((s) => s.category === activeCategory.value),
)

const totalModules = computed(() => specializations.reduce((s, sp) => s + sp.modules, 0))
const totalHours = computed(() => specializations.reduce((s, sp) => s + sp.hours, 0))

function levelLabel(level) {
  if (level === 1) return 'Iniciante'
  if (level === 2) return 'Intermediário'
  return 'Avançado'
}
</script>

<style scoped>
@keyframes fadeInUp {
  from { opacity: 0; transform: translateY(20px); }
  to   { opacity: 1; transform: translateY(0); }
}

/* Card */
.spec-card {
  position: relative;
  background: white;
  border-radius: 0.875rem;
  border: 1px solid #e4e4e7;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.05);
  overflow: hidden;
  display: flex;
  flex-direction: column;
  opacity: 0;
  animation: fadeInUp 0.5s cubic-bezier(0.22, 1, 0.36, 1) forwards;
  transition: box-shadow 0.2s, transform 0.2s;
}
.spec-card:hover {
  box-shadow: 0 8px 28px rgba(0, 0, 0, 0.1);
  transform: translateY(-2px);
}
.dark .spec-card {
  background: #3f3f46;
  border-color: #52525b;
}
.dark .spec-card:hover { box-shadow: 0 8px 28px rgba(0, 0, 0, 0.3); }

/* Category filter tabs */
.category-tab {
  padding: 0.4rem 1.1rem;
  font-size: 0.8rem;
  font-weight: 500;
  border-radius: 9999px;
  border: 1px solid #e4e4e7;
  background: white;
  color: #71717a;
  transition: all 0.15s;
  cursor: pointer;
}
.category-tab:hover  { border-color: v-bind('primaryColor'); color: v-bind('primaryColor'); }
.category-tab.active { background: v-bind('primaryColor'); border-color: v-bind('primaryColor'); color: white; font-weight: 600; }
.dark .category-tab  { background: #3f3f46; border-color: #52525b; color: #a1a1aa; }
.dark .category-tab.active { background: v-bind('primaryColor'); border-color: v-bind('primaryColor'); color: white; }

/* Category chip on card */
.category-chip {
  display: inline-flex;
  align-items: center;
  padding: 0.18rem 0.55rem;
  font-size: 0.68rem;
  font-weight: 600;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  border-radius: 9999px;
}

/* Module path */
.module-dot {
  width: 10px;
  height: 10px;
  border-radius: 9999px;
  flex-shrink: 0;
}
.module-connector {
  height: 2px;
  width: 16px;
  flex-shrink: 0;
}

/* Prerequisites */
.prereq-chip {
  font-size: 0.7rem;
  font-weight: 500;
  padding: 0.15rem 0.5rem;
  background: #f4f4f5;
  color: #71717a;
  border-radius: 9999px;
  border: 1px solid #e4e4e7;
}
.dark .prereq-chip {
  background: #52525b;
  color: #a1a1aa;
  border-color: #71717a;
}

/* CTA */
.cta-button {
  display: inline-flex;
  align-items: center;
  padding: 0.45rem 0.9rem;
  font-size: 0.8rem;
  font-weight: 600;
  border-radius: 0.5rem;
  transition: filter 0.15s, transform 0.1s;
  white-space: nowrap;
}
.cta-button:hover  { filter: brightness(0.92); transform: translateY(-1px); }
.cta-button:active { transform: translateY(0); }

/* Stats */
.stat-pill   { display: flex; flex-direction: column; align-items: center; gap: 0.1rem; }
.stat-number { font-size: 1.5rem; font-weight: 800; color: v-bind('primaryColor'); line-height: 1; }
.stat-label  { font-size: 0.7rem; font-weight: 500; text-transform: uppercase; letter-spacing: 0.06em; color: #a1a1aa; }

/* Bottom CTA */
.bottom-cta-bg {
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
