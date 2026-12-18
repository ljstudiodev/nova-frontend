<template>
  <div class="min-h-screen">
    <LoadingSpinner v-if="isLoading" />

    <template v-else-if="trail">
      <PageHeader
        :title="trail.name"
        :subtitle="trail.description || t('trail_details.default_subtitle')"
        :show-breadcrumbs="true"
        :show-button="canEditTrail"
        :button-text="t('trail_details.edit_trail')"
        :show-icon="false"
        @action-click="router.push({ name: 'trails-edit', params: { id: trail.id } })"
      >
        <template #actions>
          <div class="flex items-center gap-3">
            <div
              class="hidden lg:flex items-center gap-2 px-4 py-2 bg-white/10 backdrop-blur-sm rounded-lg border border-white/20"
            >
              <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="2"
                  d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"
                />
              </svg>
              <span class="text-sm font-medium"
                >{{ enrichedCourses.length }}
                {{ enrichedCourses.length === 1 ? t('trail_details.course_singular') : t('trail_details.course_plural') }}</span
              >
            </div>

            <button
              v-if="canEditTrail"
              @click="router.push({ name: 'trails-edit', params: { id: trail.id } })"
              class="inline-flex items-center gap-2 px-5 py-2.5 bg-white hover:bg-zinc-50 dark:bg-zinc-100 dark:hover:bg-white text-zinc-900 text-sm font-semibold rounded-lg transition-all duration-200 shadow-lg hover:shadow-xl"
            >
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="2"
                  d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
                />
              </svg>
              {{ t('trail_details.edit_trail') }}
            </button>

            <button
              @click="router.push({ name: 'trails' })"
              class="px-4 py-2.5 bg-white/10 hover:bg-white/20 backdrop-blur-sm text-white font-medium rounded-lg transition-all border border-white/20"
            >
              {{ t('trail_details.back') }}
            </button>
          </div>
        </template>
      </PageHeader>

      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div v-if="enrichedCourses.length === 0" class="text-center py-16">
          <div
            class="bg-white dark:bg-zinc-800 rounded-lg shadow-sm p-12 border border-zinc-200 dark:border-zinc-700"
          >
            <svg
              class="mx-auto h-16 w-16 text-zinc-400 dark:text-zinc-500 mb-4"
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
            <h3 class="text-lg font-semibold text-zinc-900 dark:text-zinc-100 mb-2">
              {{ t('trail_details.no_courses_title') }}
            </h3>
            <p class="text-zinc-600 dark:text-zinc-400 mb-6">
              {{ t('trail_details.no_courses_description') }}
            </p>
            <button
              v-if="canEditTrail"
              @click="router.push({ name: 'trails-edit', params: { id: trail.id } })"
              class="add-courses-button"
            >
              <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="2"
                  d="M12 4v16m8-8H4"
                />
              </svg>
              {{ t('trail_details.add_courses') }}
            </button>
          </div>
        </div>

        <div v-else>
          <div class="progress-card">
            <div class="flex items-center justify-between">
              <div>
                <h3 class="text-lg font-semibold text-zinc-900 dark:text-zinc-100 mb-1">
                  {{ t('trail_details.overall_progress') }}
                </h3>
                <p class="text-sm text-zinc-600 dark:text-zinc-400">
                  {{ completedCourses }} {{ t('trail_details.of') }} {{ enrichedCourses.length }} {{ t('trail_details.courses_completed') }}
                </p>
              </div>

              <div class="text-right">
                <div class="overall-progress-text">{{ overallProgress }}%</div>
                <p class="text-sm text-zinc-600 dark:text-zinc-400 mt-1">{{ t('trail_details.complete') }}</p>
              </div>
            </div>

            <div class="mt-4 w-full bg-zinc-200 dark:bg-zinc-700 rounded-full h-3 overflow-hidden">
              <div class="overall-progress-bar" :style="{ width: `${overallProgress}%` }"></div>
            </div>
          </div>

          <div class="info-banner">
            <svg class="info-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
            <p>{{ t('trail_details.info_banner') }}</p>
          </div>

          <div class="relative">
            <div
              class="absolute left-[31px] top-0 w-1 rounded-full overflow-hidden"
              :style="{ height: `${(enrichedCourses.length - 1) * 227 + 64}px` }"
            >
              <div
                v-for="(segment, idx) in progressSegments"
                :key="idx"
                class="absolute left-0 w-full transition-all duration-500"
                :class="segment.color"
                :style="{ top: segment.top, height: segment.height }"
              ></div>
            </div>

            <div class="space-y-6">
              <div v-for="(course, index) in enrichedCourses" :key="course.id" class="relative">
                <div class="flex items-start gap-4">
                  <div
                    class="course-status-icon"
                    :class="[
                      course.isLocked
                        ? 'border-zinc-300 dark:border-zinc-700'
                        : course.progress >= 100
                          ? 'border-green-500 dark:border-green-600'
                          : course.progress > 0
                            ? 'course-status-in-progress'
                            : 'border-zinc-300 dark:border-zinc-700',
                    ]"
                  >
                    <div
                      v-if="course.isLocked"
                      class="flex items-center justify-center w-full h-full rounded-full bg-zinc-100 dark:bg-zinc-800"
                    >
                      <svg
                        class="w-7 h-7 text-zinc-400 dark:text-zinc-600"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          stroke-linecap="round"
                          stroke-linejoin="round"
                          stroke-width="2"
                          d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
                        />
                      </svg>
                    </div>

                    <div
                      v-else-if="course.progress >= 100"
                      class="flex items-center justify-center w-full h-full rounded-full bg-green-100 dark:bg-green-900/30"
                    >
                      <svg
                        class="w-7 h-7 text-green-600 dark:text-green-400"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          stroke-linecap="round"
                          stroke-linejoin="round"
                          stroke-width="3"
                          d="M5 13l4 4L19 7"
                        />
                      </svg>
                    </div>

                    <div v-else-if="course.progress > 0" class="course-in-progress-icon">
                      <svg class="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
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
                    </div>

                    <div
                      v-else
                      class="flex items-center justify-center w-full h-full rounded-full bg-zinc-100 dark:bg-zinc-800"
                    >
                      <div class="w-3 h-3 rounded-full bg-zinc-400 dark:bg-zinc-600"></div>
                    </div>
                  </div>

                  <div
                    class="course-card"
                    :class="[
                      course.isLocked
                        ? 'border-zinc-300 dark:border-zinc-700 opacity-75'
                        : course.progress >= 100
                          ? 'border-green-500 dark:border-green-600'
                          : course.progress > 0
                            ? 'course-card-in-progress'
                            : 'course-card-default',
                    ]"
                  >
                    <!-- capa do curso no topo do cartão (some quando o curso não tem) -->
                    <div
                      v-if="course.thumbnail_path"
                      class="relative aspect-video overflow-hidden rounded-t-lg bg-zinc-200 dark:bg-zinc-700"
                      data-testid="trail-course-cover"
                    >
                      <CourseCover :course="course" />
                    </div>
                    <div class="p-6 min-h-[200px] flex flex-col justify-between">
                      <div>
                        <div class="flex items-start justify-between gap-4 mb-4">
                          <div class="flex-1">
                            <div class="flex items-center gap-2 mb-2">
                              <h3 class="text-xl font-semibold text-zinc-900 dark:text-zinc-100">
                                {{ course.name }}
                              </h3>

                              <span
                                v-if="course.isLocked"
                                class="inline-flex items-center gap-1 px-2 py-0.5 bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 text-xs font-semibold rounded-full"
                              >
                                <svg
                                  class="w-3 h-3"
                                  fill="none"
                                  stroke="currentColor"
                                  viewBox="0 0 24 24"
                                >
                                  <path
                                    stroke-linecap="round"
                                    stroke-linejoin="round"
                                    stroke-width="2"
                                    d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
                                  />
                                </svg>
                                {{ t('trail_details.status_locked') }}
                              </span>

                              <span
                                v-else-if="course.progress >= 100"
                                class="inline-flex items-center gap-1 px-2 py-0.5 bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 text-xs font-semibold rounded-full"
                              >
                                <svg
                                  class="w-3 h-3"
                                  fill="none"
                                  stroke="currentColor"
                                  viewBox="0 0 24 24"
                                >
                                  <path
                                    stroke-linecap="round"
                                    stroke-linejoin="round"
                                    stroke-width="2"
                                    d="M5 13l4 4L19 7"
                                  />
                                </svg>
                                {{ t('trail_details.status_completed') }}
                              </span>

                              <span
                                v-else-if="course.progress > 0"
                                class="inline-flex items-center gap-1 px-2 py-0.5 bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400 text-xs font-semibold rounded-full"
                              >
                                <svg
                                  class="w-3 h-3"
                                  fill="none"
                                  stroke="currentColor"
                                  viewBox="0 0 24 24"
                                >
                                  <path
                                    stroke-linecap="round"
                                    stroke-linejoin="round"
                                    stroke-width="2"
                                    d="M13 10V3L4 14h7v7l9-11h-7z"
                                  />
                                </svg>
                                {{ t('trail_details.status_in_progress') }}
                              </span>
                            </div>

                            <div
                              class="flex items-center gap-4 text-sm text-zinc-600 dark:text-zinc-400 mb-3"
                            >
                              <span class="flex items-center gap-1">
                                <svg
                                  class="w-4 h-4"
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
                                {{ course.duration }}
                              </span>

                              <span class="flex items-center gap-1">
                                <svg
                                  class="w-4 h-4"
                                  fill="none"
                                  stroke="currentColor"
                                  viewBox="0 0 24 24"
                                >
                                  <path
                                    stroke-linecap="round"
                                    stroke-linejoin="round"
                                    stroke-width="2"
                                    d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z"
                                  />
                                </svg>
                                {{ course.lessons_count }} {{ t('trail_details.lessons') }}
                              </span>
                            </div>

                            <div class="h-8">
                              <p
                                v-if="course.isLocked && course.dependencyName"
                                class="text-sm text-amber-600 dark:text-amber-400 flex items-center gap-1"
                              >
                                <svg
                                  class="w-4 h-4 flex-shrink-0"
                                  fill="none"
                                  stroke="currentColor"
                                  viewBox="0 0 24 24"
                                >
                                  <path
                                    stroke-linecap="round"
                                    stroke-linejoin="round"
                                    stroke-width="2"
                                    d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
                                  />
                                </svg>
                                <span class="line-clamp-1"
                                  >{{ t('trail_details.complete_to_unlock', { name: course.dependencyName }) }}</span
                                >
                              </p>
                            </div>
                          </div>

                          <button
                            @click="!course.isLocked && router.push({ name: 'my-course-details', params: { id: course.id } })"
                            :disabled="course.isLocked"
                            class="course-action-button"
                            :class="[
                              course.isLocked
                                ? 'course-button-locked'
                                : course.progress >= 100
                                  ? 'course-button-completed'
                                  : 'course-button-active',
                            ]"
                          >
                            <svg
                              v-if="course.isLocked"
                              class="w-4 h-4"
                              fill="none"
                              stroke="currentColor"
                              viewBox="0 0 24 24"
                            >
                              <path
                                stroke-linecap="round"
                                stroke-linejoin="round"
                                stroke-width="2"
                                d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
                              />
                            </svg>
                            <svg
                              v-else
                              class="w-4 h-4"
                              fill="none"
                              stroke="currentColor"
                              viewBox="0 0 24 24"
                            >
                              <path
                                v-if="course.progress >= 100"
                                stroke-linecap="round"
                                stroke-linejoin="round"
                                stroke-width="2"
                                d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                              />
                              <path
                                v-else
                                stroke-linecap="round"
                                stroke-linejoin="round"
                                stroke-width="2"
                                d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z"
                              />
                              <path
                                v-if="course.progress < 100"
                                stroke-linecap="round"
                                stroke-linejoin="round"
                                stroke-width="2"
                                d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                              />
                            </svg>
                            {{
                              course.isLocked
                                ? t('trail_details.btn_locked')
                                : course.progress >= 100
                                  ? t('trail_details.btn_review')
                                  : course.progress > 0
                                    ? t('trail_details.btn_continue')
                                    : t('trail_details.btn_start')
                            }}
                          </button>
                        </div>
                      </div>

                      <div class="relative">
                        <div class="flex items-center justify-between text-sm mb-1.5">
                          <span class="text-zinc-600 dark:text-zinc-400">{{ t('trail_details.progress') }}</span>
                          <span
                            class="font-semibold"
                            :class="[
                              course.progress >= 100
                                ? 'text-green-600 dark:text-green-400'
                                : 'course-progress-text',
                            ]"
                          >
                            {{ course.progress || 0 }}%
                          </span>
                        </div>
                        <div
                          class="w-full bg-zinc-200 dark:bg-zinc-700 rounded-full h-2.5 overflow-hidden"
                        >
                          <div
                            class="h-full transition-all duration-500 rounded-full"
                            :class="[
                              course.progress >= 100
                                ? 'bg-gradient-to-r from-green-500 to-green-600'
                                : 'course-progress-bar',
                            ]"
                            :style="{ width: `${course.progress || 0}%` }"
                          ></div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </template>

    <div v-else class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
      <AlertBox variant="error" :message="t('trail_details.not_found')" />
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { useTenantColors } from '@/composables/useTenantColors'
import { useTrailStore } from '@/stores/trail.store'
import { useAuthStore } from '@/stores/auth.store'
import { useTrailPermissions } from '@/composables/useTrailPermissions'
import { useUserCoursesStore } from '@/stores/userCourses.store'
import { PageHeader } from '@/components/headers'
import { LoadingSpinner, AlertBox } from '@/components/feedback'
import CourseCover from '@/components/common/CourseCover.vue'
import { useToast } from '@/composables/useToast'
import { useTrailProgress } from '@/composables/useTrailProgress'

const { primaryColor } = useTenantColors()
const { t } = useI18n()

const router = useRouter()
const route = useRoute()
const trailStore = useTrailStore()
const userCoursesStore = useUserCoursesStore()
const toast = useToast()
const authStore = useAuthStore()
const { canManageTrail } = useTrailPermissions({ authStore })

const {
  isLoading,
  trail,
  enrichedCourses,
  overallProgress,
  completedCourses,
  progressSegments,
  loadTrail,
} = useTrailProgress({ trailStore, userCoursesStore, route, toast })

// Editar a trilha: só o dono dela (ou Admin/Developer).
const canEditTrail = computed(() => !!trail.value && canManageTrail(trail.value))

onMounted(() => loadTrail())
</script>

<style scoped>
.add-courses-button {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.75rem 1.5rem;
  background-color: v-bind('primaryColor');
  color: white;
  font-weight: 500;
  border-radius: 0.5rem;
  transition: all 0.2s;
}

.add-courses-button:hover {
  filter: brightness(0.9);
}

.progress-card {
  background-color: white;
  border: 1px solid rgb(228, 228, 231);
  border-radius: 0.5rem;
  box-shadow: 0 1px 2px 0 rgb(0 0 0 / 0.05);
  padding: 1.5rem;
  margin-bottom: 2rem;
}

.dark .progress-card {
  background-color: rgb(39, 39, 42);
  border-color: rgb(63, 63, 70);
}

.overall-progress-text {
  font-size: 2.25rem;
  font-weight: 700;
  color: v-bind('primaryColor');
}

.dark .overall-progress-text {
  color: v-bind('primaryColor');
  filter: brightness(1.2);
}

.overall-progress-bar {
  height: 100%;
  background: linear-gradient(to right, v-bind('primaryColor'), v-bind('primaryColor'));
  filter: brightness(1.1);
  transition: all 0.5s;
}

.info-banner {
  display: flex;
  align-items: start;
  gap: 0.5rem;
  font-size: 0.875rem;
  color: rgb(82, 82, 91);
  margin-bottom: 1.5rem;
}

.dark .info-banner {
  color: rgb(161, 161, 170);
}

.info-icon {
  width: 1.25rem;
  height: 1.25rem;
  color: v-bind('primaryColor');
  flex-shrink: 0;
}

.dark .info-icon {
  color: v-bind('primaryColor');
  filter: brightness(1.2);
}

.course-status-icon {
  position: relative;
  z-index: 10;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 4rem;
  height: 4rem;
  border-radius: 9999px;
  background-color: white;
  border-width: 4px;
  flex-shrink: 0;
  transition: all 0.3s;
}

.dark .course-status-icon {
  background-color: rgb(24, 24, 27);
}

.course-status-in-progress {
  border-color: v-bind('primaryColor');
}

.dark .course-status-in-progress {
  border-color: v-bind('primaryColor');
}

.course-in-progress-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
  border-radius: 9999px;
  background-color: v-bind('primaryColor + "10"');
  color: v-bind('primaryColor');
}

.dark .course-in-progress-icon {
  background-color: v-bind('primaryColor + "20"');
  color: v-bind('primaryColor');
  filter: brightness(1.2);
}

.course-card {
  flex: 1;
  background-color: white;
  border-radius: 0.5rem;
  box-shadow: 0 1px 2px 0 rgb(0 0 0 / 0.05);
  border-width: 1px;
  transition: all 0.3s;
}

.dark .course-card {
  background-color: rgb(39, 39, 42);
}

.course-card-default {
  border-color: rgb(228, 228, 231);
}

.course-card-default:hover {
  border-color: v-bind('primaryColor');
}

.dark .course-card-default {
  border-color: rgb(63, 63, 70);
}

.dark .course-card-default:hover {
  border-color: v-bind('primaryColor');
}

.course-card-in-progress {
  border-color: v-bind('primaryColor');
}

.dark .course-card-in-progress {
  border-color: v-bind('primaryColor');
}

.course-action-button {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.5rem 1rem;
  font-size: 0.875rem;
  font-weight: 500;
  border-radius: 0.5rem;
  flex-shrink: 0;
  transition: all 0.2s;
}

.course-button-locked {
  background-color: rgb(228, 228, 231);
  color: rgb(161, 161, 170);
  cursor: not-allowed;
}

.dark .course-button-locked {
  background-color: rgb(63, 63, 70);
  color: rgb(113, 113, 122);
}

.course-button-completed {
  background-color: rgb(220, 252, 231);
  color: rgb(21, 128, 61);
}

.course-button-completed:hover {
  background-color: rgb(187, 247, 208);
}

.dark .course-button-completed {
  background-color: rgb(20, 83, 45, 0.3);
  color: rgb(134, 239, 172);
}

.dark .course-button-completed:hover {
  background-color: rgb(20, 83, 45, 0.5);
}

.course-button-active {
  background-color: v-bind('primaryColor');
  color: white;
}

.course-button-active:hover {
  filter: brightness(0.9);
}

.course-progress-text {
  color: v-bind('primaryColor');
}

.dark .course-progress-text {
  color: v-bind('primaryColor');
  filter: brightness(1.2);
}

.course-progress-bar {
  background: linear-gradient(to right, v-bind('primaryColor'), v-bind('primaryColor'));
  filter: brightness(1.1);
}

.segment-in-progress {
  background: linear-gradient(to bottom, v-bind('primaryColor'), v-bind('primaryColor'));
  filter: brightness(1.1);
}
</style>
