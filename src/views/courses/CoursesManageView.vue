<template>
  <div class="max-w-full mx-auto px-2 pb-2 min-h-screen">
    <PageHeader
      :title="t('courses_manage.title')"
      :subtitle="t('courses_manage.subtitle')"
      :show-breadcrumbs="true"
      :show-button="true"
      :button-text="t('courses_manage.new_course')"
      @action-click="router.push({ name: 'admin-courses-create' })"
    />

    <FilterBar
      layout="custom"
      custom-grid="grid-cols-1 md:grid-cols-[1fr_1fr_1fr_auto_auto]"
      :has-filters="hasActiveFilters"
      :clear-button-text="t('courses_manage.clear_filters')"
      show-date-range
      :date-range="filters.dateRange"
      @update:date-range="filters.dateRange = $event"
      @clear="clearFilters"
    >
      <FormInput
        v-model="filters.name"
        :icon="formIcons.search"
        :label="t('courses_manage.filter_name')"
        :placeholder="t('courses_manage.filter_name_placeholder')"
        @input="debouncedSearch"
      />

      <FormSelect
        v-model="filters.training_id"
        :label="t('courses_manage.filter_training')"
        :options="trainingsList"
        option-value="id"
        option-label="name"
        :placeholder="t('courses_manage.filter_select')"
        :empty-label="t('courses_manage.filter_all_trainings')"
        searchable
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
      <DataTable v-if="viewMode === 'table'" :columns="columns" :data="coursesList">
        <template #cell-name="{ value, item }">
          <div class="flex items-center gap-3">
            <!-- miniatura da capa (some quando o curso não tem) -->
            <div
              v-if="item.thumbnail_path"
              class="relative w-16 aspect-video flex-shrink-0 overflow-hidden rounded bg-zinc-200 dark:bg-zinc-700"
              data-testid="course-table-cover"
            >
              <CourseCover :course="item" />
            </div>
            <div class="text-sm font-medium text-zinc-900 dark:text-zinc-100">
              {{ value }}
            </div>
          </div>
        </template>

        <template #cell-training="{ item }">
          <span class="text-sm text-zinc-900 dark:text-zinc-100">
            {{ item.training?.name || '-' }}
          </span>
        </template>

        <template #cell-entity="{ item }">
          <span class="text-sm text-zinc-900 dark:text-zinc-100">
            {{ item.training?.entity?.name || '-' }}
          </span>
        </template>

        <template #cell-price="{ value }">
          <span class="text-sm text-zinc-500 dark:text-zinc-400">
            {{ value ? `R$ ${formatPrice(value)}` : '-' }}
          </span>
        </template>

        <template #cell-course_dependency_id="{ value }">
          <span class="text-sm text-zinc-500 dark:text-zinc-400">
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
            @edit="router.push(editRoute(item))"
            @delete="confirmDelete(item)"
          />
        </template>

        <template #empty>
          <div class="text-center py-12">
            <svg
              class="mx-auto h-12 w-12 text-zinc-400 dark:text-zinc-500"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"
              />
            </svg>

            <h3 class="mt-2 text-sm font-medium text-zinc-900 dark:text-zinc-100">
              {{ t('courses_manage.empty_title') }}
            </h3>

            <p class="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
              {{
                hasActiveFilters
                  ? t('courses_manage.empty_filtered')
                  : t('courses_manage.empty_default')
              }}
            </p>

            <div class="mt-6">
              <BaseButton variant="primary" @click="router.push({ name: 'admin-courses-create' })">
                {{ t('courses_manage.new_course') }}
              </BaseButton>
            </div>
          </div>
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
          v-if="coursesList.length > 0"
          class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-6"
        >
          <CatalogCourseCard
            v-for="course in coursesList"
            :key="course.id"
            :course="course"
            neutral
            :show-wishlist="false"
            :show-actions="false"
            show-menu
            :menu-label="t('courses_manage.col_actions')"
            :edit-label="t('courses_manage.action_edit')"
            :delete-label="t('courses_manage.action_delete')"
            @view-details="router.push(editRoute(course))"
            @edit="router.push(editRoute(course))"
            @delete="confirmDelete(course)"
          />
        </div>

        <EmptyState
          v-else
          :title="t('courses_manage.empty_title')"
          :description="
            hasActiveFilters
              ? t('courses_manage.empty_filtered')
              : t('courses_manage.empty_default')
          "
        >
          <template #action>
            <BaseButton variant="primary" @click="router.push({ name: 'admin-courses-create' })">
              {{ t('courses_manage.new_course') }}
            </BaseButton>
          </template>
        </EmptyState>

        <div v-if="coursesList.length > 0" class="mt-6">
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
      :title="t('courses_manage.delete_modal_title')"
      :confirm-text="t('courses_manage.delete_confirm')"
      :cancel-text="t('courses_manage.delete_cancel')"
      :loading="isDeletingCourse"
      @confirm="handleDelete"
      @cancel="showDeleteModal = false"
    >
      {{ t('courses_manage.delete_confirm_message') }}
      <strong class="text-zinc-900 dark:text-zinc-100">{{ courseToDelete?.name }}</strong
      >{{ t('courses_manage.delete_confirm_suffix') }}
    </ConfirmModal>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { useCourseStore } from '@/stores/course.store'
import { useAuthStore } from '@/stores/auth.store'
import { PageHeader } from '@/components/headers'
import { BaseButton } from '@/components/buttons'
import { ConfirmModal } from '@/components/modals'
import { FormInput, FormSelect, FilterBar } from '@/components/forms'
import { formIcons } from '@/config/formIcons'
import { LoadingSpinner, AlertBox, EmptyState } from '@/components/feedback'
import { DataTable, TableActions, Pagination } from '@/components/tables'
import CourseCover from '@/components/common/CourseCover.vue'
import { ViewToggle } from '@/components/forms'
import { CatalogCourseCard } from '@/components/cards'
import { useToast } from '@/composables/useToast'
import { formatPrice, formatDate } from '@/lib/utils'

const { t } = useI18n()
const toast = useToast()
const router = useRouter()
const courseStore = useCourseStore()
const authStore = useAuthStore()
const isTrainer = computed(() => authStore.hasRole('trainer'))

const viewMode = ref('cards')
const showDeleteModal = ref(false)
const courseToDelete = ref(null)
const isDeletingCourse = ref(false)
let searchTimeout = null

const initialFilters = {
  name: '',
  training_id: null,
  dateRange: null,
}

const filters = ref({ ...initialFilters })

const hasActiveFilters = computed(() => {
  return (
    filters.value.name !== initialFilters.name ||
    filters.value.training_id !== initialFilters.training_id ||
    filters.value.dateRange !== initialFilters.dateRange
  )
})

const coursesList = computed(() => courseStore.coursesList)
const trainingsList = computed(() => courseStore.trainingsList)
const isLoading = computed(() => courseStore.isLoading)
const hasError = computed(() => courseStore.hasError)
const pagination = computed(() => courseStore.pagination)

const columns = computed(() => [
  { key: 'id', label: 'ID', align: 'left', nowrap: true },
  { key: 'name', label: t('courses_manage.col_name'), align: 'left', fontWeight: 'medium' },
  { key: 'training', label: t('courses_manage.col_training'), align: 'left', nowrap: true },
  { key: 'entity', label: t('courses_manage.col_entity'), align: 'left', nowrap: true },
  { key: 'price', label: t('courses_manage.col_price'), align: 'left', nowrap: true },
  { key: 'course_dependency_id', label: t('courses_manage.col_dependency'), align: 'left', nowrap: true },
  { key: 'created_at', label: t('courses_manage.col_created_at'), align: 'left', nowrap: true },
  { key: 'actions', label: t('courses_manage.col_actions'), align: 'right', nowrap: true },
])

const toDateString = (date) => new Date(date).toISOString().split('T')[0]

// Course listing isn't auto-scoped server-side for Trainer (unlike exams/
// dashboard), so a Trainer only ever sees their own courses here.
const withOwnerFilter = (apiFilters) =>
  isTrainer.value ? { ...apiFilters, instructor_id: authStore.user?.id } : apiFilters

const handleSearch = () => {
  const apiFilters = { ...filters.value }
  if (apiFilters.dateRange?.length === 2) {
    apiFilters.created_at = [toDateString(apiFilters.dateRange[0]), toDateString(apiFilters.dateRange[1])]
  }
  delete apiFilters.dateRange
  courseStore.fetchCourses(withOwnerFilter(apiFilters))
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
  courseStore.fetchCourses(withOwnerFilter({ ...filters.value, page }))
}

// O curso já existe: editar sempre abre a tela de edição, nunca o wizard de criação.
const editRoute = (course) => ({ name: 'course-edit', params: { id: course.id } })

const confirmDelete = (course) => {
  courseToDelete.value = course
  showDeleteModal.value = true
}

const handleDelete = async () => {
  try {
    isDeletingCourse.value = true
    await courseStore.deleteCourse(courseToDelete.value.id)
    showDeleteModal.value = false
    courseToDelete.value = null
  } catch (error) {
    toast.error('Erro ao deletar curso. Tente novamente.')
  } finally {
    isDeletingCourse.value = false
  }
}

onMounted(async () => {
  // Paralelo, não sequencial: fetchCourses precisa setar isLoading logo no
  // primeiro tick do mount (antes do primeiro paint) pra tela já entrar no
  // estado de loading. Um await fetchTrainings() antes disso deixava uma
  // janela — a duração inteira dessa requisição — em que a view renderizava
  // o que sobrou da última vez que a store 'course' foi tocada (erro de
  // outra tela, lista de outro filtro) antes do loading realmente começar.
  await Promise.allSettled([courseStore.fetchTrainings(), courseStore.fetchCourses(withOwnerFilter({}))])
})
</script>
