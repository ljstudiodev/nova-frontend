<template>
  <div class="max-w-full mx-auto px-2 pb-8 min-h-screen">
    <PageHeader
      :title="t('trails_manage.title')"
      :subtitle="t('trails_manage.subtitle')"
      :show-breadcrumbs="true"
      :show-button="canCreate"
      :button-text="t('trails_manage.new_trail')"
      @action-click="router.push({ name: 'trails-create' })"
    />

    <FilterBar
      layout="custom"
      custom-grid="grid-cols-1 md:grid-cols-[1fr_1fr_auto]"
      :has-filters="hasActiveFilters"
      :active-count="activeCount"
      :clear-button-text="t('trails_manage.clear')"
      @clear="clearFilters"
    >
      <FormInput
        v-model="filters.search"
        :label="t('trails_manage.search_label')"
        :placeholder="t('trails_manage.search_placeholder')"
      />

      <FormSelect
        v-model="filters.sort"
        :label="t('trails_manage.sort_by')"
        :options="sortOptions"
        option-value="value"
        option-label="label"
        required
      />
    </FilterBar>

    <LoadingSpinner v-if="isLoading" />

    <AlertBox v-else-if="hasError" variant="error" :message="hasError" />

    <template v-else>
      <div v-if="filteredTrails.length > 0">
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          <TrailCard
            v-for="trail in filteredTrails"
            :key="trail.id"
            :trail="trail"
            :can-manage="canManageTrail(trail)"
            @view="viewTrail"
            @edit="editTrail"
            @delete="confirmDelete"
          />
        </div>
      </div>

      <EmptyState
        v-else-if="isFilteredEmpty"
        :title="t('trails_manage.empty_filtered_title')"
        :description="t('trails_manage.empty_filtered_description')"
      />

      <EmptyState
        v-else
        :title="t('trails_manage.empty_title')"
        :description="t('trails_manage.empty_description')"
      >
        <template v-if="canCreate" #action>
          <BaseButton variant="primary" @click="router.push({ name: 'trails-create' })">
            {{ t('trails_manage.create_first_trail') }}
          </BaseButton>
        </template>
      </EmptyState>
    </template>

    <ConfirmModal
      v-if="showDeleteModal"
      :title="t('trails_manage.delete_title')"
      :message="t('trails_manage.delete_message')"
      :confirm-text="t('trails_manage.delete_confirm')"
      :cancel-text="t('trails_manage.cancel')"
      variant="danger"
      @confirm="handleDelete"
      @cancel="cancelDelete"
    />
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { useTrailStore } from '@/stores/trail.store'
import { useAuthStore } from '@/stores/auth.store'
import { PageHeader } from '@/components/headers'
import { FilterBar, FormInput, FormSelect } from '@/components/forms'
import { BaseButton } from '@/components/buttons'
import { LoadingSpinner, AlertBox, EmptyState } from '@/components/feedback'
import { useToast } from '@/composables/useToast'
import { useTrailPermissions } from '@/composables/useTrailPermissions'
import { useTrailsFilters } from '@/composables/useTrailsFilters'
import { ConfirmModal } from '@/components/modals'
import { TrailCard } from '@/components/cards'

const router = useRouter()
const { t } = useI18n()
const trailStore = useTrailStore()
const toast = useToast()
const authStore = useAuthStore()

// Anyone logged in creates trails; edit/delete only on their own (admin/developer on all).
const { canCreate, canManageTrail } = useTrailPermissions({ authStore })

const showDeleteModal = ref(false)
const trailToDelete = ref(null)

const trailsList = computed(() => trailStore.trailsList)
const isLoading = computed(() => trailStore.isLoading)
const hasError = computed(() => trailStore.hasError)

const { filters, sortOptions, hasActiveFilters, activeCount, filteredTrails, isFilteredEmpty, clearFilters } =
  useTrailsFilters({ trails: trailsList, t })

const viewTrail = (trail) => {
  router.push({ name: 'trails-view', params: { id: trail.id } })
}

const editTrail = (trail) => {
  router.push({ name: 'trails-edit', params: { id: trail.id } })
}

const confirmDelete = (trail) => {
  trailToDelete.value = trail
  showDeleteModal.value = true
}

const handleDelete = async () => {
  try {
    await trailStore.deleteTrail(trailToDelete.value.id)
    showDeleteModal.value = false
    trailToDelete.value = null
  } catch (error) {
    toast.error('Erro ao deletar trilha. Tente novamente.')
  }
}

const cancelDelete = () => {
  showDeleteModal.value = false
  trailToDelete.value = null
}

onMounted(async () => {
  await trailStore.fetchTrails()
})
</script>
