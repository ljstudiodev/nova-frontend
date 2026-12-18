<template>
  <div class="max-w-full mx-auto px-2 pb-2 min-h-screen">
    <PageHeader
      :title="t('exam_history.title')"
      :subtitle="t('exam_history.subtitle')"
      :show-breadcrumbs="true"
      :show-button="false"
    />

    <LoadingSpinner v-if="isLoading" />

    <AlertBox v-else-if="error" variant="error" :message="error" />

    <template v-else>
      <DataTable
        :columns="columns"
        :data="attempts"
        :empty-title="t('exam_history.empty_title')"
        :empty-description="t('exam_history.empty_description')"
      >
        <template #cell-exam="{ item }">
          <span class="text-sm font-medium text-zinc-800 dark:text-zinc-100">{{ item.exam?.name }}</span>
        </template>

        <template #cell-score="{ value }">
          <span class="text-sm text-zinc-600 dark:text-zinc-300">{{ value }}%</span>
        </template>

        <template #cell-passed="{ value }">
          <span
            class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium"
            :class="value
              ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400'
              : 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400'"
          >
            {{ value ? t('exam_history.status_passed') : t('exam_history.status_failed') }}
          </span>
        </template>

        <template #cell-completed_at="{ value }">
          <span class="text-sm text-zinc-500 dark:text-zinc-400 whitespace-nowrap">{{ formatBrDate(value) }}</span>
        </template>

        <template #pagination>
          <Pagination
            :current-page="pagination.currentPage"
            :total-pages="pagination.totalPages"
            :total="pagination.total"
            :per-page="10"
            @page-change="handlePageChange"
          />
        </template>
      </DataTable>
    </template>
  </div>
</template>

<script setup>
import { onMounted } from 'vue'
import { useI18n } from 'vue-i18n'
import { PageHeader } from '@/components/headers'
import { LoadingSpinner, AlertBox } from '@/components/feedback'
import { DataTable, Pagination } from '@/components/tables'
import { useAuthStore } from '@/stores/auth.store'
import { useListManager } from '@/composables/useListManager'
import { useExamAttemptsData } from '@/composables/useExamAttemptsData'

const { t } = useI18n()
const authStore = useAuthStore()

const {
  items: attempts,
  isLoading,
  error,
  pagination,
  setPaginationFromMeta,
  handlePageChange: goToPage,
} = useListManager()

const { fetchAttempts } = useExamAttemptsData({
  attempts, isLoading, error, setPaginationFromMeta, authStore, t,
})

// Backend já retorna datas pré-formatadas como "dd/mm/yyyy HH:mm:ss" —
// só pega a parte da data, sem re-parsear (ver ExamAttemptResource).
const formatBrDate = (value) => (value ? value.split(' ')[0] : '—')

const columns = [
  { key: 'exam', label: t('exam_history.col_exam'), align: 'left', width: '40%' },
  { key: 'score', label: t('exam_history.col_score'), align: 'left', width: '15%' },
  { key: 'passed', label: t('exam_history.col_status'), align: 'left', width: '20%' },
  { key: 'completed_at', label: t('exam_history.col_date'), align: 'left', width: '25%', nowrap: true },
]

const handlePageChange = (page) => goToPage(page, fetchAttempts)

onMounted(() => {
  fetchAttempts()
})
</script>
