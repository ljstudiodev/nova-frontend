<template>
  <div class="max-w-full mx-auto px-2 pb-2 min-h-screen">
    <PageHeader
      :title="t('groups_manage.title')"
      :subtitle="t('groups_manage.subtitle')"
      :show-button="true"
      :show-breadcrumbs="true"
      :button-text="t('groups_manage.new')"
      @action-click="openModal()"
    />

    <FilterBar
      layout="custom"
      custom-grid="grid-cols-1 md:grid-cols-[1fr_auto]"
      :has-filters="hasActiveFilters"
      :clear-button-text="t('groups_manage.clear')"
      @clear="clearFilters"
    >
      <FormInput
        v-model="filters.name"
        :label="t('groups_manage.filter_name')"
        :placeholder="t('groups_manage.search_placeholder')"
        @input="handleDebouncedSearch"
      />
    </FilterBar>

    <LoadingSpinner v-if="isLoading" />

    <AlertBox v-else-if="error" variant="error" :message="error" />

    <template v-else>
      <DataTable
        :columns="columns"
        :data="filteredGroups"
        :empty-title="t('groups_manage.empty_title')"
        :empty-description="
          filters.name
            ? t('groups_manage.empty_description_filtered')
            : t('groups_manage.empty_description_default')
        "
        :empty-action-text="t('groups_manage.new')"
        @empty-action-click="openModal()"
      >
        <template #cell-id="{ value }">
          <span class="text-sm text-zinc-600 dark:text-zinc-300 font-mono">{{ value }}</span>
        </template>

        <template #cell-name="{ value }">
          <span class="text-sm font-medium text-zinc-800 dark:text-zinc-100">{{ value }}</span>
        </template>

        <template #cell-created_at="{ value }">
          <span class="text-sm text-zinc-500 dark:text-zinc-400 whitespace-nowrap">{{ formatBrDate(value) }}</span>
        </template>

        <template #cell-actions="{ item }">
          <TableActions :item="item" :show-view="false" @edit="openModal(item)" @delete="confirmDelete(item)" />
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

    <GroupModal :is-open="isModalOpen" :group="selectedGroup" @close="closeModal" @saved="handleGroupSaved" />

    <ConfirmModal
      v-model="showDeleteModal"
      :title="t('groups_manage.confirm_delete_title')"
      :confirm-text="t('groups_manage.delete')"
      :cancel-text="t('groups_manage.cancel')"
      :loading="isDeletingGroup"
      @confirm="handleDelete"
      @cancel="showDeleteModal = false"
    >
      {{ t('groups_manage.confirm_delete_message', { name: groupToDelete?.name }) }}
    </ConfirmModal>
  </div>
</template>

<script setup>
import { computed, onMounted } from 'vue'
import { useI18n } from 'vue-i18n'
import { PageHeader } from '@/components/headers'
import { FormInput, FilterBar } from '@/components/forms'
import { LoadingSpinner, AlertBox } from '@/components/feedback'
import { DataTable, TableActions, Pagination } from '@/components/tables'
import { GroupModal, ConfirmModal } from '@/components/modals'
import { useToast } from '@/composables/useToast'
import { useListManager } from '@/composables/useListManager'
import { useGroupsData } from '@/composables/useGroupsData'

const { t } = useI18n()
const toast = useToast()

const initialFilters = { name: '' }

const {
  items: groups,
  isLoading,
  error,
  filters,
  pagination,
  hasActiveFilters,
  isModalOpen,
  selectedItem: selectedGroup,
  showDeleteModal,
  itemToDelete: groupToDelete,
  isDeleting: isDeletingGroup,
  setPaginationFromMeta,
  debouncedSearch,
  clearFilters: resetFilters,
  handlePageChange: goToPage,
  openModal,
  closeModal,
  confirmDelete,
} = useListManager(initialFilters)

const { fetchGroups, deleteGroup } = useGroupsData({
  groups, isLoading, error, setPaginationFromMeta, filters, toast, t,
})

const columns = [
  { key: 'id', label: t('groups_manage.col_id'), align: 'left', width: '10%' },
  { key: 'name', label: t('groups_manage.col_name'), align: 'left', width: '50%' },
  { key: 'created_at', label: t('groups_manage.col_created_at'), align: 'left', width: '20%', nowrap: true },
  { key: 'actions', label: t('groups_manage.col_actions'), align: 'right', width: '20%' },
]

// Backend already returns dates pre-formatted as "dd/mm/yyyy HH:mm:ss" —
// just take the date part, no reparsing needed (see GroupResource).
const formatBrDate = (value) => (value ? value.split(' ')[0] : '—')

const filteredGroups = computed(() => [...groups.value])

const handleSearch = () => fetchGroups(1)

const handleDebouncedSearch = () => debouncedSearch(handleSearch)

const clearFilters = () => resetFilters(() => fetchGroups(1))

const handlePageChange = (page) => goToPage(page, fetchGroups)

// GroupModal stays open after saving so members can be managed right after
// creating the group — it only closes via its own "Fechar" button/backdrop.
const handleGroupSaved = () => {
  fetchGroups(pagination.value.currentPage)
}

const handleDelete = async () => {
  isDeletingGroup.value = true
  try {
    await deleteGroup(groupToDelete.value.id)
    await fetchGroups(pagination.value.currentPage)
    showDeleteModal.value = false
    groupToDelete.value = null
  } catch {
    // error already toasted inside deleteGroup
  } finally {
    isDeletingGroup.value = false
  }
}

onMounted(() => {
  fetchGroups()
})
</script>
