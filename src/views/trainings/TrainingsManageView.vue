<template>
  <div class="max-w-full mx-auto px-2 pb-2 min-h-screen bg-zinc-50 dark:bg-zinc-800">
    <PageHeader
      :title="t('trainings_manage.title')"
      :subtitle="t('trainings_manage.subtitle')"
      :show-breadcrumbs="true"
      :show-button="true"
      :button-text="t('trainings_manage.new_training')"
      @action-click="router.push({ name: 'admin-trainings-create' })"
    />

    <FilterBar
      layout="custom"
      custom-grid="grid-cols-1 md:grid-cols-[1fr_1fr_1fr_1fr_auto_auto]"
      :has-filters="hasActiveFilters"
      :clear-button-text="t('trainings_manage.clear_filters')"
      show-date-range
      :date-range="filters.dateRange"
      @update:date-range="filters.dateRange = $event"
      @clear="clearFilters"
    >
      <FormInput
        v-model="filters.name"
        :label="t('trainings_manage.filter_name')"
        :placeholder="t('trainings_manage.filter_name_placeholder')"
        @input="debouncedSearch"
      />

      <FormSelect
        v-model="filters.entity_id"
        :label="t('trainings_manage.filter_entity')"
        :options="entitiesList"
        option-value="id"
        option-label="name"
        :placeholder="t('trainings_manage.select_placeholder')"
        :empty-label="t('trainings_manage.all_entities')"
        searchable
        @change="handleSearch"
      />

      <FormSelect
        v-model="filters.training_type"
        :label="t('trainings_manage.filter_type')"
        :options="trainingTypes"
        option-value="value"
        option-label="label"
        :placeholder="t('trainings_manage.select_placeholder')"
        :empty-label="t('trainings_manage.all_types')"
        @change="handleSearch"
      />

    <template #actions>
      <div class="flex items-end justify-end">
        <ViewToggle v-model="viewMode" />
      </div>
    </template>
    </FilterBar>

    <LoadingSpinner v-if="isLoading" />

    <AlertBox v-else-if="hasError" variant="error" :message="hasError" />

    <template v-else>
      <DataTable
        v-if="viewMode === 'table'"
        :columns="columns"
        :data="trainingsList"
        :empty-title="t('trainings_manage.empty_title')"
        :empty-description="t('trainings_manage.empty_description')"
        :empty-action-text="t('trainings_manage.new_training')"
        @empty-action-click="router.push({ name: 'admin-trainings-create' })"
      >
        <template #cell-name="{ value }">
          <div class="text-sm font-medium text-zinc-900 dark:text-zinc-50">
            {{ value }}
          </div>
        </template>

        <template #cell-training_type="{ value }">
          <BaseBadge variant="primary" :text="getTrainingTypeLabel(value)" />
        </template>

        <template #cell-entity="{ item }">
          <span class="text-sm text-zinc-700 dark:text-zinc-200">
            {{ item.entity?.name || '-' }}
          </span>
        </template>

        <template #cell-training_dependency_id="{ value }">
          <span class="text-sm text-zinc-500 dark:text-zinc-300">
            {{ value || '-' }}
          </span>
        </template>

        <template #cell-created_at="{ value }">
          <span class="text-sm text-zinc-500 dark:text-zinc-400 whitespace-nowrap">
            {{ formatDate(value) }}
          </span>
        </template>

        <template #cell-actions="{ item }">
          <TableActions
            :item="item"
            :show-view="false"
            @edit="router.push({ name: 'admin-trainings-edit', params: { id: item.id } })"
            @delete="confirmDelete(item)"
          />
        </template>

        <template #pagination>
          <Pagination
            :current-page="pagination.current_page"
            :total-pages="pagination.last_page"
            :total="pagination.total"
            :per-page="pagination.per_page"
            @page-change="goToPage"
          />
        </template>
      </DataTable>

      <div v-else>
        <div
          v-if="trainingsList.length > 0"
          class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6"
        >
          <TrainingCard
            v-for="training in trainingsList"
            :key="training.id"
            :training="training"
            :get-training-type-label="getTrainingTypeLabel"
            @view-details="router.push({ name: 'admin-trainings-edit', params: { id: training.id } })"
            @edit="router.push({ name: 'admin-trainings-edit', params: { id: training.id } })"
            @delete="confirmDelete(training)"
          />
        </div>

        <EmptyState
          v-else
          :title="t('trainings_manage.empty_title')"
          :description="
            hasActiveFilters
              ? t('trainings_manage.empty_description_filtered')
              : t('trainings_manage.empty_description')
          "
        >
          <template #actions>
            <BaseButton variant="primary" @click="router.push({ name: 'admin-trainings-create' })">
              <PhPlus :size="18" weight="bold" />
              {{ t('trainings_manage.new_training') }}
            </BaseButton>
          </template>
        </EmptyState>

        <div v-if="trainingsList.length > 0" class="mt-6">
          <Pagination
            :current-page="pagination.current_page"
            :total-pages="pagination.last_page"
            :total="pagination.total"
            :per-page="pagination.per_page"
            @page-change="goToPage"
          />
        </div>
      </div>
    </template>

    <ConfirmModal
      v-model="showDeleteModal"
      :title="t('trainings_manage.delete_title')"
      :confirm-text="t('trainings_manage.delete_confirm')"
      :cancel-text="t('trainings_manage.cancel')"
      :loading="isDeletingTraining"
      @confirm="handleDelete"
      @cancel="showDeleteModal = false"
    >
      {{ t('trainings_manage.delete_message_before') }}
      <strong class="text-zinc-900 dark:text-zinc-100">{{ trainingToDelete?.name }}</strong
      >{{ t('trainings_manage.delete_message_after') }}
    </ConfirmModal>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { PhPlus } from '@phosphor-icons/vue'
import { useTenantColors } from '@/composables/useTenantColors'
import { useTrainingStore } from '@/stores/training.store'
import { useToast } from '@/composables/useToast'
import { formatDate } from '@/lib/utils'
import { PageHeader } from '@/components/headers'
import { BaseBadge } from '@/components/badges'
import { BaseButton } from '@/components/buttons'
import { ConfirmModal } from '@/components/modals'
import { FormInput, FormSelect, FilterBar } from '@/components/forms'
import { LoadingSpinner, AlertBox, EmptyState } from '@/components/feedback'
import { DataTable, TableActions, Pagination } from '@/components/tables'
import { ViewToggle } from '@/components/forms'
import { TrainingCard } from '@/components/cards'

const { primaryColor } = useTenantColors()
const { t } = useI18n()

const router = useRouter()
const trainingStore = useTrainingStore()
const toast = useToast()

const viewMode = ref('table')
const showDeleteModal = ref(false)
const trainingToDelete = ref(null)
const isDeletingTraining = ref(false)
let searchTimeout = null

const initialFilters = {
  name: '',
  entity_id: null,
  training_type: null,
  dateRange: null,
}

const filters = ref({ ...initialFilters })

const hasActiveFilters = computed(() => {
  return (
    filters.value.name !== initialFilters.name ||
    filters.value.entity_id !== initialFilters.entity_id ||
    filters.value.training_type !== initialFilters.training_type ||
    filters.value.dateRange !== initialFilters.dateRange
  )
})

const trainingsList = computed(() => trainingStore.trainingsList)
const entitiesList = computed(() => trainingStore.entitiesList)
const trainingTypes = computed(() => trainingStore.trainingTypes)
const isLoading = computed(() => trainingStore.isLoading)
const hasError = computed(() => trainingStore.hasError)
const pagination = computed(() => trainingStore.pagination)

const columns = computed(() => [
  { key: 'id', label: 'ID', align: 'left', nowrap: true },
  { key: 'name', label: t('trainings_manage.col_name'), align: 'left', fontWeight: 'medium' },
  { key: 'training_type', label: t('trainings_manage.col_type'), align: 'left', nowrap: true },
  { key: 'entity', label: t('trainings_manage.col_entity'), align: 'left', nowrap: true },
  { key: 'training_dependency_id', label: t('trainings_manage.col_dependency'), align: 'left', nowrap: true },
  { key: 'created_at', label: t('trainings_manage.col_created_at'), align: 'left', nowrap: true },
  { key: 'actions', label: t('trainings_manage.col_actions'), align: 'right', nowrap: true },
])

const getTrainingTypeLabel = (value) => {
  return trainingStore.getTrainingTypeLabel(value)
}

const toDateString = (date) => new Date(date).toISOString().split('T')[0]

const handleSearch = () => {
  const apiFilters = { ...filters.value }
  if (apiFilters.dateRange?.length === 2) {
    apiFilters.created_at = [toDateString(apiFilters.dateRange[0]), toDateString(apiFilters.dateRange[1])]
  }
  delete apiFilters.dateRange
  trainingStore.fetchTrainings(apiFilters)
}

const debouncedSearch = () => {
  if (searchTimeout) {
    clearTimeout(searchTimeout)
  }
  searchTimeout = setTimeout(() => {
    handleSearch()
  }, 500)
}

const clearFilters = () => {
  filters.value = { ...initialFilters }
  handleSearch()
}

const goToPage = (page) => {
  trainingStore.fetchTrainings({ ...filters.value, page })
}

const confirmDelete = (training) => {
  trainingToDelete.value = training
  showDeleteModal.value = true
}

const handleDelete = async () => {
  try {
    isDeletingTraining.value = true
    await trainingStore.deleteTraining(trainingToDelete.value.id)
    showDeleteModal.value = false
    trainingToDelete.value = null
  } catch (error) {
    toast.error(t('trainings_manage.error_delete') || 'Erro ao excluir categoria. Tente novamente.')
  } finally {
    isDeletingTraining.value = false
  }
}

onMounted(async () => {
  await trainingStore.fetchEntities()
  await trainingStore.fetchTrainings()
})
</script>

