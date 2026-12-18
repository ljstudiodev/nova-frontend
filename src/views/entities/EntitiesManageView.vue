<template>
  <div class="max-w-full mx-auto px-2 pb-2 min-h-screen">
    <PageHeader
      :title="t('entities_manage.title')"
      :subtitle="t('entities_manage.subtitle')"
      :show-button="true"
      :show-breadcrumbs="true"
      :button-text="t('entities_manage.new')"
      @action-click="openModal()"
    />

    <FilterBar
      layout="custom"
      custom-grid="grid-cols-1 md:grid-cols-[1fr_1fr_1fr_auto_auto]"
      :has-filters="hasActiveFilters"
      :clear-button-text="t('entities_manage.clear')"
      show-date-range
      :date-range="filters.dateRange"
      @update:date-range="filters.dateRange = $event"
      @clear="clearFilters"
    >
      <FormInput
        v-model="filters.name"
        :label="t('entities_manage.filter_name')"
        :placeholder="t('entities_manage.search_placeholder')"
        @input="handleDebouncedSearch"
      />

      <FormSelect
        v-model="filters.sortOrder"
        :label="t('entities_manage.sort_by')"
        :options="sortOptions"
        option-value="value"
        option-label="label"
        :placeholder="t('entities_manage.sort_select')"
        @change="handleSearch"
      />

    <template #actions>
      <div class="flex items-end justify-end">
        <ViewToggle v-model="viewMode" />
      </div>
    </template>
    </FilterBar>

    <LoadingSpinner v-if="isLoading" />

    <AlertBox v-else-if="error" variant="error" :message="error" />

    <template v-else>
      <DataTable
        v-if="viewMode === 'table'"
        :columns="columns"
        :data="filteredEntities"
        :empty-title="t('entities_manage.empty_title')"
        :empty-description="
          filters.name
            ? t('entities_manage.empty_description_filtered')
            : t('entities_manage.empty_description_default')
        "
        :empty-action-text="t('entities_manage.new')"
        @empty-action-click="openModal()"
      >
        <template #cell-id="{ value }">
          <span class="text-sm text-zinc-600 dark:text-zinc-300 font-mono">
            {{ value }}
          </span>
        </template>

        <template #cell-logo="{ value, item }">
          <div class="flex items-center">
            <div
              v-if="value && !logoErrors.has(value)"
              class="w-12 h-12 rounded-lg overflow-hidden bg-zinc-100 dark:bg-zinc-700 flex items-center justify-center border border-zinc-200 dark:border-zinc-600"
            >
              <BlobImg
                :stored="value"
                :origin-id="item.id"
                origin="entities"
                input-alias="logo"
                alt="Logo"
                class="w-full h-full object-contain p-1"
                @error="onLogoError(value)"
              />
            </div>
            <div
              v-else
              class="w-12 h-12 rounded-lg bg-zinc-100 dark:bg-zinc-700 flex items-center justify-center border border-zinc-200 dark:border-zinc-600"
            >
              <span class="text-xs text-zinc-400 dark:text-zinc-500">N/A</span>
            </div>
          </div>
        </template>

        <template #cell-colors="{ item }">
          <div class="flex items-center gap-2">
            <div
              v-if="item.dominant_color"
              class="w-8 h-8 rounded-md border-2 border-zinc-300 dark:border-zinc-500 shadow-sm"
              :style="{ backgroundColor: item.dominant_color }"
              :title="`${t('entities_manage.color_dominant')}: ${item.dominant_color}`"
            ></div>
            <div
              v-if="item.secondary_color"
              class="w-8 h-8 rounded-md border-2 border-zinc-300 dark:border-zinc-500 shadow-sm"
              :style="{ backgroundColor: item.secondary_color }"
              :title="`${t('entities_manage.color_secondary')}: ${item.secondary_color}`"
            ></div>
            <span
              v-if="!item.dominant_color && !item.secondary_color"
              class="text-xs text-zinc-400 dark:text-zinc-500"
            >
              N/A
            </span>
          </div>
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
            @edit="openModal(item)"
            @delete="confirmDelete(item)"
          />
        </template>

        <template #pagination>
          <Pagination
            :current-page="pagination.currentPage"
            :total-pages="pagination.totalPages"
            :total="pagination.total"
            :per-page="12"
            @page-change="handlePageChange"
          />
        </template>
      </DataTable>

      <div v-else>
        <div
          v-if="filteredEntities.length > 0"
          class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 2xl:grid-cols-6 gap-4"
        >
          <EntityCard
            v-for="entity in filteredEntities"
            :key="entity.id"
            :entity="entity"
            @edit="openModal(entity)"
            @delete="confirmDelete(entity)"
          />
        </div>

        <EmptyState
          v-else
          :title="t('entities_manage.empty_title')"
          :description="
            filters.name
              ? t('entities_manage.empty_description_filtered')
              : t('entities_manage.empty_description_default')
          "
        >
          <template #actions>
            <BaseButton variant="primary" @click="openModal()">
              <PhPlus :size="18" weight="bold" />
              {{ t('entities_manage.new') }}
            </BaseButton>
          </template>
        </EmptyState>

        <div v-if="filteredEntities.length > 0" class="mt-6">
          <Pagination
            :current-page="pagination.currentPage"
            :total-pages="pagination.totalPages"
            :total="pagination.total"
            :per-page="12"
            @page-change="handlePageChange"
          />
        </div>
      </div>
    </template>

    <EntityModal
      :is-open="isModalOpen"
      :entity="selectedEntity"
      @close="closeModal"
      @saved="handleEntitySaved"
    />

    <ConfirmModal
      v-model="showDeleteModal"
      :title="t('entities_manage.confirm_delete_title')"
      :confirm-text="t('entities_manage.delete')"
      :cancel-text="t('entities_manage.cancel')"
      :loading="isDeletingEntity"
      @confirm="handleDelete"
      @cancel="showDeleteModal = false"
    >
      {{ t('entities_manage.confirm_delete_message', { name: entityToDelete?.name }) }}
    </ConfirmModal>
  </div>
</template>

<script setup>
import BlobImg from '@/components/common/BlobImg.vue'
import { ref, computed, onMounted } from 'vue'
import { useI18n } from 'vue-i18n'
import { PhPlus } from '@phosphor-icons/vue'
import { PageHeader } from '@/components/headers'
import { BaseButton } from '@/components/buttons'
import { FormInput, FormSelect, FilterBar } from '@/components/forms'
import { ViewToggle } from '@/components/forms'
import { LoadingSpinner, AlertBox, EmptyState } from '@/components/feedback'
import { DataTable, TableActions, Pagination } from '@/components/tables'
import { EntityModal, ConfirmModal } from '@/components/modals'
import { EntityCard } from '@/components/cards'
import { useToast } from '@/composables/useToast'
import { useListManager } from '@/composables/useListManager'
import { useEntitiesData } from '@/composables/useEntitiesData'
import { formatDate } from '@/lib/utils'

const { t } = useI18n()
const toast = useToast()

const logoErrors = ref(new Set())
const onLogoError = (url) => { logoErrors.value = new Set(logoErrors.value.add(url)) }

const initialFilters = {
  name: '',
  sortOrder: '',
  dateRange: null,
}

const {
  items: entities,
  isLoading,
  error,
  viewMode,
  filters,
  pagination,
  hasActiveFilters,
  isModalOpen,
  selectedItem: selectedEntity,
  showDeleteModal,
  itemToDelete: entityToDelete,
  isDeleting: isDeletingEntity,
  setPaginationFromMeta,
  debouncedSearch,
  clearFilters: resetFilters,
  handlePageChange: goToPage,
  openModal,
  closeModal,
  confirmDelete,
  cancelDelete,
} = useListManager(initialFilters, { defaultViewMode: 'cards' })

const { fetchEntities, deleteEntity } = useEntitiesData({
  entities, isLoading, error, setPaginationFromMeta, filters, toast, t,
})

const sortOptions = [
  { value: '', label: t('entities_manage.sort_default') },
  { value: 'nome-asc', label: t('entities_manage.sort_name_asc') },
  { value: 'nome-desc', label: t('entities_manage.sort_name_desc') },
  { value: 'id-asc', label: t('entities_manage.sort_id_asc') },
  { value: 'id-desc', label: t('entities_manage.sort_id_desc') },
  { value: 'data', label: t('entities_manage.sort_recent') },
]

const columns = [
  { key: 'id', label: t('entities_manage.col_id'), align: 'left', width: '8%' },
  { key: 'logo', label: t('entities_manage.col_logo'), align: 'center', width: '15%' },
  { key: 'name', label: t('entities_manage.col_name'), align: 'left', width: '37%' },
  { key: 'colors', label: t('entities_manage.col_colors'), align: 'center', width: '15%' },
  { key: 'created_at', label: t('entities_manage.col_created_at'), align: 'left', width: '15%', nowrap: true },
  { key: 'actions', label: t('entities_manage.col_actions'), align: 'right', width: '20%' },
]

const filteredEntities = computed(() => {
  let result = [...entities.value]

  if (filters.value.name) {
    const query = filters.value.name.toLowerCase()
    result = result.filter(
      (entity) => entity.name.toLowerCase().includes(query) || entity.id.toString().includes(query),
    )
  }

  if (filters.value.dateRange?.length === 2) {
    const from = new Date(filters.value.dateRange[0])
    from.setHours(0, 0, 0, 0)
    const to = new Date(filters.value.dateRange[1])
    to.setHours(23, 59, 59, 999)
    result = result.filter((entity) => {
      if (!entity.created_at) return true
      const d = new Date(entity.created_at)
      return d >= from && d <= to
    })
  }

  if (filters.value.sortOrder === 'nome-asc') {
    result.sort((a, b) => a.name.localeCompare(b.name))
  } else if (filters.value.sortOrder === 'nome-desc') {
    result.sort((a, b) => b.name.localeCompare(a.name))
  } else if (filters.value.sortOrder === 'id-asc') {
    result.sort((a, b) => a.id - b.id)
  } else if (filters.value.sortOrder === 'id-desc') {
    result.sort((a, b) => b.id - a.id)
  } else if (filters.value.sortOrder === 'data') {
    result.sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
  }

  return result
})

const handleSearch = () => fetchEntities(1)

const handleDebouncedSearch = () => debouncedSearch(handleSearch)

const clearFilters = () => resetFilters(() => fetchEntities(1))

const handlePageChange = (page) => goToPage(page, fetchEntities)

const handleEntitySaved = () => {
  fetchEntities(pagination.value.currentPage)
  closeModal()
}

const handleDelete = async () => {
  isDeletingEntity.value = true
  try {
    await deleteEntity(entityToDelete.value.id)
    await fetchEntities(pagination.value.currentPage)
    showDeleteModal.value = false
    entityToDelete.value = null
  } catch {
    // error already toasted inside deleteEntity
  } finally {
    isDeletingEntity.value = false
  }
}

onMounted(() => {
  fetchEntities()
})
</script>
