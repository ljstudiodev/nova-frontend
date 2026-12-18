<template>
  <div class="min-h-screen">
    <LoadingSpinner v-if="isLoading" class="py-20" />

    <AlertBox v-else-if="hasError" variant="error" :message="hasError" class="m-8" />

    <template v-else-if="course">
      <MyCourseHeader
        :course-name="course.name"
        :progress="courseProgress"
        :lessons-count="lessonsCount"
        :status="enrolledCourse?.status"
        :status-class="getStatusClass(enrolledCourse?.status)"
        :status-label="getStatusLabel(enrolledCourse?.status)"
        @back="router.push({ name: 'my-courses' })"
      />

      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div class="grid grid-cols-1 lg:grid-cols-4 gap-6">
          <div class="lg:col-span-3">
            <div
              class="bg-white dark:bg-zinc-700 rounded-lg shadow-md dark:shadow-xl dark:shadow-black/25 p-6 border border-zinc-200 dark:border-zinc-600"
            >
              <h2 class="text-xl font-bold text-zinc-900 dark:text-white mb-6">{{ t('my_course_details.section_modules') }}</h2>

              <LoadingSpinner v-if="loadingNodes" />

              <AlertBox v-else-if="nodesError" variant="error" :message="nodesError" />

              <div v-else-if="nodes.length > 0" class="space-y-4">
                <NodeAccordion
                  v-for="(node, index) in nodes"
                  :key="node.id"
                  :node="node"
                  :index="index"
                  :course-id="route.params.id"
                  @lesson-click="handleLessonClick"
                  @exam-click="handleExamClick"
                />
              </div>

              <EmptyState
                v-else
                :title="t('my_course_details.empty_title')"
                :description="t('my_course_details.empty_description')"
              />
            </div>

            <div v-if="nodes.length > 0 && courseExam" class="mt-6" data-testid="final-exam-section">
              <div
                class="bg-white dark:bg-zinc-700 rounded-lg shadow-md dark:shadow-xl dark:shadow-black/25 p-6 border border-zinc-200 dark:border-zinc-600"
              >
                <h2
                  class="text-xl font-bold text-zinc-900 dark:text-white mb-4 flex items-center gap-2"
                >
                  <svg
                    class="w-6 h-6 text-[var(--color-primary)] dark:text-[var(--color-secondary)]"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      stroke-linecap="round"
                      stroke-linejoin="round"
                      stroke-width="2"
                      d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                    />
                  </svg>
                  {{ t('my_course_details.final_exam') }}
                </h2>

                <div class="p-6 rounded-lg border-2 bg-red-50 dark:bg-zinc-800 border-red-200 dark:border-red-900">
                  <div class="flex items-start justify-between gap-4">
                    <div class="flex items-start gap-4">
                      <div
                        class="w-12 h-12 rounded-full bg-red-600 text-white flex items-center justify-center flex-shrink-0"
                      >
                        <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path
                            stroke-linecap="round"
                            stroke-linejoin="round"
                            stroke-width="2"
                            d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z"
                          />
                        </svg>
                      </div>

                      <div class="flex-1">
                        <h3 class="text-xl font-bold text-zinc-900 dark:text-white mb-2">{{ courseExam.name }}</h3>
                        <p class="text-sm text-zinc-600 dark:text-zinc-300 mb-3">
                          {{ courseExam.description || t('my_course_details.final_exam_description') }}
                        </p>

                        <div class="flex items-center gap-4 text-sm text-zinc-600 dark:text-zinc-300">
                          <span v-if="courseExam.duration_minutes" class="flex items-center gap-1">
                            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                            {{ courseExam.duration_minutes }} min
                          </span>

                          <span v-if="courseExam.passing_score" class="flex items-center gap-1 font-semibold">
                            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                            </svg>
                            Mínimo {{ courseExam.passing_score }}%
                          </span>

                          <span v-if="courseExam.max_attempts" class="flex items-center gap-1">
                            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                            </svg>
                            {{ courseExam.max_attempts }} tentativas
                          </span>
                        </div>
                      </div>
                    </div>

                    <button
                      @click="goToFinalExam"
                      :disabled="!canTakeFinalExam"
                      class="px-6 py-3 bg-red-600 hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold rounded-lg transition-colors flex items-center gap-2 flex-shrink-0"
                    >
                      <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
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
                      {{ finalExamButtonLabel }}
                    </button>
                  </div>

                  <p
                    v-if="hasPassed"
                    class="mt-4 text-sm font-semibold text-green-700 dark:text-green-400"
                    data-testid="final-exam-passed"
                  >
                    {{ t('my_course_details.exam_passed', { score: passedAttempt.score }) }}
                  </p>
                  <p
                    v-else-if="attemptsExhausted"
                    class="mt-4 text-sm font-semibold text-red-700 dark:text-red-400"
                    data-testid="final-exam-exhausted"
                  >
                    {{ t('my_course_details.exam_exhausted') }}
                  </p>
                  <p
                    v-else-if="attemptsUsed > 0 && maxAttempts"
                    class="mt-4 text-sm text-zinc-600 dark:text-zinc-300"
                    data-testid="final-exam-attempts"
                  >
                    {{ t('my_course_details.exam_attempts_used', { used: attemptsUsed, max: maxAttempts }) }}
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div class="lg:col-span-1">
            <div
              class="bg-white dark:bg-zinc-700 rounded-lg shadow-md dark:shadow-xl dark:shadow-black/25 p-6 border border-zinc-200 dark:border-zinc-600 sticky top-24"
            >
              <!-- capa em destaque no topo do cartão (some quando o curso não tem) -->
              <div
                v-if="course.thumbnail_path"
                class="relative -mx-6 -mt-6 mb-6 aspect-video overflow-hidden rounded-t-lg bg-zinc-200 dark:bg-zinc-700"
                data-testid="my-course-details-cover"
              >
                <CourseCover :course="course" />
              </div>

              <h3 class="text-base font-bold text-zinc-900 dark:text-white mb-4">{{ t('my_course_details.about_course') }}</h3>

              <p v-if="course.description" class="text-sm text-zinc-600 dark:text-zinc-400 mb-6">
                {{ course.description }}
              </p>

              <div class="space-y-3 mb-6">
                <div class="flex items-center gap-3 text-sm">
                  <svg
                    class="w-5 h-5 text-zinc-500 dark:text-zinc-400"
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
                  <span class="text-zinc-700 dark:text-zinc-300"> {{ t('my_course_details.n_modules', { n: nodesCount }) }} </span>
                </div>

                <div class="flex items-center gap-3 text-sm">
                  <svg
                    class="w-5 h-5 text-zinc-500 dark:text-zinc-400"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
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
                  <span class="text-zinc-700 dark:text-zinc-300"> {{ t('my_course_details.n_lessons', { n: lessonsCount }) }} </span>
                </div>

                <div class="flex items-center gap-3 text-sm">
                  <svg
                    class="w-5 h-5 text-zinc-500 dark:text-zinc-400"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      stroke-linecap="round"
                      stroke-linejoin="round"
                      stroke-width="2"
                      d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                    />
                  </svg>
                  <span class="text-zinc-700 dark:text-zinc-300"> {{ t('my_course_details.lifetime_access') }} </span>
                </div>
              </div>

              <div
                v-if="course.training?.entity"
                class="pt-6 border-t border-zinc-200 dark:border-zinc-600"
              >
                <p class="text-xs text-zinc-500 dark:text-zinc-400 mb-3">{{ t('my_course_details.offered_by') }}</p>
                <div class="flex items-center gap-3">
                  <img
                    v-if="course.training.entity.logo"
                    :src="course.training.entity.logo"
                    :alt="course.training.entity.name"
                    class="w-10 h-10 object-contain rounded-lg bg-zinc-100 dark:bg-zinc-600 p-1"
                    @error="$event.target.style.display = 'none'"
                  />
                  <div
                    v-else
                    class="w-10 h-10 bg-zinc-600 rounded-lg flex items-center justify-center text-white font-bold text-sm"
                  >
                    {{ getInitials(course.training.entity.name) }}
                  </div>
                  <span class="text-sm font-medium text-zinc-900 dark:text-white">
                    {{ course.training.entity.name }}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </template>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { useCourseStore } from '@/stores/course.store'
import CourseCover from '@/components/common/CourseCover.vue'
import { useUserCoursesStore } from '@/stores/userCourses.store'
import { useAuthStore } from '@/stores/auth.store'
import { useTenantColors } from '@/composables/useTenantColors'
import { useCourseStructure } from '@/composables/useCourseStructure'
import { useMyCourses } from '@/composables/useMyCourses'
import { useCourseAccessGate } from '@/composables/useCourseAccessGate'
import { useCourseFinalExam } from '@/composables/useCourseFinalExam'
import { getInitials, getStatusClass } from '@/lib/utils'
import { LoadingSpinner, AlertBox, EmptyState } from '@/components/feedback'
import { MyCourseHeader } from '@/components/headers'
import { NodeAccordion } from '@/components/common'

const { t } = useI18n()
const { primaryColor } = useTenantColors()

const route = useRoute()
const router = useRouter()
const courseStore = useCourseStore()
const userCoursesStore = useUserCoursesStore()
const authStore = useAuthStore()

// Access is validated against the server list, not against the browser's local cache.
const { loadCourses: loadMyCourses, hasError: myCoursesError } = useMyCourses({
  userCoursesStore,
  authStore,
  t,
})
const { ensureAccess } = useCourseAccessGate({
  userCoursesStore,
  loadCourses: loadMyCourses,
  hasError: myCoursesError,
  router,
})

const course = ref(null)
// A prova final vem em `course.exam` (GET /courses/{id}); curso sem prova ativa não mostra a seção.
const {
  finalExam: courseExam,
  canTakeFinalExam,
  goToFinalExam,
  hasPassed,
  passedAttempt,
  attemptsExhausted,
  attemptsUsed,
  maxAttempts,
} = useCourseFinalExam({ course, router, route, authStore })

const finalExamButtonLabel = computed(() => {
  if (hasPassed.value) return t('my_course_details.exam_done')
  if (attemptsExhausted.value) return t('my_course_details.exam_exhausted_short')
  return t('my_course_details.exam_start')
})
const { nodes, loadingNodes, nodesError, loadNodes, mergeUserProgress } = useCourseStructure()

const isLoading = computed(() => courseStore.isLoading)
const hasError = computed(() => courseStore.hasError)

const enrolledCourse = computed(() => {
  return userCoursesStore.getCourse(Number(route.params.id))
})

const courseProgress = computed(() => {
  if (!nodes.value.length) return 0

  const totalLessons = nodes.value.reduce((total, node) => {
    return total + (node.lessons?.length || 0)
  }, 0)

  if (totalLessons === 0) return 0

  const completedLessons = nodes.value.reduce((total, node) => {
    const completed = node.lessons?.filter((lesson) => lesson.is_completed).length || 0
    return total + completed
  }, 0)

  const progress = Math.round((completedLessons / totalLessons) * 100)

  if (enrolledCourse.value && progress !== enrolledCourse.value.progress) {
    userCoursesStore.updateProgress(Number(route.params.id), progress)
  }

  return progress
})

const nodesCount = computed(() => nodes.value.length)

const lessonsCount = computed(() => {
  return nodes.value.reduce((total, node) => {
    return total + (node.lessons?.length || 0)
  }, 0)
})

const getStatusLabel = (status) => {
  const labels = {
    'in-progress': t('my_course_details.status_in_progress'),
    completed: t('my_course_details.status_completed'),
    saved: t('my_course_details.status_saved'),
  }
  return labels[status] || t('my_course_details.status_unknown')
}

const handleLessonClick = (lesson) => {
  router.push({ name: 'lesson-details', params: { courseId: course.value.id, lessonId: lesson.id } })
}

const handleExamClick = (node) => {
  if (!node.exam?.id) return
  router.push({
    name: 'exam-simple',
    params: {
      courseId: route.params.id,
      lessonId: node.lessons?.[0]?.id ?? 0,
      examId: node.exam.id,
    },
  })
}

const loadCourse = async () => {
  try {
    const response = await courseStore.fetchCourse(route.params.id)
    course.value = response.data || response
  } catch {
    // courseStore.hasError handles the error state
  }
}

onMounted(async () => {
  if (!(await ensureAccess(route.params.id))) return

  await loadCourse()
  await loadNodes(route.params.id)
  await mergeUserProgress(authStore.user?.id)
})
</script>
