<template>
  <div class="max-w-full mx-auto px-2 pb-2 min-h-screen">
    <PageHeader
      :title="t('my_courses.title')"
      :subtitle="t('my_courses.subtitle')"
      :show-breadcrumbs="true"
      :show-button="false"
    />

    <FilterBar
      layout="custom"
      custom-grid="grid-cols-1 md:grid-cols-[1fr_1fr_auto_auto]"
      :has-filters="hasActiveFilters"
      :clear-button-text="t('my_courses.clear')"
      @clear="clearFilters"
    >
      <FormInput
        v-model="filters.search"
        :icon="formIcons.search"
        :label="t('my_courses.search_label')"
        :placeholder="t('my_courses.search_placeholder')"
        @input="handleDebouncedSearch"
      />

      <FormSelect
        v-model="filters.status"
        :label="t('my_courses.status_label')"
        :options="statusOptions"
        option-value="value"
        option-label="label"
        :placeholder="t('my_courses.status_placeholder')"
        :empty-label="t('my_courses.status_all')"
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
      <DataTable v-if="viewMode === 'table'" :columns="columns" :data="paginatedCoursesList">
        <template #cell-name="{ value }">
          <div class="text-sm font-medium text-zinc-900 dark:text-zinc-100">
            {{ value }}
          </div>
        </template>

        <template #cell-progress="{ value }">
          <div class="flex items-center gap-2">
            <div class="flex-1 h-2 bg-zinc-200 dark:bg-zinc-600 rounded-full overflow-hidden">
              <div class="progress-bar" :style="{ width: `${value}%` }"></div>
            </div>
            <span class="text-sm text-zinc-600 dark:text-zinc-400 whitespace-nowrap">
              {{ value }}%
            </span>
          </div>
        </template>

        <template #cell-status="{ value }">
          <span
            class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium"
            :class="getStatusClass(value)"
          >
            {{ getStatusLabel(value) }}
          </span>
        </template>

        <template #cell-duration="{ value }">
          <span class="text-sm text-zinc-500 dark:text-zinc-400">
            {{ value }}
          </span>
        </template>

        <template #cell-lessons_count="{ value }">
          <span class="text-sm text-zinc-500 dark:text-zinc-400"> {{ value }} {{ t('my_courses.lessons') }} </span>
        </template>

        <template #cell-actions="{ item }">
          <div class="flex items-center justify-end gap-2">
            <button @click="router.push({ name: 'my-course-details', params: { id: item.id } })" class="table-action-button">
              {{ item.status === 'completed' ? t('my_courses.review') : t('my_courses.continue_btn') }}
            </button>
          </div>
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
              {{ emptyStateTitle }}
            </h3>

            <p class="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
              {{ emptyStateDescription }}
            </p>

            <div class="mt-6">
              <BaseButton variant="primary" @click="router.push({ name: 'courses-catalog' })">
                {{ t('my_courses.explore_courses') }}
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
          class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-5"
        >
          <MyCourseCard
            v-for="course in paginatedCoursesList"
            :key="course.id"
            :course="course"
            @view-details="router.push({ name: 'my-course-details', params: { id: course.id } })"
          >
            <template v-if="course.status === 'completed'" #badge>
              <span class="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold backdrop-blur-sm bg-green-500/90 text-white">
                {{ getStatusLabel('completed') }}
              </span>
            </template>

            <template #actions>
              <button
                class="card-action-button w-full"
                @click.stop="router.push({ name: 'my-course-details', params: { id: course.id } })"
              >
                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    stroke-width="2"
                    d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z"
                  />
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    stroke-width="2"
                    d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                  />
                </svg>
                {{
                  course.status === 'completed'
                    ? t('my_courses.review')
                    : course.progress === 0
                      ? t('my_courses.start_btn')
                      : t('my_courses.continue_btn')
                }}
              </button>
            </template>
          </MyCourseCard>
        </div>

        <EmptyState v-else :title="emptyStateTitle" :description="emptyStateDescription">
          <template #action>
            <BaseButton variant="primary" @click="router.push({ name: 'courses-catalog' })">
              {{ t('my_courses.explore_courses') }}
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
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { useTenantColors } from '@/composables/useTenantColors'
import { useUserCoursesStore } from '@/stores/userCourses.store'
import { useAuthStore } from '@/stores/auth.store'
import { useMyCourses } from '@/composables/useMyCourses'
import { PageHeader } from '@/components/headers'
import { BaseButton } from '@/components/buttons'
import { FormInput, FormSelect, FilterBar } from '@/components/forms'
import { formIcons } from '@/config/formIcons'
import { LoadingSpinner, AlertBox, EmptyState } from '@/components/feedback'
import { DataTable, Pagination } from '@/components/tables'
import { ViewToggle } from '@/components/forms'
import { CatalogCourseCard, MyCourseCard } from '@/components/cards'
import { getStatusClass } from '@/lib/utils'
import { useListManager } from '@/composables/useListManager'

const { t } = useI18n()
const { primaryColor } = useTenantColors()
const router = useRouter()
const userCoursesStore = useUserCoursesStore()
const authStore = useAuthStore()

const { isLoading, hasError, loadCourses } = useMyCourses({ userCoursesStore, authStore, t })

const currentPage = ref(1)

const initialFilters = {
  search: '',
  status: null,
}

const {
  viewMode,
  filters,
  hasActiveFilters,
  debouncedSearch,
  clearFilters: resetFilters,
} = useListManager(initialFilters, { defaultViewMode: 'cards' })

const statusOptions = computed(() => [
  { value: 'in-progress', label: t('my_courses.status_in_progress') },
  { value: 'completed', label: t('my_courses.status_completed_plural') },
  { value: 'saved', label: t('my_courses.status_saved_plural') },
])

const coursesList = computed(() => {
  let courses = userCoursesStore.enrolledCourses

  if (filters.value.status) {
    courses = courses.filter((course) => course.status === filters.value.status)
  }

  if (filters.value.search) {
    const search = filters.value.search.toLowerCase()
    courses = courses.filter(
      (course) =>
        course.name.toLowerCase().includes(search) ||
        (course.description && course.description.toLowerCase().includes(search)),
    )
  }

  return courses
})

const PER_PAGE = 12

const paginatedCoursesList = computed(() => {
  const start = (currentPage.value - 1) * PER_PAGE
  return coursesList.value.slice(start, start + PER_PAGE)
})

const pagination = computed(() => {
  const total = coursesList.value.length
  return {
    current_page: currentPage.value,
    last_page: Math.ceil(total / PER_PAGE) || 1,
    total,
    per_page: PER_PAGE,
  }
})

const columns = computed(() => [
  { key: 'id', label: t('my_courses.col_id'), align: 'left', nowrap: true },
  { key: 'name', label: t('my_courses.col_name'), align: 'left', fontWeight: 'medium' },
  { key: 'duration', label: t('my_courses.col_duration'), align: 'left', nowrap: true },
  { key: 'lessons_count', label: t('my_courses.col_lessons'), align: 'left', nowrap: true },
  { key: 'progress', label: t('my_courses.col_progress'), align: 'left' },
  { key: 'status', label: t('my_courses.col_status'), align: 'left', nowrap: true },
  { key: 'actions', label: t('my_courses.col_actions'), align: 'right', nowrap: true },
])

const getStatusLabel = (status) => {
  const labels = {
    'in-progress': t('my_courses.status_in_progress'),
    completed: t('my_courses.status_completed'),
    saved: t('my_courses.status_saved'),
  }
  return labels[status] || t('my_courses.status_unknown')
}

const emptyStateTitle = computed(() => {
  if (hasActiveFilters.value) {
    return t('my_courses.empty_search_title')
  }

  switch (filters.value.status) {
    case 'in-progress':
      return t('my_courses.empty_in_progress_title')
    case 'completed':
      return t('my_courses.empty_completed_title')
    case 'saved':
      return t('my_courses.empty_saved_title')
    default:
      return t('my_courses.empty_default_title')
  }
})

const emptyStateDescription = computed(() => {
  if (hasActiveFilters.value) {
    return t('my_courses.empty_search_description')
  }

  switch (filters.value.status) {
    case 'in-progress':
      return t('my_courses.empty_in_progress_description')
    case 'completed':
      return t('my_courses.empty_completed_description')
    case 'saved':
      return t('my_courses.empty_saved_description')
    default:
      return t('my_courses.empty_default_description')
  }
})

const handleSearch = () => { currentPage.value = 1 }

const handleDebouncedSearch = () => debouncedSearch(handleSearch)

const clearFilters = () => resetFilters(handleSearch)

const goToPage = (page) => { currentPage.value = page }

onMounted(loadCourses)
</script>

<style scoped>
.progress-bar {
  height: 100%;
  background-color: v-bind('primaryColor');
  transition: all 0.3s;
}

.table-action-button {
  display: inline-flex;
  align-items: center;
  gap: 0.25rem;
  padding: 0.375rem 0.75rem;
  font-size: 0.875rem;
  font-weight: 500;
  color: v-bind('primaryColor');
  border-radius: 0.5rem;
  transition: all 0.2s;
}

.table-action-button:hover {
  background-color: v-bind('primaryColor + "08"');
}

.dark .table-action-button {
  color: v-bind('primaryColor');
  filter: brightness(1.2);
}

.dark .table-action-button:hover {
  background-color: v-bind('primaryColor + "20"');
}

.card-action-button {
  flex: 1;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  padding: 0.5rem 1rem;
  font-size: 0.875rem;
  font-weight: 500;
  color: rgb(82 82 91);
  background-color: rgb(244 244 245);
  border-radius: 0.5rem;
  transition: all 0.2s;
}

.card-action-button:hover {
  background-color: rgb(228 228 231);
  color: rgb(39 39 42);
}

.dark .card-action-button {
  color: rgb(212 212 216);
  background-color: rgb(63 63 70);
}

.dark .card-action-button:hover {
  background-color: rgb(82 82 91);
  color: rgb(244 244 245);
}
</style>
