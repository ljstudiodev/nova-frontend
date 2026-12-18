<template>
  <div class="min-h-screen">
    <PageHeader
      :title="t('course_enroll.page_title')"
      :subtitle="t('course_enroll.page_subtitle')"
      :show-breadcrumbs="true"
      :show-button="false"
    />

    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <LoadingSpinner v-if="isLoading" />

      <div v-else-if="loadFailed" class="text-center py-16">
        <div class="bg-white dark:bg-zinc-700 rounded-lg shadow-md dark:shadow-xl dark:shadow-black/25 p-12 border border-zinc-200 dark:border-zinc-600">
          <p class="text-zinc-700 dark:text-zinc-200 mb-6">{{ t('course_enroll.load_error') }}</p>
          <div class="flex flex-col sm:flex-row items-center justify-center gap-3">
            <button
              type="button"
              class="px-6 py-3 bg-zinc-700 hover:bg-zinc-800 dark:bg-zinc-600 dark:hover:bg-zinc-500 text-white font-medium rounded-lg transition-colors"
              @click="load"
            >
              {{ t('course_enroll.retry') }}
            </button>
            <router-link
              to="/courses"
              class="px-6 py-3 bg-zinc-200 hover:bg-zinc-300 dark:bg-zinc-600 dark:hover:bg-zinc-500 text-zinc-900 dark:text-white font-medium rounded-lg transition-colors"
            >
              {{ t('course_enroll.explore_courses') }}
            </router-link>
          </div>
        </div>
      </div>

      <div v-else-if="canEnroll" class="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <!-- Left: what is being enrolled, who, and what comes with it -->
        <div class="lg:col-span-2 space-y-6">
          <section
            class="bg-white dark:bg-zinc-700 rounded-lg shadow-md dark:shadow-xl dark:shadow-black/25 p-6 border border-zinc-200 dark:border-zinc-600"
          >
            <div class="flex items-center justify-between mb-6">
              <h2 class="text-xl font-bold text-zinc-900 dark:text-white">{{ t('course_enroll.course_section') }}</h2>
              <span class="text-sm text-zinc-500 dark:text-zinc-400">{{ t('course_enroll.summary_items') }}</span>
            </div>

            <div class="flex gap-4 p-4 bg-white dark:bg-zinc-700 rounded-lg border border-zinc-200 dark:border-zinc-600">
              <div
                class="relative w-28 aspect-video rounded-lg flex-shrink-0 flex items-center justify-center overflow-hidden bg-zinc-100 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-600"
              >
                <!-- a capa do curso ocupa o lugar do logo; sem capa, o logo de antes -->
                <CourseCover :course="course">
                  <BlobImg
                    v-if="entity?.logo && !logoFailed"
                    :stored="entity.logo"
                    :origin-id="entity.id"
                    origin="entities"
                    input-alias="logo"
                    :alt="entity.name"
                    class="w-full h-full object-contain p-2"
                    @error="logoFailed = true"
                  />
                  <span v-else class="text-xl font-bold text-zinc-500 dark:text-zinc-300">
                    {{ getInitials(entity?.name || course.name) }}
                  </span>
                </CourseCover>
              </div>

              <div class="flex-1 min-w-0">
                <p
                  v-if="course.training?.name"
                  class="text-xs font-medium uppercase tracking-wide text-zinc-500 dark:text-zinc-400 mb-1"
                >
                  {{ course.training.name }}
                </p>

                <h3 class="font-semibold text-zinc-900 dark:text-white mb-1">{{ course.name }}</h3>

                <p v-if="course.description" class="text-sm text-zinc-600 dark:text-zinc-400 mb-3">
                  {{ truncate(course.description) }}
                </p>

                <div class="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-zinc-500 dark:text-zinc-400">
                  <span v-if="entity?.name" class="inline-flex items-center gap-1.5">
                    <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                      <path
                        stroke-linecap="round"
                        stroke-linejoin="round"
                        stroke-width="2"
                        d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"
                      />
                    </svg>
                    {{ entity.name }}
                  </span>
                  <span v-if="modulesCount > 0" class="inline-flex items-center gap-1.5" data-testid="modules-count">
                    <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                      <path
                        stroke-linecap="round"
                        stroke-linejoin="round"
                        stroke-width="2"
                        d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"
                      />
                    </svg>
                    {{ t('course_enroll.n_modules', { count: modulesCount }, modulesCount) }}
                  </span>
                  <span v-if="modulesCount > 0" class="inline-flex items-center gap-1.5" data-testid="lessons-count">
                    <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                      <path
                        stroke-linecap="round"
                        stroke-linejoin="round"
                        stroke-width="2"
                        d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664zM21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                      />
                    </svg>
                    <template v-if="lessonsCount === 0">{{ t('course_details.no_lessons') }}</template>
                    <template v-else-if="lessonsCount === 1">{{ t('course_details.one_lesson') }}</template>
                    <template v-else>{{ t('course_details.n_lessons', { n: lessonsCount }) }}</template>
                  </span>
                </div>
              </div>

              <div class="flex flex-col items-end justify-between">
                <span
                  class="inline-flex items-center px-3 py-1 rounded-full bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 text-sm font-semibold"
                >
                  {{ t('course_enroll.free') }}
                </span>
                <span class="font-bold text-lg text-zinc-900 dark:text-white">R$ {{ formatPrice(0) }}</span>
              </div>
            </div>
          </section>

          <section
            v-if="instructor"
            data-testid="course-instructor"
            class="bg-white dark:bg-zinc-700 rounded-lg shadow-md dark:shadow-xl dark:shadow-black/25 p-6 border border-zinc-200 dark:border-zinc-600"
          >
            <h2 class="text-xl font-bold text-zinc-900 dark:text-white mb-6">{{ t('course_enroll.instructor_title') }}</h2>

            <AuthorFollowRow
              :name="instructor.name"
              :photo="instructor.photo"
              :subtitle="t('course_details.instructor_role')"
              :can-follow="false"
            />
          </section>

          <section
            class="bg-white dark:bg-zinc-700 rounded-lg shadow-md dark:shadow-xl dark:shadow-black/25 p-6 border border-zinc-200 dark:border-zinc-600"
          >
            <h2 class="text-xl font-bold text-zinc-900 dark:text-white mb-6">{{ t('course_enroll.includes_title') }}</h2>

            <ul class="space-y-3">
              <li
                v-for="key in includedKeys"
                :key="key"
                class="flex items-start gap-3 text-zinc-700 dark:text-zinc-300"
              >
                <svg class="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7" />
                </svg>
                <span>{{ t(`course_enroll.${key}`) }}</span>
              </li>
            </ul>
          </section>
        </div>

        <!-- Right: summary, terms and the button that finishes the transaction -->
        <div class="lg:col-span-1">
          <div
            class="bg-white dark:bg-zinc-700 rounded-lg shadow-md dark:shadow-xl dark:shadow-black/25 p-6 border border-zinc-200 dark:border-zinc-600 sticky top-24"
          >
            <h2 class="text-xl font-bold text-zinc-900 dark:text-white mb-6">{{ t('course_enroll.summary_title') }}</h2>

            <div class="space-y-3 mb-6">
              <div class="flex items-start justify-between gap-4 text-zinc-600 dark:text-zinc-400">
                <span class="min-w-0 truncate">{{ course.name }}</span>
                <span class="flex-shrink-0">R$ {{ formatPrice(0) }}</span>
              </div>

              <div class="flex items-center justify-between text-zinc-600 dark:text-zinc-400">
                <span>{{ t('cart.subtotal') }}</span>
                <span>R$ {{ formatPrice(0) }}</span>
              </div>

              <div class="flex items-center justify-between text-zinc-600 dark:text-zinc-400">
                <span>{{ t('cart.discounts') }}</span>
                <span>R$ {{ formatPrice(0) }}</span>
              </div>

              <div class="border-t border-zinc-200 dark:border-zinc-600 pt-3">
                <div class="flex items-center justify-between">
                  <span class="text-lg font-bold text-zinc-900 dark:text-white">{{ t('cart.total') }}</span>
                  <span class="text-2xl font-bold text-zinc-900 dark:text-white">R$ {{ formatPrice(0) }}</span>
                </div>
              </div>
            </div>

            <label class="flex items-start gap-3 mb-4">
              <input
                v-model="acceptedTerms"
                type="checkbox"
                data-testid="accept-terms"
                class="mt-1 w-4 h-4 text-red-600 border-zinc-300 rounded focus:ring-red-500"
              />
              <span class="text-sm text-zinc-600 dark:text-zinc-400">
                {{ t('course_enroll.terms_prefix') }}
                <RouterLink
                  :to="{ name: 'terms' }"
                  target="_blank"
                  rel="noopener"
                  class="text-red-600 hover:text-red-700 font-medium"
                >
                  {{ t('course_enroll.terms_link') }}
                </RouterLink>
                {{ t('course_enroll.terms_suffix') }}
              </span>
            </label>

            <AlertBox
              v-if="errorMessage"
              variant="error"
              :title="t('course_enroll.error_title')"
              :message="errorMessage"
              class="mb-4"
            />

            <button
              type="button"
              data-testid="confirm-enrollment"
              :disabled="isEnrolling || !canConfirm"
              class="block w-full px-6 py-3 bg-red-600 hover:bg-red-700 text-white text-center font-medium rounded-lg transition-colors mb-3 disabled:opacity-60 disabled:cursor-not-allowed"
              @click="enroll"
            >
              {{ isEnrolling ? t('course_enroll.confirming') : t('course_enroll.confirm') }}
            </button>

            <router-link
              :to="{ name: 'course-details', params: { id: course.id } }"
              class="block w-full px-6 py-3 bg-zinc-200 hover:bg-zinc-300 dark:bg-zinc-600 dark:hover:bg-zinc-500 text-zinc-900 dark:text-white text-center font-medium rounded-lg transition-colors"
            >
              {{ t('course_enroll.back_to_course') }}
            </router-link>

            <div class="mt-6 space-y-3 pt-6 border-t border-zinc-200 dark:border-zinc-600">
              <div class="flex items-center gap-2 text-sm text-zinc-600 dark:text-zinc-400">
                <svg class="w-5 h-5 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    stroke-width="2"
                    d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"
                  />
                </svg>
                <span>{{ t('course_enroll.trust_account') }}</span>
              </div>

              <div class="flex items-center gap-2 text-sm text-zinc-600 dark:text-zinc-400">
                <svg class="w-5 h-5 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    stroke-width="2"
                    d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
                  />
                </svg>
                <span>{{ t('course_enroll.trust_access') }}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { useCourseStore } from '@/stores/course.store'
import CourseCover from '@/components/common/CourseCover.vue'
import { useUserCoursesStore } from '@/stores/userCourses.store'
import { useAuthStore } from '@/stores/auth.store'
import { useToast } from '@/composables/useToast'
import { useCourseEnrollment } from '@/composables/useCourseEnrollment'
import { useCourseEnrollScreen } from '@/composables/useCourseEnrollScreen'
import { useCourseStructure } from '@/composables/useCourseStructure'
import { useEnrolledCourseIds } from '@/composables/useEnrolledCourseIds'
import userCourseService from '@/services/userCourse.service'
import { getInitials, formatPrice } from '@/lib/utils'
import { PageHeader } from '@/components/headers'
import { LoadingSpinner, AlertBox } from '@/components/feedback'
import BlobImg from '@/components/common/BlobImg.vue'
import { AuthorFollowRow } from '@/components/common'

const { t } = useI18n()
const route = useRoute()
const router = useRouter()
const toast = useToast()
const courseStore = useCourseStore()
const userCoursesStore = useUserCoursesStore()
const authStore = useAuthStore()

const { isEnrolled: isEnrolledOnServer, ensureLoaded } = useEnrolledCourseIds({ authStore, userCourseService })

// The server list is the truth; the local store only covers enrollments made in this browser.
const isEnrolled = (courseId) => isEnrolledOnServer(courseId) || userCoursesStore.isCourseEnrolled(courseId)

const { nodes, loadNodes } = useCourseStructure()

const { course, isLoading, loadFailed, acceptedTerms, canEnroll, canConfirm, instructor, modulesCount, lessonsCount, load } =
  useCourseEnrollScreen({
    courseId: () => route.params.id,
    courseStore,
    isEnrolled,
    loadEnrolled: ensureLoaded,
    router,
    nodes,
    loadNodes,
  })

const { enroll, isEnrolling, errorMessage } = useCourseEnrollment({
  course,
  router,
  authStore,
  userCoursesStore,
  userCourseService,
  toast,
})

const entity = computed(() => course.value?.training?.entity ?? null)
const logoFailed = ref(false)

const includedKeys = ['includes_access', 'includes_progress', 'includes_free']

const MAX_DESCRIPTION = 240
const truncate = (text) => (text.length > MAX_DESCRIPTION ? `${text.slice(0, MAX_DESCRIPTION).trimEnd()}…` : text)

onMounted(load)
</script>
