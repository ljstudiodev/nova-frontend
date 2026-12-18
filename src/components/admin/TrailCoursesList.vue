<template>
  <div class="space-y-6">
    <div
      class="bg-white dark:bg-zinc-800 rounded-lg shadow-sm p-6 border border-zinc-200 dark:border-zinc-700"
    >
      <h2 class="text-lg font-semibold text-zinc-900 dark:text-zinc-100 mb-4">
        {{ t('trail_courses.available_title') }}
      </h2>

      <div v-if="availableCoursesFiltered.length > 5" class="mb-4">
        <input
          v-model="search"
          type="search"
          :placeholder="t('trail_courses.search_placeholder')"
          class="w-full px-3 py-2 border border-zinc-300 dark:border-zinc-600 rounded-lg bg-white dark:bg-zinc-900 text-sm text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 focus:outline-none focus:ring-2 focus:ring-zinc-900 dark:focus:ring-zinc-100"
          data-testid="course-search"
        />
      </div>

      <div v-if="visibleAvailable.length === 0" class="text-center py-8">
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
        <p class="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
          {{ availableCoursesFiltered.length === 0 ? t('trail_courses.all_added') : t('trail_courses.no_results') }}
        </p>
      </div>

      <div v-else class="grid grid-cols-1 gap-3">
        <div
          v-for="course in visibleAvailable"
          :key="course.id"
          class="available-course-card"
        >
          <div class="flex items-center gap-3 flex-1">
            <!-- miniatura da capa no lugar do ícone genérico -->
            <div v-if="course.thumbnail_path" class="course-icon course-icon--cover relative overflow-hidden">
              <CourseCover :course="course" />
            </div>
            <div v-else class="course-icon">
              <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="2"
                  d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"
                />
              </svg>
            </div>

            <div class="flex-1 min-w-0">
              <p class="text-sm font-medium text-zinc-900 dark:text-zinc-100 truncate">
                {{ course.name }}
              </p>
              <p class="text-xs text-zinc-500 dark:text-zinc-400">
                {{ courseMeta(course) }}
              </p>
            </div>
          </div>

          <button type="button" @click="addCourse(course)" class="add-course-button">
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M12 4v16m8-8H4"
              />
            </svg>
            {{ t('trail_courses.add') }}
          </button>
        </div>
      </div>
    </div>

    <div
      class="bg-white dark:bg-zinc-800 rounded-lg shadow-sm p-6 border border-zinc-200 dark:border-zinc-700"
    >
      <div class="flex items-center justify-between mb-4">
        <h2 class="text-lg font-semibold text-zinc-900 dark:text-zinc-100">
          {{ t('trail_courses.selected_title') }}
        </h2>
        <span class="text-sm text-zinc-500 dark:text-zinc-400">
          {{ t('trail_courses.count', { n: localSelectedCourses.length }, localSelectedCourses.length) }}
        </span>
      </div>

      <div v-if="localSelectedCourses.length === 0" class="text-center py-8">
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
            d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"
          />
        </svg>
        <p class="mt-2 text-sm font-medium text-zinc-900 dark:text-zinc-100">
          {{ t('trail_courses.empty_title') }}
        </p>
        <p class="text-sm text-zinc-600 dark:text-zinc-400">
          {{ t('trail_courses.empty_description') }}
        </p>
      </div>

      <div v-else class="space-y-2">
        <p v-if="localSelectedCourses.length > 1" class="mb-1 text-xs text-zinc-500 dark:text-zinc-400">
          {{ t('trail_courses.reorder_hint') }}
        </p>
        <div
          v-for="(course, index) in localSelectedCourses"
          :key="course.id"
          :draggable="true"
          @dragstart="handleDragStart(index)"
          @dragover.prevent
          @drop="handleDrop(index)"
          @dragenter="handleDragEnter(index)"
          @dragleave="handleDragLeave"
          :class="[
            'selected-course-card',
            draggedIndex === index ? 'opacity-50' : '',
            dragOverIndex === index ? 'course-drag-over' : '',
          ]"
        >
          <div class="flex items-center gap-2">
            <svg
              class="w-5 h-5 text-zinc-400"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M4 8h16M4 16h16"
              />
            </svg>
            <span class="course-order-badge">
              {{ index + 1 }}
            </span>
          </div>

          <div class="flex items-center gap-3 flex-1 min-w-0">
            <div v-if="course.thumbnail_path" class="course-icon course-icon--cover relative overflow-hidden">
              <CourseCover :course="course" />
            </div>
            <div v-else class="course-icon">
              <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="2"
                  d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"
                />
              </svg>
            </div>

            <div class="flex-1 min-w-0">
              <p class="text-sm font-medium text-zinc-900 dark:text-zinc-100 truncate">
                {{ course.name }}
              </p>
              <p class="text-xs text-zinc-500 dark:text-zinc-400">
                {{ courseMeta(course) }}
              </p>
            </div>
          </div>

          <div class="flex items-center gap-1">
            <button
              type="button"
              @click="moveUp(index)"
              :disabled="index === 0"
              class="action-button action-button-neutral"
              :title="t('trail_courses.move_up')"
            >
              <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="2"
                  d="M5 15l7-7 7 7"
                />
              </svg>
            </button>

            <button
              type="button"
              @click="moveDown(index)"
              :disabled="index === localSelectedCourses.length - 1"
              class="action-button action-button-neutral"
              :title="t('trail_courses.move_down')"
            >
              <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="2"
                  d="M19 9l-7 7-7-7"
                />
              </svg>
            </button>

            <button
              type="button"
              @click="removeCourse(index)"
              class="action-button action-button-primary"
              :title="t('trail_courses.remove')"
            >
              <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="2"
                  d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                />
              </svg>
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useTenantColors } from '@/composables/useTenantColors'
import { useTrailCourses } from '@/composables/useTrailCourses'
import CourseCover from '@/components/common/CourseCover.vue'

const { t } = useI18n()
const { primaryColor } = useTenantColors()

const props = defineProps({
  selectedCourses: {
    type: Array,
    default: () => [],
  },
  availableCourses: {
    type: Array,
    default: () => [],
  },
})

const emit = defineEmits(['update:selectedCourses'])

const {
  localSelectedCourses,
  draggedIndex,
  dragOverIndex,
  availableCoursesFiltered,
  addCourse,
  removeCourse,
  moveUp,
  moveDown,
  handleDragStart,
  handleDragEnter,
  handleDragLeave,
  handleDrop,
  syncFromProp,
} = useTrailCourses(
  computed(() => props.selectedCourses),
  computed(() => props.availableCourses),
  emit,
)

watch(() => props.selectedCourses, syncFromProp, { deep: true })

// Busca entre os cursos disponíveis (a caixa só aparece quando a lista é grande).
const search = ref('')
const visibleAvailable = computed(() => {
  const term = search.value.trim().toLowerCase()
  if (!term) return availableCoursesFiltered.value
  return availableCoursesFiltered.value.filter((course) => course.name?.toLowerCase().includes(term))
})

const courseMeta = (course) =>
  course.duration
    ? t('trail_courses.course_meta', { duration: course.duration, count: course.lessons_count ?? 0 })
    : t('trail_courses.lessons_only', { count: course.lessons_count ?? 0 })
</script>

<style scoped>
.available-course-card {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0.75rem;
  background-color: rgb(250, 250, 250);
  border: 1px solid rgb(228, 228, 231);
  border-radius: 0.5rem;
  transition: all 0.2s;
}

.available-course-card:hover {
  border-color: v-bind('primaryColor');
}

.dark .available-course-card {
  background-color: rgb(24, 24, 27);
  border-color: rgb(39, 39, 42);
}

.dark .available-course-card:hover {
  border-color: v-bind('primaryColor');
}

.course-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 2.5rem;
  height: 2.5rem;
  border-radius: 0.5rem;
  background-color: v-bind('primaryColor + "10"');
  color: v-bind('primaryColor');
}

.course-icon--cover {
  width: 4rem;
  height: auto;
  aspect-ratio: 16 / 9;
  flex-shrink: 0;
}

.dark .course-icon {
  background-color: v-bind('primaryColor + "20"');
  color: v-bind('primaryColor');
  filter: brightness(1.2);
}

.add-course-button {
  display: flex;
  align-items: center;
  gap: 0.25rem;
  padding: 0.375rem 0.75rem;
  background-color: v-bind('primaryColor');
  color: white;
  font-size: 0.875rem;
  font-weight: 500;
  border-radius: 0.5rem;
  transition: all 0.2s;
}

.add-course-button:hover {
  filter: brightness(0.9);
}

.selected-course-card {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 0.75rem;
  background-color: rgb(250, 250, 250);
  border: 2px solid rgb(228, 228, 231);
  border-radius: 0.5rem;
  cursor: move;
  transition: all 0.2s;
}

.dark .selected-course-card {
  background-color: rgb(24, 24, 27);
  border-color: rgb(39, 39, 42);
}

.course-drag-over {
  border-color: v-bind('primaryColor') !important;
  background-color: v-bind('primaryColor + "08"') !important;
}

.dark .course-drag-over {
  background-color: v-bind('primaryColor + "15"') !important;
}

.course-order-badge {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 1.5rem;
  height: 1.5rem;
  border-radius: 9999px;
  background-color: v-bind('primaryColor + "10"');
  color: v-bind('primaryColor');
  font-size: 0.75rem;
  font-weight: 700;
}

.dark .course-order-badge {
  background-color: v-bind('primaryColor + "20"');
  color: v-bind('primaryColor');
  filter: brightness(1.2);
}

.action-button {
  padding: 0.375rem;
  border-radius: 0.375rem;
  transition: all 0.2s;
}

.action-button:disabled {
  opacity: 0.3;
  cursor: not-allowed;
}

.action-button-neutral {
  color: rgb(82, 82, 91);
}

.action-button-neutral:hover:not(:disabled) {
  color: rgb(24, 24, 27);
}

.dark .action-button-neutral {
  color: rgb(161, 161, 170);
}

.dark .action-button-neutral:hover:not(:disabled) {
  color: rgb(244, 244, 245);
}

.action-button-primary {
  color: v-bind('primaryColor');
}

.action-button-primary:hover:not(:disabled) {
  color: v-bind('primaryColor');
  filter: brightness(0.9);
}

.dark .action-button-primary {
  color: v-bind('primaryColor');
  filter: brightness(1.2);
}

.dark .action-button-primary:hover:not(:disabled) {
  filter: brightness(1.4);
}
</style>
