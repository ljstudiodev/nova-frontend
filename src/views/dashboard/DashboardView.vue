<template>
  <div>
    <PageHeader :title="t(titleKey)" :subtitle="t(subtitleKey)" :show-breadcrumbs="true">
      <template #actions>
        <DropdownMenu>
          <DropdownMenuTrigger as-child>
            <button
              type="button"
              class="inline-flex items-center gap-2 px-5 py-2.5 bg-white dark:bg-zinc-50 text-zinc-900 dark:text-zinc-950 text-sm font-semibold rounded-lg shadow-lg hover:bg-zinc-100 dark:hover:bg-white hover:shadow-xl hover:-translate-y-px transition-all"
            >
              <font-awesome-icon :icon="['fas', 'download']" class="w-4 h-4" />
              {{ t('dashboard.export') }}
              <font-awesome-icon :icon="['fas', 'chevron-down']" class="w-3 h-3 opacity-60" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" class="w-48">
            <DropdownMenuItem @click="exportCsv">
              <font-awesome-icon :icon="['fas', 'file-csv']" class="w-4 h-4 mr-2" />
              {{ t('dashboard.export_csv') }}
            </DropdownMenuItem>
            <DropdownMenuItem @click="exportPdf">
              <font-awesome-icon :icon="['fas', 'file-pdf']" class="w-4 h-4 mr-2" />
              {{ t('dashboard.export_pdf') }}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </template>
    </PageHeader>

    <div class="print-area max-w-[1400px] mx-auto p-6">
      <!-- Print-only heading: the hero banner/breadcrumbs above are page
           chrome (hidden by the @media print rules in main.css, since
           they're outside .print-area) — a plain-text title stands in for
           them so the printed page/PDF isn't headerless. -->
      <div class="hidden print:block mb-6">
        <h1 class="text-2xl font-bold text-zinc-900">{{ t(titleKey) }}</h1>
        <p class="text-sm text-zinc-500">{{ t(subtitleKey) }}</p>
      </div>

      <div v-if="loading" class="flex items-center justify-center h-64">
        <div class="text-zinc-400">{{ t('dashboard.loading') }}</div>
      </div>

      <div v-else class="space-y-10">
        <!-- Highlights: the 4 numbers that matter at a glance. Everything
             else (all 14 stats) is still here — just in the full table
             below instead of repeating as cards. -->
        <section class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            v-for="card in highlightCards"
            :key="card.label"
            :label="card.label"
            :value="card.value"
            :icon="card.icon"
            :color-name="card.colorName"
            :suffix="card.suffix"
          />
        </section>

        <section class="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <RankingList
            :title="t('dashboard.most_acquired')"
            :items="mostAcquiredItems"
            :empty-label="t('dashboard.no_data')"
            color-name="violet"
          />
          <RankingList
            :title="t('dashboard.most_completed')"
            :items="mostCompletedItems"
            :empty-label="t('dashboard.no_data')"
            color-name="emerald"
          />
          <MonthlyLineChart
            :title="enrollmentsTitle"
            :data="enrollmentsChartData"
            :empty-label="t('dashboard.no_data')"
            color-name="red"
          >
            <template #actions>
              <PeriodSelector
                :model-value="enrollmentsGranularity"
                :options="periodOptions"
                :label="t('dashboard.period_label')"
                :disabled="enrollmentsLoading"
                @update:model-value="setEnrollmentsGranularity"
              />
            </template>
          </MonthlyLineChart>
          <MonthlyLineChart
            :title="activityTitle"
            :data="activityChartData"
            :empty-label="t('dashboard.no_data')"
            color-name="blue"
          >
            <template #actions>
              <PeriodSelector
                :model-value="activityGranularity"
                :options="periodOptions"
                :label="t('dashboard.period_label')"
                :disabled="activityLoading"
                @update:model-value="setActivityGranularity"
              />
            </template>
          </MonthlyLineChart>
        </section>

        <section>
          <h2 class="text-sm font-bold uppercase tracking-wide text-zinc-500 dark:text-zinc-400 mb-3">
            {{ t('dashboard.all_data_title') }}
          </h2>
          <MetricsTable :groups="metricsTableGroups" />
        </section>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted } from 'vue'
import { useI18n } from 'vue-i18n'
import { useDashboard } from '@/composables/useDashboard'
import { useDashboardScope } from '@/composables/useDashboardScope'
import { useAuthStore } from '@/stores/auth.store'
import { PageHeader } from '@/components/headers'
import { StatCard, MonthlyLineChart, PeriodSelector, MetricsTable, RankingList } from '@/components/dashboard'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'

const { t } = useI18n()
const authStore = useAuthStore()
const { scope, titleKey, subtitleKey } = useDashboardScope({ authStore })

const {
  loading,
  stats,
  mostAcquiredCourses,
  mostCompletedCourses,
  enrollmentsGranularity,
  activityGranularity,
  enrollmentsLoading,
  activityLoading,
  enrollmentsChartData,
  activityChartData,
  enrollmentsTitle,
  activityTitle,
  setEnrollmentsGranularity,
  setActivityGranularity,
  peopleRows,
  headlinePeople,
  loadDashboardData,
  exportCsv,
  exportPdf,
} = useDashboard({ scope })

// ── Top row: the 4 headline numbers. The first one depends on the dashboard
// scope (see useDashboardScope): "total de usuários" on the platform view,
// "total de alunos" on the scoped ones, since total_users isn't scoped
// server-side. ────────────────────────────────────────────────────────────
const highlightCards = computed(() => [
  { label: headlinePeople.value.label, value: headlinePeople.value.value, icon: 'users', colorName: 'blue' },
  { label: t('dashboard.total_courses'), value: stats.value.total_courses, icon: 'book', colorName: 'amber' },
  { label: t('dashboard.total_enrollments'), value: stats.value.total_enrollments, icon: 'graduation-cap', colorName: 'emerald' },
  { label: t('dashboard.total_exams'), value: stats.value.total_exams, icon: 'file-lines', colorName: 'red' },
])

// ── Full table: every stat the API returns, grouped by category — the
// category is a divider row inside MetricsTable, not a repeated column
// value, so there's no separate "category" field per row here. The "people"
// rows come from useDashboard, already filtered to what makes sense for the
// current scope (e.g. a Trainer only sees total_students). ──────────────────
const metricsTableGroups = computed(() => [
  {
    title: t('dashboard.group_people'),
    icon: 'users',
    rows: peopleRows.value.map(({ label, value }) => ({ label, value })),
  },
  {
    title: t('dashboard.group_content'),
    icon: 'book',
    rows: [
      { label: t('dashboard.total_courses'), value: stats.value.total_courses },
      { label: t('dashboard.total_modules'), value: stats.value.total_nodes },
      { label: t('dashboard.total_lessons'), value: stats.value.total_lessons },
      { label: t('dashboard.avg_lessons'), value: stats.value.average_lessons_per_course },
    ],
  },
  {
    title: t('dashboard.group_enrollment'),
    icon: 'graduation-cap',
    rows: [
      { label: t('dashboard.total_enrollments'), value: stats.value.total_enrollments },
      { label: t('dashboard.completion_rate'), value: `${stats.value.completion_rate.toLocaleString('pt-BR')}%` },
    ],
  },
  {
    title: t('dashboard.group_exams'),
    icon: 'file-lines',
    rows: [
      { label: t('dashboard.total_exams'), value: stats.value.total_exams },
      { label: t('dashboard.total_exam_attempts'), value: stats.value.total_exam_attempts },
      { label: t('dashboard.exam_pass_rate'), value: `${stats.value.exam_pass_rate.toLocaleString('pt-BR')}%` },
    ],
  },
].map((group) => ({
  ...group,
  rows: group.rows.map((row) => ({
    ...row,
    value: typeof row.value === 'number' ? row.value.toLocaleString('pt-BR') : row.value,
  })),
})))

// ── Rankings & charts — reshaped from composable state into the plain
// {label, value} shape the reusable components expect. ──────────────────
const mostAcquiredItems = computed(() =>
  mostAcquiredCourses.value.map((course) => ({
    label: course.name,
    value: course.courses_acquired,
    suffix: ` ${t('dashboard.acquisitions_suffix')}`,
    thumbnail: course.thumbnail_path ?? null,
  })),
)

const mostCompletedItems = computed(() =>
  mostCompletedCourses.value.map((course) => ({
    label: course.name,
    value: course.completions,
    suffix: ` ${t('dashboard.completions_suffix')}`,
  })),
)

const periodOptions = computed(() => [
  { value: 'day', label: t('dashboard.period_day') },
  { value: 'week', label: t('dashboard.period_week') },
  { value: 'month', label: t('dashboard.period_month') },
])

onMounted(() => {
  loadDashboardData()
})
</script>
