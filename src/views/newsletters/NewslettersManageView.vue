<template>
  <div class="max-w-full mx-auto px-2 pb-2 min-h-screen bg-zinc-50 dark:bg-zinc-800">
    <PageHeader
      :title="t('newsletters_manage.title')"
      :subtitle="t('newsletters_manage.subtitle')"
      :show-breadcrumbs="true"
      :show-button="true"
      :button-text="t('newsletters_manage.new')"
      @action-click="openModal()"
    />

    <FilterBar
      layout="custom"
      custom-grid="grid-cols-1 md:grid-cols-[1fr_1fr_1fr_1fr_auto_auto]"
      :has-filters="hasActiveFilters"
      :clear-button-text="t('newsletters_manage.clear')"
      show-date-range
      :date-range="filters.dateRange"
      @update:date-range="filters.dateRange = $event"
      @clear="clearFilters"
    >
      <FormInput
        v-model="filters.search"
        :label="t('newsletters_manage.filter_title')"
        :placeholder="t('newsletters_manage.search_placeholder')"
        @input="handleDebouncedSearch"
      />

      <FormSelect
        v-model="filters.sortOrder"
        :label="t('newsletters_manage.sort_by')"
        :options="sortOptions"
        option-value="value"
        option-label="label"
        :placeholder="t('newsletters_manage.sort_select')"
        @change="handleSearch"
      />

      <FormSelect
        v-model="filters.status"
        :label="t('newsletters_manage.filter_status')"
        :options="statusOptions"
        option-value="value"
        option-label="label"
      />

      <template #actions>
        <div class="flex flex-col">
          <span class="block text-sm font-medium mb-2 invisible select-none pointer-events-none" aria-hidden="true">&nbsp;</span>
          <ViewToggle v-model="viewMode" />
        </div>
      </template>
    </FilterBar>

    <LoadingSpinner v-if="isLoading" />

    <AlertBox v-else-if="error" variant="error" :message="error" />

    <template v-else>
      <!-- Cards view -->
      <template v-if="viewMode === 'cards'">
        <div
          v-if="filteredNewsletters.length > 0"
          class="grid grid-cols-1 xl:grid-cols-2 gap-4"
        >
          <NewsletterCard
            v-for="newsletter in filteredNewsletters"
            :key="newsletter.id"
            :newsletter="newsletter"
            show-status
            @edit="openModal(newsletter)"
            @delete="confirmDelete(newsletter)"
          />
        </div>

        <EmptyState
          v-else
          :title="t('newsletters_manage.empty_title')"
          :description="
            hasActiveFilters
              ? t('newsletters_manage.empty_description_filtered')
              : t('newsletters_manage.empty_description_default')
          "
        >
          <template #actions>
            <BaseButton variant="primary" @click="openModal()">
              {{ t('newsletters_manage.new') }}
            </BaseButton>
          </template>
        </EmptyState>
      </template>

      <!-- Table view -->
      <DataTable
        v-else
        :columns="columns"
        :data="filteredNewsletters"
        :empty-title="t('newsletters_manage.empty_title')"
        :empty-description="
          hasActiveFilters
            ? t('newsletters_manage.empty_description_filtered')
            : t('newsletters_manage.empty_description_default')
        "
        :empty-action-text="t('newsletters_manage.new')"
        @empty-action-click="openModal()"
      >
        <template #cell-title="{ item }">
          <div class="flex flex-col min-w-0">
            <span class="text-sm font-medium text-zinc-900 dark:text-zinc-100 truncate max-w-[420px]">
              {{ item.title }}
            </span>
            <span class="text-xs text-zinc-500 dark:text-zinc-400 truncate max-w-[420px]">
              {{ item.content }}
            </span>
          </div>
        </template>

        <template #cell-user="{ value }">
          <span class="text-sm text-zinc-700 dark:text-zinc-300">
            {{ value?.name || '—' }}
          </span>
        </template>

        <template #cell-media_path="{ value }">
          <a
            v-if="value"
            :href="value"
            target="_blank"
            rel="noopener noreferrer"
            class="group relative inline-block"
            :title="t('newsletters_manage.media_preview')"
          >
            <img
              :src="value"
              :alt="t('newsletters_manage.has_media')"
              class="w-10 h-10 object-cover rounded-md border border-zinc-200 dark:border-zinc-600 group-hover:ring-2 group-hover:ring-offset-1 transition"
              style="ring-color: var(--color-primary)"
              @error="$event.target.style.display='none'; $event.target.nextElementSibling.style.display='inline-flex'"
            />
            <span
              style="display:none"
              class="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs bg-zinc-100 dark:bg-zinc-700 text-zinc-600 dark:text-zinc-300 border border-zinc-200 dark:border-zinc-600"
            >
              <svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                  d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
              </svg>
              {{ t('newsletters_manage.has_media') }}
            </span>
          </a>
          <span v-else class="text-xs text-zinc-400 dark:text-zinc-500">—</span>
        </template>

        <template #cell-is_active="{ item }">
          <BaseBadge
            :variant="isActive(item) ? 'success' : 'default'"
            :text="isActive(item) ? t('newsletters_manage.active') : t('newsletters_manage.inactive')"
          />
        </template>

        <template #cell-created_at="{ value }">
          <span class="text-sm text-zinc-600 dark:text-zinc-300">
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
    </template>

    <NewsletterModal
      :is-open="isModalOpen"
      :newsletter="selectedNewsletter"
      :on-save="handleSaveNewsletter"
      @close="closeModal"
      @saved="handleNewsletterSaved"
    />

    <ConfirmModal
      v-model="showDeleteModal"
      :title="t('newsletters_manage.confirm_delete_title')"
      :confirm-text="t('newsletters_manage.delete')"
      :cancel-text="t('newsletters_manage.cancel')"
      :loading="isDeletingNewsletter"
      @confirm="handleDelete"
      @cancel="showDeleteModal = false"
    >
      {{ t('newsletters_manage.confirm_delete_message', { title: newsletterToDelete?.title }) }}
    </ConfirmModal>
  </div>
</template>

<script setup>
import { computed, onMounted } from 'vue'
import { useI18n } from 'vue-i18n'
import { PageHeader } from '@/components/headers'
import { BaseButton } from '@/components/buttons'
import { FormInput, FormSelect, FilterBar, ViewToggle } from '@/components/forms'
import { LoadingSpinner, AlertBox, EmptyState } from '@/components/feedback'
import { DataTable, TableActions } from '@/components/tables'
import { ConfirmModal, NewsletterModal } from '@/components/modals'
import { NewsletterCard } from '@/components/cards'
import { BaseBadge } from '@/components/badges'
import { useToast } from '@/composables/useToast'
import { useListManager } from '@/composables/useListManager'
import { useNewslettersManage } from '@/composables/useNewslettersManage'
import { formatDate } from '@/lib/utils'

const { t } = useI18n()
const toast = useToast()

const initialFilters = {
  search: '',
  sortOrder: '',
  status: '',
  dateRange: null,
}

const {
  items: newsletters,
  isLoading,
  error,
  viewMode,
  filters,
  hasActiveFilters,
  isModalOpen,
  selectedItem: selectedNewsletter,
  showDeleteModal,
  itemToDelete: newsletterToDelete,
  isDeleting: isDeletingNewsletter,
  debouncedSearch,
  clearFilters: resetFilters,
  openModal,
  closeModal,
  confirmDelete,
} = useListManager(initialFilters, { defaultViewMode: 'cards' })

const { fetchNewsletters, saveNewsletter, deleteNewsletter } =
  useNewslettersManage({ newsletters, isLoading, error, toast, t })

const sortOptions = [
  { value: '', label: t('newsletters_manage.sort_default') },
  { value: 'title-asc', label: t('newsletters_manage.sort_title_asc') },
  { value: 'title-desc', label: t('newsletters_manage.sort_title_desc') },
  { value: 'data', label: t('newsletters_manage.sort_recent') },
]

const statusOptions = [
  { value: '', label: t('newsletters_manage.status_all') },
  { value: 'active', label: t('newsletters_manage.status_active') },
  { value: 'inactive', label: t('newsletters_manage.status_inactive') },
]

// Newsletter sem o campo (backend antigo) conta como ativa.
const isActive = (newsletter) => newsletter.is_active !== false && newsletter.is_active !== 0

const columns = [
  { key: 'title', label: t('newsletters_manage.col_title'), align: 'left', nowrap: false },
  { key: 'user', label: t('newsletters_manage.col_author'), align: 'left' },
  { key: 'media_path', label: t('newsletters_manage.col_media'), align: 'center' },
  { key: 'is_active', label: t('newsletters_manage.col_status'), align: 'center' },
  { key: 'created_at', label: t('newsletters_manage.col_created_at'), align: 'left' },
  { key: 'actions', label: t('newsletters_manage.col_actions'), align: 'right' },
]

const filteredNewsletters = computed(() => {
  let result = [...newsletters.value]

  if (filters.value.search) {
    const query = filters.value.search.toLowerCase()
    result = result.filter(
      (n) =>
        n.title?.toLowerCase().includes(query) ||
        n.content?.toLowerCase().includes(query),
    )
  }

  if (filters.value.status) {
    const wantActive = filters.value.status === 'active'
    result = result.filter((n) => isActive(n) === wantActive)
  }

  if (filters.value.dateRange?.length === 2) {
    const from = new Date(filters.value.dateRange[0])
    from.setHours(0, 0, 0, 0)
    const to = new Date(filters.value.dateRange[1])
    to.setHours(23, 59, 59, 999)
    result = result.filter((n) => {
      if (!n.created_at) return true
      const d = new Date(n.created_at)
      return d >= from && d <= to
    })
  }

  if (filters.value.sortOrder === 'title-asc') {
    result.sort((a, b) => (a.title || '').localeCompare(b.title || ''))
  } else if (filters.value.sortOrder === 'title-desc') {
    result.sort((a, b) => (b.title || '').localeCompare(a.title || ''))
  } else if (filters.value.sortOrder === 'data') {
    result.sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
  }

  return result
})

const handleDebouncedSearch = () => debouncedSearch(() => {})

const clearFilters = () => resetFilters()

async function handleSaveNewsletter(payload, id, file) {
  await saveNewsletter(payload, id, file)
}

const handleNewsletterSaved = () => {
  fetchNewsletters()
  closeModal()
}

const handleDelete = async () => {
  isDeletingNewsletter.value = true
  try {
    await deleteNewsletter(newsletterToDelete.value.id)
    await fetchNewsletters()
    showDeleteModal.value = false
    newsletterToDelete.value = null
  } catch {
    // error already toasted inside deleteNewsletter
  } finally {
    isDeletingNewsletter.value = false
  }
}

onMounted(() => {
  fetchNewsletters()
})
</script>
