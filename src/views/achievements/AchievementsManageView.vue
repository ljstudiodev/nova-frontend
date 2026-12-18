<template>
  <div class="max-w-full mx-auto px-2 pb-2 min-h-screen bg-zinc-50 dark:bg-zinc-800">
    <PageHeader
      :title="t('achievements_manage.title')"
      :subtitle="t('achievements_manage.subtitle')"
      :show-breadcrumbs="true"
      :show-button="true"
      :button-text="t('achievements_manage.new')"
      @action-click="openModal()"
    />

    <FilterBar
      layout="custom"
      custom-grid="grid-cols-1 md:grid-cols-[1fr_1fr_auto]"
      :has-filters="hasActiveFilters"
      :clear-button-text="t('achievements_manage.clear')"
      @clear="clearFilters"
    >
      <FormInput
        v-model="filters.search"
        :label="t('achievements_manage.filter_name')"
        :placeholder="t('achievements_manage.search_placeholder')"
        @input="handleDebouncedSearch"
      />

      <FormSelect
        v-model="filters.level"
        :label="t('achievements_manage.filter_level')"
        :options="levelOptions"
        option-value="value"
        option-label="label"
        :placeholder="t('achievements_manage.select_placeholder')"
        :empty-label="t('achievements_manage.all_levels')"
      />
    </FilterBar>

    <LoadingSpinner v-if="isLoading" />

    <AlertBox v-else-if="error" variant="error" :message="error" />

    <template v-else>
      <DataTable
        :columns="columns"
        :data="filteredAchievements"
        :empty-title="t('achievements_manage.empty_title')"
        :empty-description="
          hasActiveFilters
            ? t('achievements_manage.empty_description_filtered')
            : t('achievements_manage.empty_description_default')
        "
        :empty-action-text="t('achievements_manage.new')"
        @empty-action-click="openModal()"
      >
        <template #cell-name="{ item }">
          <div class="flex items-center gap-3 min-w-0">
            <AchievementBadge
              :icon-key="item.icon_key"
              :level="item.level"
              :background-color="item.background_color"
              :size="36"
            />
            <div class="flex flex-col min-w-0">
              <span class="text-sm font-medium text-zinc-900 dark:text-zinc-100 truncate">{{ item.name }}</span>
              <span class="text-xs text-zinc-500 dark:text-zinc-400 truncate max-w-[320px]">{{ item.description }}</span>
            </div>
          </div>
        </template>

        <template #cell-family_key="{ value }">
          <span class="text-xs font-mono text-zinc-500 dark:text-zinc-400 capitalize">{{ value }}</span>
        </template>

        <template #cell-level="{ value }">
          <span
            class="inline-flex items-center px-2 py-1 rounded-md text-xs font-semibold"
            :class="levelClasses(value)"
          >
            {{ levelLabel(value) }}
          </span>
        </template>

        <template #cell-is_active="{ value }">
          <BaseBadge :variant="value ? 'success' : 'default'" :text="value ? t('achievements_manage.active') : t('achievements_manage.inactive')" />
        </template>

        <template #cell-actions="{ item }">
          <TableActions
            :item="item"
            :show-view="false"
            @edit="openEdit(item)"
            @delete="confirmDelete(item)"
          />
        </template>
      </DataTable>
    </template>

    <AchievementModal
      :is-open="isModalOpen"
      :achievement="selectedAchievement"
      :existing-families="existingFamilies"
      :on-save="handleSaveAchievement"
      @close="closeModal"
      @saved="handleAchievementSaved"
    />

    <ConfirmModal
      v-model="showDeleteModal"
      :title="t('achievements_manage.confirm_delete_title')"
      :confirm-text="t('achievements_manage.delete')"
      :cancel-text="t('achievements_manage.cancel')"
      :loading="isDeletingAchievement"
      @confirm="handleDelete"
      @cancel="showDeleteModal = false"
    >
      {{ t('achievements_manage.confirm_delete_message', { name: achievementToDelete?.name }) }}
    </ConfirmModal>
  </div>
</template>

<script setup>
import { computed, onMounted } from 'vue'
import { useI18n } from 'vue-i18n'
import { PageHeader } from '@/components/headers'
import { FormInput, FormSelect, FilterBar } from '@/components/forms'
import { LoadingSpinner, AlertBox } from '@/components/feedback'
import { DataTable, TableActions } from '@/components/tables'
import { AchievementModal, ConfirmModal } from '@/components/modals'
import { AchievementBadge } from '@/components/achievements'
import { BaseBadge } from '@/components/badges'
import { useToast } from '@/composables/useToast'
import { useListManager } from '@/composables/useListManager'
import { useAchievementsManage } from '@/composables/useAchievementsManage'

const { t } = useI18n()
const toast = useToast()

const initialFilters = {
  search: '',
  level: '',
}

const {
  items: achievements,
  isLoading,
  error,
  filters,
  hasActiveFilters,
  isModalOpen,
  selectedItem: selectedAchievement,
  showDeleteModal,
  itemToDelete: achievementToDelete,
  isDeleting: isDeletingAchievement,
  debouncedSearch,
  clearFilters: resetFilters,
  openModal,
  closeModal,
  confirmDelete,
} = useListManager(initialFilters, { defaultViewMode: 'table' })

const { fetchAchievements, saveAchievement, deleteAchievement, loadCriteria } =
  useAchievementsManage({ achievements, isLoading, error, toast, t })

const levelOptions = [
  { value: 'BRONZE', label: t('achievements_manage.level_bronze') },
  { value: 'SILVER', label: t('achievements_manage.level_silver') },
  { value: 'GOLD', label: t('achievements_manage.level_gold') },
  { value: 'PLATINUM', label: t('achievements_manage.level_platinum') },
]

const columns = [
  { key: 'name', label: t('achievements_manage.col_name'), align: 'left', width: '40%' },
  { key: 'family_key', label: t('achievements_manage.col_family'), align: 'left', width: '20%' },
  { key: 'level', label: t('achievements_manage.col_level'), align: 'center', width: '14%' },
  { key: 'is_active', label: t('achievements_manage.col_status'), align: 'center', width: '12%' },
  { key: 'actions', label: t('achievements_manage.col_actions'), align: 'right', width: '14%' },
]

const filteredAchievements = computed(() => {
  let result = [...achievements.value]

  if (filters.value.search) {
    const query = filters.value.search.toLowerCase()
    result = result.filter(
      (a) => a.name?.toLowerCase().includes(query) || a.family_key?.toLowerCase().includes(query),
    )
  }

  if (filters.value.level) {
    result = result.filter((a) => a.level === filters.value.level)
  }

  return result
})

const existingFamilies = computed(() =>
  [...new Set(achievements.value.map((a) => a.family_key).filter(Boolean))].sort(),
)

const handleDebouncedSearch = () => debouncedSearch(() => {})

const clearFilters = () => resetFilters()

const levelLabel = (level) => t(`achievements_manage.level_${level?.toLowerCase()}`)

const levelClasses = (level) => ({
  BRONZE: 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300',
  SILVER: 'bg-zinc-200 text-zinc-700 dark:bg-zinc-600 dark:text-zinc-200',
  GOLD: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300',
  PLATINUM: 'bg-sky-100 text-sky-800 dark:bg-sky-900/30 dark:text-sky-300',
}[level] || 'bg-zinc-100 text-zinc-600 dark:bg-zinc-700 dark:text-zinc-300')

// A API não devolve os critérios na listagem: o modal de edição só abre com os critérios salvos.
async function openEdit(item) {
  try {
    openModal({ ...item, criteria: await loadCriteria(item.id) })
  } catch {
    // error already toasted inside loadCriteria
  }
}

async function handleSaveAchievement(payload, id) {
  try {
    await saveAchievement(payload, id)
  } catch (err) {
    // Conquista criada sem as regras e que não pôde ser desfeita: o modal segue aberto, agora em edição.
    if (err.orphanAchievement) {
      selectedAchievement.value = err.orphanAchievement
      fetchAchievements()
    }
    throw err
  }
}

const handleAchievementSaved = () => {
  fetchAchievements()
  closeModal()
}

const handleDelete = async () => {
  try {
    await deleteAchievement(achievementToDelete.value.id)
    await fetchAchievements()
    showDeleteModal.value = false
  } catch {
    // error already toasted inside deleteAchievement
  }
}

onMounted(() => {
  fetchAchievements()
})
</script>
