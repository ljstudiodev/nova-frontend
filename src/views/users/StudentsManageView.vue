<template>
  <div class="max-w-6xl mx-auto">
    <PageHeader
      :title="t('students_manage.title')"
      :subtitle="t('students_manage.description')"
      :show-breadcrumbs="true"
    />

    <LoadingSpinner v-if="loadingCourses" />

    <AlertBox v-else-if="coursesError" variant="error" :message="coursesError" />

    <EmptyState
      v-else-if="!hasCourses"
      :title="t('students_manage.empty_no_courses_title')"
      :description="t('students_manage.empty_no_courses_description')"
    />

    <template v-else>
      <FilterBar
        layout="custom"
        custom-grid="grid-cols-1 md:grid-cols-[1fr_1fr_1fr_auto]"
        :has-filters="hasActiveFilters"
        :clear-button-text="t('students_manage.clear_filters')"
        @clear="clearFilters"
      >
        <FormSelect
          :model-value="selectedCourseId"
          :options="courses"
          :label="t('students_manage.select_course')"
          :placeholder="t('students_manage.select_course_placeholder')"
          option-value="id"
          option-label="name"
          searchable
          @change="(course) => selectCourse(course?.id)"
        />

        <FormInput
          v-model="search"
          :label="t('students_manage.filter_name')"
          :placeholder="t('students_manage.filter_name_placeholder')"
        />

        <FormSelect
          v-model="statusFilter"
          :options="statusOptions"
          :label="t('students_manage.filter_status')"
          :empty-label="t('students_manage.filter_status_all')"
          option-value="value"
          option-label="label"
        />
      </FilterBar>

      <LoadingSpinner v-if="loadingStudents" />

      <AlertBox v-else-if="studentsError" variant="error" :message="studentsError" />

      <DataTable v-else :columns="columns" :data="filteredStudents">
        <template #cell-is_completed="{ value }">
          <span
            class="inline-flex px-2 py-1 text-xs font-medium rounded-full"
            :class="
              value
                ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400'
                : 'bg-zinc-100 text-zinc-700 dark:bg-zinc-600/40 dark:text-zinc-300'
            "
          >
            {{ value ? t('students_manage.status_completed') : t('students_manage.status_in_progress') }}
          </span>
        </template>

        <template #cell-completed_at="{ value }">
          <span class="text-sm text-zinc-500 dark:text-zinc-400">{{ value || '-' }}</span>
        </template>

        <template #empty>
          <EmptyState
            :title="t('students_manage.empty_no_students_title')"
            :description="
              hasActiveFilters
                ? t('students_manage.empty_filtered')
                : t('students_manage.empty_no_students_description')
            "
          />
        </template>
      </DataTable>
    </template>
  </div>
</template>

<script setup>
import { computed, onMounted } from 'vue'
import { useI18n } from 'vue-i18n'
import { useTrainerStudents } from '@/composables/useTrainerStudents'
import { PageHeader } from '@/components/headers'
import { FormInput, FormSelect, FilterBar } from '@/components/forms'
import { LoadingSpinner, AlertBox, EmptyState } from '@/components/feedback'
import { DataTable } from '@/components/tables'

const { t } = useI18n()

const {
  courses,
  selectedCourseId,
  search,
  statusFilter,
  filteredStudents,
  hasActiveFilters,
  loadingCourses,
  loadingStudents,
  coursesError,
  studentsError,
  hasCourses,
  loadCourses,
  selectCourse,
  clearFilters,
} = useTrainerStudents()

const statusOptions = computed(() => [
  { value: 'completed', label: t('students_manage.status_completed') },
  { value: 'in_progress', label: t('students_manage.status_in_progress') },
])

const columns = computed(() => [
  { key: 'name', label: t('students_manage.col_name'), align: 'left', fontWeight: 'medium' },
  { key: 'email', label: t('students_manage.col_email'), align: 'left' },
  { key: 'is_completed', label: t('students_manage.col_status'), align: 'left' },
  { key: 'completed_at', label: t('students_manage.col_completed_at'), align: 'left', nowrap: true },
])

onMounted(() => {
  loadCourses()
})
</script>
