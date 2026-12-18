<template>
  <div class="max-w-full mx-auto px-2 pb-12 min-h-screen">
    <PageHeader
      :title="t('bootcamps.title')"
      :subtitle="t('bootcamps.subtitle')"
      :show-breadcrumbs="true"
    />

    <!-- Intro strip -->
    <div class="mb-8 text-center max-w-2xl mx-auto">
      <p class="text-zinc-600 dark:text-zinc-400 text-base leading-relaxed">
        {{ t('bootcamps.intro') }}
      </p>
      <div class="flex items-center justify-center gap-8 mt-5">
        <div class="stat-pill">
          <span class="stat-number">{{ bootcamps.length }}</span>
          <span class="stat-label">{{ t('bootcamps.stat_programs') }}</span>
        </div>
        <div class="h-8 w-px bg-zinc-200 dark:bg-zinc-600"></div>
        <div class="stat-pill">
          <span class="stat-number">{{ totalSpots }}</span>
          <span class="stat-label">{{ t('bootcamps.stat_spots') }}</span>
        </div>
        <div class="h-8 w-px bg-zinc-200 dark:bg-zinc-600"></div>
        <div class="stat-pill">
          <span class="stat-number">{{ avgWeeks }}sem</span>
          <span class="stat-label">{{ t('bootcamps.stat_avg') }}</span>
        </div>
      </div>
    </div>

    <!-- Format filter -->
    <div class="flex items-center gap-2 mb-7 flex-wrap">
      <button
        v-for="fmt in formats"
        :key="fmt.value"
        @click="activeFormat = fmt.value"
        class="format-tab"
        :class="{ active: activeFormat === fmt.value }"
      >
        {{ fmt.label }}
      </button>
    </div>

    <!-- Cards -->
    <div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
      <div
        v-for="(bc, index) in filteredBootcamps"
        :key="bc.id"
        class="bootcamp-card"
        :style="{ animationDelay: `${index * 0.08}s` }"
      >
        <!-- Header banner -->
        <div
          class="relative h-40 flex items-end overflow-hidden"
          :style="{ background: bc.gradient }"
        >
          <div class="banner-noise absolute inset-0"></div>
          <div class="banner-grid absolute inset-0"></div>

          <!-- Format badge -->
          <span class="format-badge absolute top-3 left-3" :class="formatClass(bc.format)">
            {{ formatLabel(bc.format) }}
          </span>

          <!-- Duration badge -->
          <span class="duration-badge absolute top-3 right-3">
            {{ bc.durationWeeks }} {{ t('bootcamps.weeks') }}
          </span>

          <!-- Icon centered -->
          <div class="absolute inset-0 flex items-center justify-center">
            <component :is="bc.iconComponent" class="w-14 h-14 text-white/90" weight="bold" />
          </div>

          <!-- Bottom title overlay -->
          <div class="relative z-10 w-full px-4 pb-3 pt-8 bg-gradient-to-t from-black/40 to-transparent">
            <h2 class="text-white font-bold text-base leading-tight">{{ bc.title }}</h2>
          </div>
        </div>

        <!-- Body -->
        <div class="p-5 flex flex-col flex-1 bg-white dark:bg-zinc-700">
          <p class="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed mb-4 line-clamp-3">
            {{ bc.description }}
          </p>

          <!-- Meta row -->
          <div class="flex items-center gap-4 text-xs text-zinc-500 dark:text-zinc-400 mb-4">
            <span class="flex items-center gap-1.5">
              <font-awesome-icon :icon="['fas', 'clock']" class="w-3 h-3" />
              {{ bc.totalHours }}h {{ t('bootcamps.total') }}
            </span>
            <span class="flex items-center gap-1.5">
              <font-awesome-icon :icon="['fas', 'calendar']" class="w-3 h-3" />
              {{ bc.nextCohort }}
            </span>
          </div>

          <!-- Spots bar -->
          <div class="mb-5">
            <div class="flex items-center justify-between text-xs mb-1.5">
              <span class="text-zinc-500 dark:text-zinc-400">{{ t('bootcamps.spots_left') }}</span>
              <span
                class="font-semibold"
                :style="{ color: spotsColor(bc) }"
              >
                {{ bc.spotsLeft }} {{ t('bootcamps.of') }} {{ bc.spotsTotal }}
              </span>
            </div>
            <div class="h-1.5 rounded-full bg-zinc-200 dark:bg-zinc-600 overflow-hidden">
              <div
                class="h-full rounded-full transition-all duration-500"
                :style="{ width: `${(bc.spotsLeft / bc.spotsTotal) * 100}%`, background: spotsColor(bc) }"
              ></div>
            </div>
          </div>

          <div class="flex-grow"></div>

          <!-- CTA -->
          <button class="cta-button" :style="{ background: bc.gradient }">
            {{ t('bootcamps.cta') }}
            <svg class="w-4 h-4 ml-1.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7" />
            </svg>
          </button>
        </div>
      </div>
    </div>

    <!-- Empty state -->
    <div v-if="filteredBootcamps.length === 0" class="text-center py-16">
      <p class="text-zinc-500 dark:text-zinc-400">{{ t('bootcamps.empty') }}</p>
      <button class="mt-4 text-sm underline" :style="{ color: primaryColor }" @click="activeFormat = 'all'">
        {{ t('bootcamps.show_all') }}
      </button>
    </div>

    <!-- Bottom CTA -->
    <div class="mt-14 rounded-2xl overflow-hidden relative">
      <div class="bottom-cta-bg absolute inset-0"></div>
      <div class="relative z-10 px-8 py-12 text-center text-white">
        <h3 class="text-2xl font-bold mb-2">{{ t('bootcamps.cta_title') }}</h3>
        <p class="text-white/80 mb-6 max-w-lg mx-auto">{{ t('bootcamps.cta_description') }}</p>
        <button class="bottom-cta-button" @click="router.push({ name: 'career-paths' })">
          {{ t('bootcamps.cta_button') }}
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
import { PhStar, PhCube, PhCircle, PhHexagon, PhTriangle } from '@phosphor-icons/vue'

const { t } = useI18n()
const router = useRouter()
const { primaryColor } = useTenantColors()

const activeFormat = ref('all')

const formats = [
  { value: 'all', label: 'Todos os formatos' },
  { value: 'live', label: 'Ao vivo' },
  { value: 'hybrid', label: 'Híbrido' },
  { value: 'recorded', label: 'Gravado' },
]

const bootcamps = [
  {
    id: 1,
    title: 'Bootcamp 1',
    description: 'Descrição de exemplo do conteúdo bootcamp 1. Texto genérico para ilustrar a apresentação do programa.',
    format: 'live',
    durationWeeks: 12,
    totalHours: 320,
    nextCohort: '02/jun/2025',
    spotsTotal: 30,
    spotsLeft: 7,
    gradient: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
    accentColor: '#6366f1',
    iconComponent: PhStar,
  },
  {
    id: 2,
    title: 'Bootcamp 2',
    description: 'Descrição de exemplo do conteúdo bootcamp 2. Texto genérico para ilustrar a apresentação do programa.',
    format: 'live',
    durationWeeks: 16,
    totalHours: 400,
    nextCohort: '16/jun/2025',
    spotsTotal: 25,
    spotsLeft: 15,
    gradient: 'linear-gradient(135deg, #06b6d4, #0ea5e9)',
    accentColor: '#06b6d4',
    iconComponent: PhCube,
  },
  {
    id: 3,
    title: 'Bootcamp 3',
    description: 'Descrição de exemplo do conteúdo bootcamp 3. Texto genérico para ilustrar a apresentação do programa.',
    format: 'hybrid',
    durationWeeks: 8,
    totalHours: 200,
    nextCohort: '09/jun/2025',
    spotsTotal: 35,
    spotsLeft: 20,
    gradient: 'linear-gradient(135deg, #ec4899, #a855f7)',
    accentColor: '#ec4899',
    iconComponent: PhCircle,
  },
  {
    id: 4,
    title: 'Bootcamp 4',
    description: 'Descrição de exemplo do conteúdo bootcamp 4. Texto genérico para ilustrar a apresentação do programa.',
    format: 'live',
    durationWeeks: 10,
    totalHours: 240,
    nextCohort: '23/jun/2025',
    spotsTotal: 20,
    spotsLeft: 4,
    gradient: 'linear-gradient(135deg, #10b981, #059669)',
    accentColor: '#10b981',
    iconComponent: PhHexagon,
  },
  {
    id: 5,
    title: 'Bootcamp 5',
    description: 'Descrição de exemplo do conteúdo bootcamp 5. Texto genérico para ilustrar a apresentação do programa.',
    format: 'hybrid',
    durationWeeks: 8,
    totalHours: 180,
    nextCohort: '07/jul/2025',
    spotsTotal: 15,
    spotsLeft: 3,
    gradient: 'linear-gradient(135deg, #ef4444, #dc2626)',
    accentColor: '#ef4444',
    iconComponent: PhHexagon,
  },
  {
    id: 6,
    title: 'Bootcamp 6',
    description: 'Descrição de exemplo do conteúdo bootcamp 6. Texto genérico para ilustrar a apresentação do programa.',
    format: 'recorded',
    durationWeeks: 6,
    totalHours: 144,
    nextCohort: 'Disponível agora',
    spotsTotal: 50,
    spotsLeft: 50,
    gradient: 'linear-gradient(135deg, #f59e0b, #f97316)',
    accentColor: '#f59e0b',
    iconComponent: PhTriangle,
  },
]

const filteredBootcamps = computed(() =>
  activeFormat.value === 'all'
    ? bootcamps
    : bootcamps.filter((b) => b.format === activeFormat.value),
)

const totalSpots = computed(() => bootcamps.reduce((s, b) => s + b.spotsLeft, 0))
const avgWeeks = computed(() => Math.round(bootcamps.reduce((s, b) => s + b.durationWeeks, 0) / bootcamps.length))

function spotsColor(bc) {
  const ratio = bc.spotsLeft / bc.spotsTotal
  if (ratio <= 0.2) return '#ef4444'
  if (ratio <= 0.4) return '#f59e0b'
  return bc.accentColor
}

function formatLabel(format) {
  if (format === 'live') return 'Ao vivo'
  if (format === 'hybrid') return 'Híbrido'
  return 'Gravado'
}

function formatClass(format) {
  if (format === 'live') return 'format-live'
  if (format === 'hybrid') return 'format-hybrid'
  return 'format-recorded'
}
</script>

<style scoped>
@keyframes fadeInUp {
  from { opacity: 0; transform: translateY(24px); }
  to   { opacity: 1; transform: translateY(0); }
}

/* Card */
.bootcamp-card {
  border-radius: 0.875rem;
  border: 1px solid #e4e4e7;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.06);
  overflow: hidden;
  display: flex;
  flex-direction: column;
  opacity: 0;
  animation: fadeInUp 0.5s cubic-bezier(0.22, 1, 0.36, 1) forwards;
  transition: box-shadow 0.2s, transform 0.2s;
}
.bootcamp-card:hover {
  box-shadow: 0 10px 32px rgba(0, 0, 0, 0.12);
  transform: translateY(-3px);
}
.dark .bootcamp-card { border-color: #52525b; }
.dark .bootcamp-card:hover { box-shadow: 0 10px 32px rgba(0, 0, 0, 0.35); }

/* Banner textures */
.banner-noise {
  background-image: url("data:image/svg+xml,%3Csvg width='80' height='80' xmlns='http://www.w3.org/2000/svg'%3E%3Cdefs%3E%3Cpattern id='g' x='0' y='0' width='80' height='80' patternUnits='userSpaceOnUse'%3E%3Ccircle cx='20' cy='20' r='1.2' fill='rgba(255,255,255,0.07)'/%3E%3Ccircle cx='60' cy='20' r='0.8' fill='rgba(0,0,0,0.05)'/%3E%3Ccircle cx='40' cy='40' r='1' fill='rgba(255,255,255,0.06)'/%3E%3Ccircle cx='20' cy='60' r='0.8' fill='rgba(0,0,0,0.04)'/%3E%3Ccircle cx='60' cy='60' r='1.2' fill='rgba(255,255,255,0.08)'/%3E%3C/pattern%3E%3C/defs%3E%3Crect width='80' height='80' fill='url(%23g)'/%3E%3C/svg%3E");
  opacity: 0.8;
  pointer-events: none;
}
.banner-grid {
  background-image:
    repeating-linear-gradient(0deg, transparent, transparent 20px, rgba(255,255,255,0.04) 20px, rgba(255,255,255,0.04) 21px),
    repeating-linear-gradient(90deg, transparent, transparent 20px, rgba(255,255,255,0.04) 20px, rgba(255,255,255,0.04) 21px);
  pointer-events: none;
}

/* Format badges */
.format-badge {
  font-size: 0.65rem;
  font-weight: 700;
  letter-spacing: 0.07em;
  text-transform: uppercase;
  padding: 0.2rem 0.55rem;
  border-radius: 9999px;
  backdrop-filter: blur(4px);
  z-index: 10;
}
.format-live    { background: rgba(16,185,129,0.85); color: white; }
.format-hybrid  { background: rgba(245,158,11,0.85); color: white; }
.format-recorded{ background: rgba(99,102,241,0.85); color: white; }

/* Duration badge */
.duration-badge {
  font-size: 0.7rem;
  font-weight: 700;
  color: white;
  background: rgba(0,0,0,0.35);
  padding: 0.2rem 0.6rem;
  border-radius: 9999px;
  backdrop-filter: blur(4px);
  z-index: 10;
}

/* Format filter tabs */
.format-tab {
  padding: 0.4rem 1rem;
  font-size: 0.8rem;
  font-weight: 500;
  border-radius: 9999px;
  border: 1px solid #e4e4e7;
  background: white;
  color: #71717a;
  transition: all 0.15s;
  cursor: pointer;
}
.format-tab:hover  { border-color: v-bind('primaryColor'); color: v-bind('primaryColor'); }
.format-tab.active { background: v-bind('primaryColor'); border-color: v-bind('primaryColor'); color: white; font-weight: 600; }
.dark .format-tab  { background: #3f3f46; border-color: #52525b; color: #a1a1aa; }
.dark .format-tab.active { background: v-bind('primaryColor'); border-color: v-bind('primaryColor'); color: white; }

/* CTA button */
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
.cta-button:hover  { filter: brightness(1.08); transform: translateY(-1px); }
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
