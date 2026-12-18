<template>
  <div class="max-w-full mx-auto px-2 pb-2 min-h-screen bg-zinc-50 dark:bg-zinc-800">
    <PageHeader
      :title="t('system.logs.title')"
      :subtitle="t('activity.logs.subtitle')"
      :show-breadcrumbs="true"
      :show-button="false"
    />

    <FilterBar
      layout="custom"
      custom-grid="grid-cols-1 md:grid-cols-[1fr_1fr_auto]"
      :has-filters="hasActiveFilters"
      :clear-button-text="t('activity.logs.clear')"
      @clear="handleClear"
    >
      <FormSelect
        v-model="filters.activity_type"
        :label="t('activity.logs.filter_type')"
        :options="typeOptions"
        option-value="value"
        option-label="label"
        :placeholder="t('activity.logs.filter_type_all')"
        @change="handleSearch"
      />

      <FormInput
        v-model="filters.ip_address"
        :label="t('activity.logs.filter_ip')"
        :placeholder="t('activity.logs.filter_ip_placeholder')"
        @input="handleDebouncedSearch"
      />
    </FilterBar>

    <LoadingSpinner v-if="isLoading" />

    <AlertBox v-else-if="error" variant="error" :message="error" />

    <DataTable
      v-else
      :columns="columns"
      :data="activities"
      :empty-title="t('activity.logs.empty_title')"
      :empty-description="
        hasActiveFilters
          ? t('activity.logs.empty_description_filtered')
          : t('activity.logs.empty_description')
      "
    >
      <template #cell-created_at="{ value }">
        <span class="text-sm text-zinc-500 dark:text-zinc-400 whitespace-nowrap">{{ value }}</span>
      </template>

      <template #cell-user="{ item }">
        <div v-if="item.user" class="min-w-0">
          <p class="text-sm font-medium text-zinc-800 dark:text-zinc-100 truncate">{{ item.user.name }}</p>
          <p class="text-xs text-zinc-500 dark:text-zinc-400 truncate">{{ item.user.email }}</p>
        </div>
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

      <template #cell-ip_address="{ value }">
        <span class="text-sm font-mono text-zinc-600 dark:text-zinc-300">{{ value || '—' }}</span>
      </template>

      <template #pagination>
        <Pagination
          :current-page="pagination.currentPage"
          :total-pages="pagination.totalPages"
          :total="pagination.total"
          :per-page="20"
          @page-change="handlePageChange"
        />
      </template>
    </DataTable>
  </div>
</template>

<script setup>
import { computed, onMounted } from 'vue'
import { useI18n } from 'vue-i18n'
import { PageHeader } from '@/components/headers'
import { LoadingSpinner, AlertBox } from '@/components/feedback'
import { FilterBar, FormInput, FormSelect } from '@/components/forms'
import { DataTable, Pagination } from '@/components/tables'
import { useListManager } from '@/composables/useListManager'
import { useActivityLog, ACTIVITY_TYPES } from '@/composables/useActivityLog'

const { t } = useI18n()

const {
  items: activities,
  isLoading,
  error,
  filters,
  hasActiveFilters,
  pagination,
  setPaginationFromMeta,
  debouncedSearch,
  clearFilters,
  handlePageChange: goToPage,
} = useListManager({ activity_type: '', ip_address: '' })

const { loadActivities, typeLabel, typeBadgeClass, sourceLabel, describeActivity } = useActivityLog({
  items: activities,
  isLoading,
  error,
  filters,
  setPaginationFromMeta,
  t,
})

const typeOptions = computed(() =>
  ACTIVITY_TYPES.map((value) => ({ value, label: typeLabel(value) })),
)

const columns = computed(() => [
  { key: 'created_at', label: t('activity.logs.col_date'), align: 'left', width: '15%', nowrap: true },
  { key: 'user', label: t('activity.logs.col_user'), align: 'left', width: '22%' },
  { key: 'activity_type', label: t('activity.logs.col_type'), align: 'left', width: '12%' },
  { key: 'source', label: t('activity.logs.col_source'), align: 'left', width: '13%' },
  { key: 'reference', label: t('activity.logs.col_reference'), align: 'left', width: '24%' },
  { key: 'ip_address', label: t('activity.logs.col_ip'), align: 'left', width: '14%' },
])

const handleSearch = () => loadActivities()
const handleDebouncedSearch = () => debouncedSearch(handleSearch)
const handleClear = () => clearFilters(handleSearch)
const handlePageChange = (page) => goToPage(page, loadActivities)

onMounted(() => loadActivities())
</script>
