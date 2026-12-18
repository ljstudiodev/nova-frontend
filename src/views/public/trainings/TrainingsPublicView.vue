<template>
  <div class="max-w-full mx-auto px-2 pb-8 min-h-screen">
    <PageHeader
      :title="t('trainings_public.title')"
      :subtitle="t('trainings_public.subtitle')"
      :show-breadcrumbs="true"
    />

    <!-- Filters -->
    <FilterBar
      layout="custom"
      custom-grid="grid-cols-1 md:grid-cols-[1fr_1fr_auto]"
      :has-filters="hasActiveFilters"
      :clear-button-text="t('trainings_public.clear')"
      @clear="clearFilters"
    >
      <FormInput
        v-model="filters.name"
        :label="t('trainings_public.search_label')"
        :placeholder="t('trainings_public.search_placeholder')"
        @input="debouncedFetch"
      />

      <FormSelect
        v-model="filters.training_type"
        :label="t('trainings_public.filter_type')"
        :options="typeOptions"
        option-value="value"
        option-label="label"
        :placeholder="t('trainings_public.filter_all')"
        @change="applyFilters"
      />
    </FilterBar>

    <!-- Loading -->
    <LoadingSpinner v-if="trainingStore.isLoading" />

    <!-- Error -->
    <AlertBox v-else-if="trainingStore.hasError" variant="error" :message="trainingStore.hasError" />

    <!-- Content -->
    <template v-else>
      <div
        v-if="trainingStore.trainingsList.length > 0"
        class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5"
      >
        <div
          v-for="training in trainingStore.trainingsList"
          :key="training.id"
          class="group bg-white dark:bg-zinc-700 rounded-xl border border-zinc-200 dark:border-zinc-600 shadow-sm overflow-hidden flex flex-col hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 cursor-pointer"
          @click="goToTraining(training)"
        >
          <!-- Logo -->
          <div
            class="h-36 flex items-center justify-center bg-zinc-100 dark:bg-zinc-800 border-b border-zinc-200 dark:border-zinc-600"
          >
            <div
              class="w-24 h-24 rounded-xl bg-white border border-zinc-200 dark:border-zinc-600 flex items-center justify-center overflow-hidden"
            >
              <img
                v-if="training.entity?.logo && !logoErrors.has(training.id)"
                :src="training.entity.logo"
                :alt="training.entity.name"
                class="w-16 h-16 object-contain group-hover:scale-105 transition-transform duration-300"
                @error="onLogoError(training.id)"
              />
              <PhBuilding
                v-else-if="logoErrors.has(training.id)"
                class="w-10 h-10 text-zinc-400"
                weight="duotone"
              />
              <span v-else class="text-3xl font-bold text-zinc-400 select-none">
                {{ getInitials(training.entity?.name || training.name) }}
              </span>
            </div>
          </div>

          <!-- Info -->
          <div class="p-4 flex flex-col flex-1">
            <span class="type-badge mb-2">{{ trainingStore.getTrainingTypeLabel(training.training_type) }}</span>

            <h3 class="font-semibold text-zinc-900 dark:text-zinc-100 leading-snug line-clamp-2 mb-1">
              {{ training.name }}
            </h3>

            <p
              v-if="training.entity?.name"
              class="text-xs text-zinc-500 dark:text-zinc-400 flex items-center gap-1.5 mt-auto pt-3 border-t border-zinc-200 dark:border-zinc-600"
            >
              <font-awesome-icon :icon="['fas', 'building']" class="w-3 h-3 flex-shrink-0" />
              <span class="truncate">{{ training.entity.name }}</span>
            </p>
          </div>
        </div>
      </div>

      <EmptyState
        v-else
        :title="t('trainings_public.empty_title')"
        :description="t('trainings_public.empty_description')"
      >
        <template #action>
          <button class="cta-button" @click="clearFilters">
            {{ t('trainings_public.clear') }}
          </button>
        </template>
      </EmptyState>

      <!-- Pagination -->
      <div
        v-if="trainingStore.trainingsList.length > 0 && trainingStore.pagination.last_page > 1"
        class="flex justify-center mt-8 gap-2"
      >
        <button
          v-for="page in trainingStore.pagination.last_page"
          :key="page"
          @click="goToPage(page)"
          class="pagination-btn"
          :class="{ active: page === trainingStore.pagination.current_page }"
        >
          {{ page }}
        </button>
      </div>
    </template>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { PhBuilding } from '@phosphor-icons/vue'
import { useTrainingStore } from '@/stores/training.store'
import { useTenantColors } from '@/composables/useTenantColors'
import { getInitials } from '@/lib/utils'
import { PageHeader } from '@/components/headers'
import { FilterBar, FormInput, FormSelect } from '@/components/forms'
import { LoadingSpinner, AlertBox, EmptyState } from '@/components/feedback'

const { t } = useI18n()
const router = useRouter()
const trainingStore = useTrainingStore()

const logoErrors = ref(new Set())
const onLogoError = (id) => { logoErrors.value = new Set(logoErrors.value.add(id)) }
const { primaryColor } = useTenantColors()

const filters = ref({ name: '', training_type: '' })
let fetchTimeout = null
const hasActiveFilters = computed(() => !!(filters.value.name || filters.value.training_type))

const typeOptions = [
  { value: 'commercial', label: 'Comercial' },
  { value: 'technical', label: 'Técnico' },
  { value: 'operations', label: 'Operações' },
  { value: 'financial', label: 'Financeiro' },
  { value: 'marketing', label: 'Marketing' },
  { value: 'communication', label: 'Comunicação' },
]

function debouncedFetch() {
  if (fetchTimeout) clearTimeout(fetchTimeout)
  fetchTimeout = setTimeout(() => applyFilters(), 400)
}

function applyFilters() {
  const params = {}
  if (filters.value.name) params.name = filters.value.name
  if (filters.value.training_type) params.training_type = filters.value.training_type
  trainingStore.fetchTrainings(params)
}

function clearFilters() {
  filters.value = { name: '', training_type: '' }
  trainingStore.fetchTrainings()
}

function goToTraining(training) {
  router.push(`/trainings/${training.id}`)
}

function goToPage(page) {
  const params = { page }
  if (filters.value.name) params.name = filters.value.name
  if (filters.value.training_type) params.training_type = filters.value.training_type
  trainingStore.fetchTrainings(params)
}

onMounted(() => {
  trainingStore.fetchTrainings()
})
</script>

<style scoped>
.type-badge {
  display: inline-flex;
  align-items: center;
  padding: 0.2rem 0.6rem;
  font-size: 0.7rem;
  font-weight: 600;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  border-radius: 9999px;
  color: #52525b;
  background-color: #f4f4f5;
  width: fit-content;
}

.dark .type-badge {
  color: #d4d4d8;
  background-color: #3f3f46;
}

.cta-button {
  display: inline-flex;
  align-items: center;
  padding: 0.625rem 1.25rem;
  background-color: v-bind('primaryColor');
  color: white;
  font-size: 0.875rem;
  font-weight: 600;
  border-radius: 0.5rem;
  transition: all 0.2s;
}

.cta-button:hover {
  filter: brightness(0.9);
}

.pagination-btn {
  width: 2.25rem;
  height: 2.25rem;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 0.5rem;
  font-size: 0.875rem;
  font-weight: 500;
  background-color: white;
  color: #52525b;
  border: 1px solid #e4e4e7;
  transition: all 0.15s;
}

.pagination-btn:hover {
  background-color: v-bind('primaryColor + "10"');
  color: v-bind('primaryColor');
  border-color: v-bind('primaryColor + "40"');
}

.pagination-btn.active {
  background-color: v-bind('primaryColor');
  color: white;
  border-color: v-bind('primaryColor');
}

.dark .pagination-btn {
  background-color: #3f3f46;
  color: #d4d4d8;
  border-color: #52525b;
}

.dark .pagination-btn.active {
  background-color: v-bind('primaryColor');
  color: white;
}
</style>
