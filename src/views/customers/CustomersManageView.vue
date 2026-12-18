<template>
  <div class="max-w-full mx-auto px-2 pb-2 min-h-screen">
    <PageHeader
      :title="t('customers_manage.title')"
      :subtitle="t('customers_manage.subtitle')"
      :show-button="canCreate"
      :show-breadcrumbs="true"
      :button-text="t('customers_manage.new')"
      @action-click="openModal()"
    />

    <FilterBar
      v-if="canList"
      layout="custom"
      custom-grid="grid-cols-1 md:grid-cols-[1fr_1fr_auto]"
      :has-filters="hasActiveFilters"
      :clear-button-text="t('customers_manage.clear')"
      @clear="clearFilters"
    >
      <FormInput
        v-model="filters.name"
        :label="t('customers_manage.filter_name')"
        :placeholder="t('customers_manage.search_placeholder')"
        @input="handleDebouncedSearch"
      />

      <FormSelect
        v-model="filters.sortOrder"
        :label="t('customers_manage.sort_by')"
        :options="sortOptions"
        option-value="value"
        option-label="label"
        :placeholder="t('customers_manage.sort_select')"
        @change="handleSearch"
      />
    </FilterBar>

    <LoadingSpinner v-if="isLoading" />

    <AlertBox v-else-if="error" variant="error" :message="error" />

    <template v-else>
      <DataTable
        :columns="columns"
        :data="filteredCustomers"
        :empty-title="t('customers_manage.empty_title')"
        :empty-description="
          filters.name
            ? t('customers_manage.empty_description_filtered')
            : t('customers_manage.empty_description_default')
        "
        :empty-action-text="canCreate ? t('customers_manage.new') : ''"
        @empty-action-click="canCreate && openModal()"
      >
        <template #cell-id="{ value }">
          <span class="text-sm text-zinc-600 dark:text-zinc-300 font-mono">{{ value }}</span>
        </template>

        <template #cell-company="{ item }">
          <div>
            <p class="text-sm font-medium text-zinc-800 dark:text-zinc-100">
              {{ item.company_alias || item.company_name }}
            </p>
            <p class="text-xs text-zinc-500 dark:text-zinc-400">{{ item.company_name }}</p>
          </div>
        </template>

        <template #cell-company_doc="{ value }">
          <span class="text-sm text-zinc-600 dark:text-zinc-300">{{ value || '—' }}</span>
        </template>

        <template #cell-location="{ item }">
          <span class="text-sm text-zinc-600 dark:text-zinc-300">
            {{ [item.city, item.state].filter(Boolean).join('/') || '—' }}
          </span>
        </template>

        <template #cell-tenant="{ item }">
          <span class="text-sm text-zinc-600 dark:text-zinc-300">{{ item.tenant?.name || '—' }}</span>
        </template>

        <template #cell-created_at="{ value }">
          <span class="text-sm text-zinc-500 dark:text-zinc-400 whitespace-nowrap">{{ formatBrDate(value) }}</span>
        </template>

        <template #cell-actions="{ item }">
          <TableActions :item="item" :show-view="false" :show-delete="canDelete" @edit="openModal(item)" @delete="confirmDelete(item)" />
        </template>

        <template v-if="canList" #pagination>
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

    <CustomerModal :is-open="isModalOpen" :customer="selectedCustomer" @close="closeModal" @saved="handleCustomerSaved" />

    <ConfirmModal
      v-model="showDeleteModal"
      :title="t('customers_manage.confirm_delete_title')"
      :confirm-text="t('customers_manage.delete')"
      :cancel-text="t('customers_manage.cancel')"
      :loading="isDeletingCustomer"
      @confirm="handleDelete"
      @cancel="showDeleteModal = false"
    >
      {{ t('customers_manage.confirm_delete_message', { name: customerToDelete?.company_alias || customerToDelete?.company_name }) }}
    </ConfirmModal>
  </div>
</template>

<script setup>
import { computed, onMounted } from 'vue'
import { useI18n } from 'vue-i18n'
import { PageHeader } from '@/components/headers'
import { FormInput, FormSelect, FilterBar } from '@/components/forms'
import { LoadingSpinner, AlertBox } from '@/components/feedback'
import { DataTable, TableActions, Pagination } from '@/components/tables'
import { CustomerModal, ConfirmModal } from '@/components/modals'
import { useToast } from '@/composables/useToast'
import { useListManager } from '@/composables/useListManager'
import { useCustomersData } from '@/composables/useCustomersData'
import { useCustomerPermissions } from '@/composables/useCustomerPermissions'
import { useAuthStore } from '@/stores/auth.store'

const { t } = useI18n()
const toast = useToast()
const authStore = useAuthStore()
// Director gerencia os clientes do tenant; Manager só vê/edita o próprio.
const { isManager, canList, canCreate, canDelete } = useCustomerPermissions({ authStore })

const initialFilters = { name: '', sortOrder: '' }

const {
  items: customers,
  isLoading,
  error,
  filters,
  pagination,
  hasActiveFilters,
  isModalOpen,
  selectedItem: selectedCustomer,
  showDeleteModal,
  itemToDelete: customerToDelete,
  isDeleting: isDeletingCustomer,
  setPaginationFromMeta,
  debouncedSearch,
  clearFilters: resetFilters,
  handlePageChange: goToPage,
  openModal,
  closeModal,
  confirmDelete,
} = useListManager(initialFilters)

const { fetchCustomers, deleteCustomer } = useCustomersData({
  customers, isLoading, error, setPaginationFromMeta, filters, toast, t,
  ownCustomer: { enabled: isManager, userId: computed(() => authStore.user?.id) },
})

const sortOptions = [
  { value: '', label: t('customers_manage.sort_default') },
  { value: 'nome-asc', label: t('customers_manage.sort_name_asc') },
  { value: 'nome-desc', label: t('customers_manage.sort_name_desc') },
  { value: 'id-asc', label: t('customers_manage.sort_id_asc') },
  { value: 'id-desc', label: t('customers_manage.sort_id_desc') },
]

const columns = [
  { key: 'id', label: t('customers_manage.col_id'), align: 'left', width: '6%' },
  { key: 'company', label: t('customers_manage.col_company'), align: 'left', width: '26%' },
  { key: 'company_doc', label: t('customers_manage.col_doc'), align: 'left', width: '16%' },
  { key: 'location', label: t('customers_manage.col_location'), align: 'left', width: '14%' },
  { key: 'tenant', label: t('customers_manage.col_tenant'), align: 'left', width: '16%' },
  { key: 'created_at', label: t('customers_manage.col_created_at'), align: 'left', width: '12%', nowrap: true },
  { key: 'actions', label: t('customers_manage.col_actions'), align: 'right', width: '10%' },
]

// Backend already returns dates pre-formatted as "dd/mm/yyyy HH:mm:ss" —
// just take the date part, no reparsing needed (see CustomerResource).
const formatBrDate = (value) => (value ? value.split(' ')[0] : '—')

const filteredCustomers = computed(() => {
  let result = [...customers.value]

  if (filters.value.sortOrder === 'nome-asc') {
    result.sort((a, b) => (a.company_name || '').localeCompare(b.company_name || ''))
  } else if (filters.value.sortOrder === 'nome-desc') {
    result.sort((a, b) => (b.company_name || '').localeCompare(a.company_name || ''))
  } else if (filters.value.sortOrder === 'id-asc') {
    result.sort((a, b) => a.id - b.id)
  } else if (filters.value.sortOrder === 'id-desc') {
    result.sort((a, b) => b.id - a.id)
  }

  return result
})

const handleSearch = () => fetchCustomers(1)

const handleDebouncedSearch = () => debouncedSearch(handleSearch)

const clearFilters = () => resetFilters(() => fetchCustomers(1))

const handlePageChange = (page) => goToPage(page, fetchCustomers)

const handleCustomerSaved = () => {
  fetchCustomers(pagination.value.currentPage)
  closeModal()
}

const handleDelete = async () => {
  isDeletingCustomer.value = true
  try {
    await deleteCustomer(customerToDelete.value.id)
    await fetchCustomers(pagination.value.currentPage)
    showDeleteModal.value = false
    customerToDelete.value = null
  } catch {
    // error already toasted inside deleteCustomer
  } finally {
    isDeletingCustomer.value = false
  }
}

onMounted(() => {
  fetchCustomers()
})
</script>
