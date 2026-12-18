<template>
  <div class="max-w-full mx-auto px-2 pb-2 min-h-screen bg-zinc-50 dark:bg-zinc-800">
    <PageHeader
      :title="t('tenants_manage.title')"
      :subtitle="t('tenants_manage.subtitle')"
      :show-breadcrumbs="true"
      :show-button="true"
      :button-text="t('tenants_manage.new')"
      @action-click="openModal()"
    />

    <FilterBar
      layout="custom"
      custom-grid="grid-cols-1 md:grid-cols-[1fr_1fr_1fr_auto_auto]"
      :has-filters="hasActiveFilters"
      :clear-button-text="t('tenants_manage.clear')"
      show-date-range
      :date-range="filters.dateRange"
      @update:date-range="filters.dateRange = $event"
      @clear="clearFilters"
    >
      <FormInput
        v-model="filters.name"
        :label="t('tenants_manage.filter_name_id')"
        :placeholder="t('tenants_manage.search_placeholder')"
        @input="handleDebouncedSearch"
      />

      <FormSelect
        v-model="filters.sortOrder"
        :label="t('tenants_manage.sort_by')"
        :options="sortOptions"
        option-value="value"
        option-label="label"
        :placeholder="t('tenants_manage.sort_select')"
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
        :data="filteredTenants"
        :empty-title="t('tenants_manage.empty_title')"
        :empty-description="
          filters.name
            ? t('tenants_manage.empty_description_filtered')
            : t('tenants_manage.empty_description_default')
        "
        :empty-action-text="t('tenants_manage.new')"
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
                origin="tenants"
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

        <template #cell-icon="{ value, item }">
          <div class="flex items-center">
            <div
              v-if="value && !iconErrors.has(value)"
              class="w-10 h-10 rounded-lg overflow-hidden bg-zinc-100 dark:bg-zinc-700 flex items-center justify-center border border-zinc-200 dark:border-zinc-600"
            >
              <BlobImg
                :stored="value"
                :origin-id="item.id"
                origin="tenants"
                input-alias="icon"
                :alt="t('tenants_manage.icon_alt')"
                class="w-full h-full object-contain p-1"
                @error="onIconError(value)"
              />
            </div>
            <div
              v-else
              class="w-10 h-10 rounded-lg bg-zinc-100 dark:bg-zinc-700 flex items-center justify-center border border-zinc-200 dark:border-zinc-600"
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
              :title="`${t('tenants_manage.color_dominant')}: ${item.dominant_color}`"
            ></div>
            <div
              v-if="item.secondary_color"
              class="w-8 h-8 rounded-md border-2 border-zinc-300 dark:border-zinc-500 shadow-sm"
              :style="{ backgroundColor: item.secondary_color }"
              :title="`${t('tenants_manage.color_secondary')}: ${item.secondary_color}`"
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
      </DataTable>

      <div v-else>
        <div
          v-if="filteredTenants.length > 0"
          class="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-5 gap-4"
        >
          <TenantCard
            v-for="tenant in filteredTenants"
            :key="tenant.id"
            :tenant="tenant"
            @click="openModal(tenant)"
            @edit="openModal"
            @delete="confirmDelete"
          />
        </div>

        <EmptyState
          v-else
          :title="t('tenants_manage.empty_title')"
          :description="
            filters.name
              ? t('tenants_manage.empty_description_filtered')
              : t('tenants_manage.empty_description_default')
          "
        >
          <template #actions>
            <BaseButton variant="primary" @click="openModal()">
              {{ t('tenants_manage.new') }}
            </BaseButton>
          </template>
        </EmptyState>
      </div>
    </template>

    <TenantModal
      :is-open="isModalOpen"
      :tenant="selectedTenant"
      @close="closeModal"
      @saved="handleTenantSaved"
    />

    <ConfirmModal
      v-model="showDeleteModal"
      :title="t('tenants_manage.confirm_delete_title')"
      :confirm-text="t('tenants_manage.delete')"
      :cancel-text="t('tenants_manage.cancel')"
      :loading="isDeletingTenant"
      @confirm="handleDelete"
      @cancel="showDeleteModal = false"
    >
      {{ t('tenants_manage.confirm_delete_message', { name: tenantToDelete?.name }) }}
    </ConfirmModal>
  </div>
</template>

<script setup>
import BlobImg from '@/components/common/BlobImg.vue'
import { ref, computed, onMounted } from 'vue'
import { useI18n } from 'vue-i18n'
import { PageHeader } from '@/components/headers'
import { FormInput, FormSelect, FilterBar } from '@/components/forms'
import { ViewToggle } from '@/components/forms'
import { BaseButton } from '@/components/buttons'
import { LoadingSpinner, AlertBox, EmptyState } from '@/components/feedback'
import { DataTable, TableActions } from '@/components/tables'
import { TenantModal, ConfirmModal } from '@/components/modals'
import { TenantCard } from '@/components/cards'
import { useToast } from '@/composables/useToast'
import { useListManager } from '@/composables/useListManager'
import { useTenantsData } from '@/composables/useTenantsData'
import { formatDate } from '@/lib/utils'

const { t } = useI18n()
const toast = useToast()

const logoErrors = ref(new Set())
const iconErrors = ref(new Set())
const onLogoError = (url) => { logoErrors.value = new Set(logoErrors.value.add(url)) }
const onIconError = (url) => { iconErrors.value = new Set(iconErrors.value.add(url)) }

const initialFilters = {
  name: '',
  sortOrder: '',
  dateRange: null,
}

const {
  items: tenants,
  isLoading,
  error,
  viewMode,
  filters,
  hasActiveFilters,
  isModalOpen,
  selectedItem: selectedTenant,
  showDeleteModal,
  itemToDelete: tenantToDelete,
  isDeleting: isDeletingTenant,
  debouncedSearch,
  clearFilters: resetFilters,
  openModal,
  closeModal,
  confirmDelete,
} = useListManager(initialFilters, { defaultViewMode: 'table' })

const { fetchTenants, deleteTenant } = useTenantsData({
  tenants,
  isLoading,
  error,
  toast,
  t,
})

const sortOptions = [
  { value: '', label: t('tenants_manage.sort_default') },
  { value: 'nome-asc', label: t('tenants_manage.sort_name_asc') },
  { value: 'nome-desc', label: t('tenants_manage.sort_name_desc') },
  { value: 'id-asc', label: t('tenants_manage.sort_id_asc') },
  { value: 'id-desc', label: t('tenants_manage.sort_id_desc') },
  { value: 'data', label: t('tenants_manage.sort_recent') },
]

const columns = [
  { key: 'id', label: t('tenants_manage.col_id'), align: 'left', width: '8%' },
  { key: 'logo', label: t('tenants_manage.col_logo'), align: 'center', width: '10%' },
  { key: 'icon', label: t('tenants_manage.col_icon'), align: 'center', width: '10%' },
  { key: 'name', label: t('tenants_manage.col_name'), align: 'left', width: '32%' },
  { key: 'colors', label: t('tenants_manage.col_colors'), align: 'center', width: '15%' },
  { key: 'created_at', label: t('tenants_manage.col_created_at'), align: 'left', width: '15%', nowrap: true },
  { key: 'actions', label: t('tenants_manage.col_actions'), align: 'right', width: '20%' },
]

const filteredTenants = computed(() => {
  let result = [...tenants.value]

  if (filters.value.name) {
    const query = filters.value.name.toLowerCase()
    result = result.filter(
      (tenant) => tenant.name.toLowerCase().includes(query) || tenant.id.toString().includes(query),
    )
  }

  if (filters.value.dateRange?.length === 2) {
    const from = new Date(filters.value.dateRange[0])
    from.setHours(0, 0, 0, 0)
    const to = new Date(filters.value.dateRange[1])
    to.setHours(23, 59, 59, 999)
    result = result.filter((tenant) => {
      if (!tenant.created_at) return true
      const d = new Date(tenant.created_at)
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

// Filtering is entirely local (computed), debounce/search do nothing server-side
const handleDebouncedSearch = () => debouncedSearch(() => {})

const clearFilters = () => resetFilters()

const handleTenantSaved = () => {
  fetchTenants()
  closeModal()
}

const handleDelete = async () => {
  isDeletingTenant.value = true
  try {
    await deleteTenant(tenantToDelete.value.id)
    await fetchTenants()
    showDeleteModal.value = false
    tenantToDelete.value = null
  } finally {
    isDeletingTenant.value = false
  }
}

onMounted(() => {
  fetchTenants()
})
</script>
