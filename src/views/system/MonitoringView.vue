<template>
  <div class="max-w-full mx-auto px-2 pb-2 min-h-screen bg-zinc-50 dark:bg-zinc-800">
    <PageHeader
      :title="t('system.monitoring.title')"
      :subtitle="t('activity.monitoring.subtitle')"
      :show-breadcrumbs="true"
      :show-button="false"
    />

    <div class="max-w-[1400px] mx-auto p-6 space-y-8">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <p class="text-sm text-zinc-500 dark:text-zinc-400" data-testid="monitoring-updated">
          <template v-if="lastUpdatedLabel">
            {{ t('activity.monitoring.updated_at', { time: lastUpdatedLabel }) }}
            · {{ t('activity.monitoring.auto_refresh_hint') }}
          </template>
        </p>
        <button
          type="button"
          class="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg border border-zinc-300 dark:border-zinc-600 text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          :disabled="isLoading"
          @click="refresh"
        >
          <font-awesome-icon :icon="['fas', 'rotate']" :class="{ 'animate-spin': isLoading }" class="w-4 h-4" />
          {{ isLoading ? t('activity.monitoring.refreshing') : t('activity.monitoring.refresh') }}
        </button>
      </div>

      <AlertBox v-if="error" variant="error" :message="error" />

      <section class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <StatCard
          :label="t('activity.monitoring.total')"
          :value="total"
          icon="chart-line"
          color-name="blue"
        />
        <StatCard
          v-for="card in typeCards"
          :key="card.type"
          :label="typeLabel(card.type)"
          :value="counts[card.type]"
          :icon="card.icon"
          :color-name="card.colorName"
        />
      </section>

      <section>
        <h2 class="text-sm font-bold uppercase tracking-wide text-zinc-500 dark:text-zinc-400 mb-3">
          {{ t('activity.monitoring.recent_title') }}
        </h2>

        <DataTable
          :columns="columns"
          :data="recent"
          :empty-title="t('activity.monitoring.recent_empty')"
          :empty-description="''"
        >
          <template #cell-created_at="{ value }">
            <span class="text-sm text-zinc-500 dark:text-zinc-400 whitespace-nowrap">{{ value }}</span>
          </template>

          <template #cell-user="{ item }">
            <span v-if="item.user" class="text-sm font-medium text-zinc-800 dark:text-zinc-100">
              {{ item.user.name }}
            </span>
            <span v-else class="text-sm text-zinc-400">—</span>
          </template>

          <template #cell-activity_type="{ value }">
            <span
              class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium"
              :class="typeBadgeClass(value)"
            >
              {{ typeLabel(value) }}
            </span>
          </template>

          <template #cell-source="{ item }">
            <span class="text-sm text-zinc-600 dark:text-zinc-300">{{ sourceLabel(item) }}</span>
          </template>

          <template #cell-reference="{ item }">
            <span class="text-sm text-zinc-600 dark:text-zinc-300">{{ describeActivity(item) }}</span>
          </template>
        </DataTable>
      </section>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, onBeforeUnmount } from 'vue'
import { useI18n } from 'vue-i18n'
import { PageHeader } from '@/components/headers'
import { AlertBox } from '@/components/feedback'
import { StatCard } from '@/components/dashboard'
import { DataTable } from '@/components/tables'
import { useActivityMonitoring } from '@/composables/useActivityMonitoring'

const { t } = useI18n()

const {
  counts,
  total,
  recent,
  lastUpdatedLabel,
  isLoading,
  error,
  refresh,
  start,
  stop,
  typeLabel,
  typeBadgeClass,
  sourceLabel,
  describeActivity,
} = useActivityMonitoring({ t })

const typeCards = [
  { type: 'CREATE', icon: 'plus', colorName: 'emerald' },
  { type: 'UPDATE', icon: 'pen', colorName: 'amber' },
  { type: 'DELETE', icon: 'trash', colorName: 'red' },
]

const columns = computed(() => [
  { key: 'created_at', label: t('activity.logs.col_date'), align: 'left', width: '18%', nowrap: true },
  { key: 'user', label: t('activity.logs.col_user'), align: 'left', width: '22%' },
  { key: 'activity_type', label: t('activity.logs.col_type'), align: 'left', width: '16%' },
  { key: 'source', label: t('activity.logs.col_source'), align: 'left', width: '14%' },
  { key: 'reference', label: t('activity.logs.col_reference'), align: 'left', width: '30%' },
])

onMounted(start)
onBeforeUnmount(stop)
</script>
