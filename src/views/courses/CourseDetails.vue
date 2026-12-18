<template>
  <div class="min-h-screen">
    <LoadingSpinner v-if="isLoading" class="py-20" />

    <AlertBox v-else-if="hasError" variant="error" :message="hasError" class="m-8" />

    <template v-else-if="course">
      <div class="relative">
        <div
          class="relative left-1/2 right-1/2 -ml-[50vw] -mr-[50vw] w-screen bg-zinc-700 dark:bg-zinc-800 border-b border-zinc-600 dark:border-zinc-800"
        >
          <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3">
            <nav class="flex items-center gap-2 text-sm" aria-label="Breadcrumb">
              <router-link
                to="/"
                class="flex items-center gap-1.5 text-zinc-300 dark:text-zinc-400 hover:text-white dark:hover:text-zinc-100 transition-colors group"
              >
                <svg class="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                  <path
                    d="M10.707 2.293a1 1 0 00-1.414 0l-7 7a1 1 0 001.414 1.414L4 10.414V17a1 1 0 001 1h2a1 1 0 001-1v-2a1 1 0 011-1h2a1 1 0 011 1v2a1 1 0 001 1h2a1 1 0 001-1v-6.586l.293.293a1 1 0 001.414-1.414l-7-7z"
                  />
                </svg>
                <span class="group-hover:underline">{{ t('course_details.breadcrumb_home') }}</span>
              </router-link>

              <svg
                class="w-4 h-4 text-zinc-500 dark:text-zinc-600"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="2"
                  d="M9 5l7 7-7 7"
                />
              </svg>

              <router-link
                to="/courses"
                class="text-zinc-300 dark:text-zinc-400 hover:text-white dark:hover:text-zinc-100 transition-colors hover:underline"
              >
                {{ t('course_details.breadcrumb_courses') }}
              </router-link>

              <svg
                class="w-4 h-4 text-zinc-500 dark:text-zinc-600"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="2"
                  d="M9 5l7 7-7 7"
                />
              </svg>

              <span class="text-white dark:text-zinc-100 font-medium">{{ course.name }}</span>
            </nav>
          </div>
        </div>

        <div
          class="hero-banner relative left-1/2 right-1/2 -ml-[50vw] -mr-[50vw] w-screen text-white py-12"
        >
          <div class="noise-overlay"></div>
          <HeroDecoration />
          <div
            class="absolute inset-0 bg-gradient-to-t from-black/15 via-transparent to-black/10 dark:from-black/25 dark:to-black/15 pointer-events-none"
          ></div>

          <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
            <div class="grid grid-cols-1 lg:grid-cols-3 gap-8">
              <div class="lg:col-span-2">
                <div v-if="course.training" class="mb-4">
                  <span
                    class="inline-flex items-center px-3 py-1.5 rounded-lg text-sm font-medium bg-white/20 backdrop-blur-sm text-white border border-white/30"
                  >
                    <svg class="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path
                        stroke-linecap="round"
                        stroke-linejoin="round"
                        stroke-width="2"
                        d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"
                      />
                    </svg>
                    {{ course.training.name }}
                  </span>
                </div>

                <h1 class="text-3xl md:text-4xl font-bold mb-4 drop-shadow-lg">
                  {{ course.name }}
                </h1>

                <p
                  v-if="course.description"
                  class="text-base text-zinc-100 dark:text-zinc-200 mb-6 drop-shadow"
                >
                  {{ course.description }}
                </p>

                <div class="flex w-[60%] flex-wrap gap-4 text-sm text-zinc-100 drop-shadow">
                  <div class="flex items-center gap-2">
                    <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path
                        stroke-linecap="round"
                        stroke-linejoin="round"
                        stroke-width="2"
                        d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"
                      />
                    </svg>
                    <span v-if="nodesCount === 0">{{ t('course_details.no_modules') }}</span>
                    <span v-else-if="nodesCount === 1">{{ t('course_details.one_module') }}</span>
                    <span v-else>{{ t('course_details.n_modules', { n: nodesCount }) }}</span>
                  </div>

                  <div class="flex items-center gap-2">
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
                    <span v-if="lessonsCount === 0">{{ t('course_details.no_lessons') }}</span>
                    <span v-else-if="lessonsCount === 1">{{ t('course_details.one_lesson') }}</span>
                    <span v-else>{{ t('course_details.n_lessons', { n: lessonsCount }) }}</span>
                  </div>

                  <div v-if="course.training?.entity" class="flex items-center gap-2">
                    <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path
                        stroke-linecap="round"
                        stroke-linejoin="round"
                        stroke-width="2"
                        d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"
                      />
                    </svg>
                    <span>{{ course.training.entity.name }}</span>
                  </div>

                  <div class="flex items-center gap-2">
                    <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path
                        stroke-linecap="round"
                        stroke-linejoin="round"
                        stroke-width="2"
                        d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                      />
                    </svg>
                    <span>{{ t('course_details.lifetime_access') }}</span>
                  </div>

                  <div class="flex items-center gap-2">
                    <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path
                        stroke-linecap="round"
                        stroke-linejoin="round"
                        stroke-width="2"
                        d="M12 18h.01M8 21h8a2 2 0 002-2V5a2 2 0 00-2-2H8a2 2 0 00-2 2v14a2 2 0 002 2z"
                      />
                    </svg>
                    <span>{{ t('course_details.any_device') }}</span>
                  </div>

                  <div class="flex items-center gap-2">
                    <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path
                        stroke-linecap="round"
                        stroke-linejoin="round"
                        stroke-width="2"
                        d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
                      />
                    </svg>
                    <span>{{ t('course_details.certificate') }}</span>
                  </div>
                </div>
              </div>

              <div class="lg:col-span-1">
                <div
                  class="bg-white dark:bg-zinc-800 rounded-lg shadow-xl p-6 border border-zinc-200 dark:border-zinc-600"
                >
                  <!-- capa em destaque no topo do cartão (some quando o curso não tem) -->
                  <div
                    v-if="course.thumbnail_path"
                    class="relative -mx-6 -mt-6 mb-6 aspect-video overflow-hidden rounded-t-lg bg-zinc-200 dark:bg-zinc-700"
                    data-testid="course-details-cover"
                  >
                    <CourseCover :course="course" />
                  </div>
                  <div class="text-center mb-6">
                    <div v-if="course.price && course.price > 0" class="mb-2">
                      <div class="text-3xl font-bold text-zinc-900 dark:text-white">
                        R$ {{ formatPrice(course.price) }}
                      </div>
                      <div class="text-sm text-zinc-500 dark:text-zinc-400 mt-1">
                        {{ t('course_details.one_time_payment') }}
                      </div>
                    </div>
                    <div v-else>
                      <div
                        class="inline-flex items-center px-4 py-2 rounded-lg text-base font-bold bg-green-500 text-white"
                      >
                        {{ t('course_details.free_course') }}
                      </div>
                    </div>
                  </div>

                  <button
                    v-if="isCourseOwned"
                    @click="router.push({ name: 'my-course-details', params: { id: course.id } })"
                    class="w-full px-6 py-3 bg-green-600 hover:bg-green-700 text-white font-medium rounded-lg transition-colors shadow-sm mb-3"
                  >
                    <svg
                      class="w-5 h-5 inline-block mr-2"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        stroke-linecap="round"
                        stroke-linejoin="round"
                        stroke-width="2"
                        d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
                      />
                    </svg>
                    {{ t('course_details.already_owned') }}
                  </button>

                  <button
                    v-else-if="course.price && course.price > 0"
                    @click="addToCart"
                    class="w-full px-6 py-3 bg-zinc-700 hover:bg-zinc-800 dark:bg-zinc-600 dark:hover:bg-zinc-500 text-white font-medium rounded-lg transition-colors shadow-sm mb-3"
                  >
                    <svg
                      class="w-5 h-5 inline-block mr-2"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        stroke-linecap="round"
                        stroke-linejoin="round"
                        stroke-width="2"
                        d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z"
                      />
                    </svg>
                    {{ t('course_details.add_to_cart') }}
                  </button>

                  <button
                    v-else
                    @click="goToEnroll"
                    class="w-full px-6 py-3 bg-green-600 hover:bg-green-700 text-white font-medium rounded-lg transition-colors shadow-sm mb-3"
                  >
                    <svg
                      class="w-5 h-5 inline-block mr-2"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        stroke-linecap="round"
                        stroke-linejoin="round"
                        stroke-width="2"
                        d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
                      />
                    </svg>
                    {{ t('course_details.enroll_free') }}
                  </button>

                  <div class="text-xs text-zinc-500 dark:text-zinc-400 text-center">
                    <svg
                      class="w-4 h-4 inline-block mr-1"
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
                    {{ t('course_details.lifetime_access') }}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div class="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div class="lg:col-span-2">
            <div
              class="bg-white dark:bg-zinc-700 rounded-lg shadow-md dark:shadow-xl dark:shadow-black/25 p-6 mb-8 border border-zinc-200 dark:border-zinc-600"
            >
              <h2
                class="text-xl font-bold text-zinc-900 dark:text-white mb-6 flex items-center gap-3"
              >
                <svg
                  class="w-6 h-6 text-zinc-700 dark:text-zinc-300"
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
                {{ t('course_details.section_content') }}
              </h2>

              <LoadingSpinner v-if="loadingNodes" />

              <AlertBox v-else-if="nodesError" variant="error" :message="nodesError" />

              <div v-else-if="nodes.length > 0" class="space-y-4">
                <NodeAccordion
                  v-for="(node, index) in nodes"
                  :key="node.id"
                  :node="node"
                  :index="index"
                  readonly
                />
              </div>

              <EmptyState
                v-else
                :title="t('course_details.empty_modules_title')"
                :description="t('course_details.empty_modules_description')"
              />
            </div>
          </div>

          <div class="lg:col-span-1 space-y-6">
            <div
              v-if="instructor"
              data-testid="course-instructor"
              class="bg-white dark:bg-zinc-700 rounded-lg shadow-md dark:shadow-xl dark:shadow-black/25 p-6 border border-zinc-200 dark:border-zinc-600"
            >
              <h3 class="text-base font-bold text-zinc-900 dark:text-white mb-4">
                {{ t('course_details.instructor') }}
              </h3>
              <AuthorFollowRow
                :name="instructor.name"
                :to="{ name: 'person-profile', params: { id: instructor.id } }"
                :photo="instructor.photo"
                :subtitle="t('course_details.instructor_role')"
                :can-follow="showFollow"
                :following="isFollowing"
                :loading="isInstructorPending"
                :locked="isInstructorLocked"
                @toggle="toggleInstructorFollow"
              />
              <p
                v-if="followActionError"
                data-testid="instructor-follow-error"
                class="mt-3 text-xs text-red-600 dark:text-red-400"
              >
                {{ followActionError }}
              </p>
            </div>

            <div
              v-if="course.training?.entity"
              class="bg-white dark:bg-zinc-700 rounded-lg shadow-md dark:shadow-xl dark:shadow-black/25 p-6 border border-zinc-200 dark:border-zinc-600"
            >
              <h3 class="text-base font-bold text-zinc-900 dark:text-white mb-4">{{ t('course_details.entity') }}</h3>

              <div class="flex items-center gap-4">
                <img
                  v-if="course.training.entity.logo"
                  :src="course.training.entity.logo"
                  :alt="course.training.entity.name"
                  class="w-16 h-16 object-contain rounded-lg bg-zinc-100 dark:bg-zinc-600 p-2"
                  @error="$event.target.style.display = 'none'"
                />
                <div
                  v-else
                  class="w-16 h-16 bg-zinc-600 rounded-lg flex items-center justify-center text-white font-bold text-xl"
                >
                  {{ getInitials(course.training.entity.name) }}
                </div>
                <div>
                  <div class="font-semibold text-zinc-900 dark:text-white">
                    {{ course.training.entity.name }}
                  </div>
                  <div class="text-sm text-zinc-500 dark:text-zinc-400">{{ t('course_details.educational_institution') }}</div>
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
import HeroDecoration from '@/components/headers/HeroDecoration.vue'
import { ref, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { useCourseStore } from '@/stores/course.store'
import { useCartStore } from '@/stores/cart.store'
import { useUserCoursesStore } from '@/stores/userCourses.store'
import { useTenantColors } from '@/composables/useTenantColors'
import { useToast } from '@/composables/useToast'
import { useAuthStore } from '@/stores/auth.store'
import { useFollowing } from '@/composables/useFollowing'
import { useCourseInstructor } from '@/composables/useCourseInstructor'
import { useEnrolledCourseIds } from '@/composables/useEnrolledCourseIds'
import userCourseService from '@/services/userCourse.service'
import { useCourseStructure } from '@/composables/useCourseStructure'
import { getInitials, formatPrice } from '@/lib/utils'
import { LoadingSpinner, AlertBox, EmptyState } from '@/components/feedback'
import { NodeAccordion, AuthorFollowRow } from '@/components/common'
import CourseCover from '@/components/common/CourseCover.vue'

const { t } = useI18n()
const { primaryColor } = useTenantColors()
const toast = useToast()

const route = useRoute()
const router = useRouter()
const courseStore = useCourseStore()
const cartStore = useCartStore()
const userCoursesStore = useUserCoursesStore()
const authStore = useAuthStore()

const course = ref(null)
const { nodes, loadingNodes, nodesError, loadNodes } = useCourseStructure()

const isLoading = computed(() => courseStore.isLoading)
const hasError = computed(() => courseStore.hasError)

// The server list is the truth; the local store only covers enrollments made
// in this browser that the list has not picked up yet.
const { isEnrolled, ensureLoaded: loadEnrolled } = useEnrolledCourseIds({ authStore, userCourseService })

const isCourseOwned = computed(() => {
  if (!course.value) return false
  return isEnrolled(course.value.id) || userCoursesStore.isCourseEnrolled(course.value.id)
})

const nodesCount = computed(() => nodes.value.length)
const lessonsCount = computed(() => {
  return nodes.value.reduce((total, node) => {
    return total + (node.lessons?.length || 0)
  }, 0)
})

const loadCourse = async () => {
  try {
    const response = await courseStore.fetchCourse(route.params.id)
    course.value = response.data || response
  } catch {
    // courseStore.hasError handles the error state
  }
}

const addToCart = () => {
  cartStore.addItem(course.value)
  toast.success(`${course.value.name} foi adicionado ao carrinho!`)
}

// Free courses are enrolled on their own screen (summary + confirm). Visitors are sent to
// login by the router guard and come back to that screen.
const goToEnroll = () => router.push({ name: 'course-enroll', params: { id: course.value.id } })

const following = useFollowing({ authStore, t })
const {
  instructor,
  showFollow,
  isFollowing,
  isPending: isInstructorPending,
  isLocked: isInstructorLocked,
  load: loadInstructorFollow,
  toggle: toggleInstructorFollow,
} = useCourseInstructor({ course, authStore, following, route, router })
const followActionError = following.actionError

onMounted(async () => {
  loadEnrolled()
  await loadCourse()
  loadInstructorFollow()
  await loadNodes(route.params.id)
})
</script>

<style scoped>
/* Mesmo tratamento do hero do PageHeader (catálogo e demais telas): cor do tenant, grão suave
   e degradê escuro nas pontas — sem hachura. */
.hero-banner {
  position: relative;
  background-color: v-bind('primaryColor');
}

.noise-overlay {
  position: absolute;
  inset: 0;
  background-image: url("data:image/svg+xml,%3Csvg width='100' height='100' xmlns='http://www.w3.org/2000/svg'%3E%3Cdefs%3E%3Cpattern id='grain' x='0' y='0' width='100' height='100' patternUnits='userSpaceOnUse'%3E%3Ccircle cx='25' cy='25' r='1.5' fill='rgba(255,255,255,0.04)'/%3E%3Ccircle cx='75' cy='25' r='1' fill='rgba(0,0,0,0.03)'/%3E%3Ccircle cx='50' cy='50' r='1.2' fill='rgba(255,255,255,0.03)'/%3E%3Ccircle cx='25' cy='75' r='1' fill='rgba(0,0,0,0.02)'/%3E%3Ccircle cx='75' cy='75' r='1.5' fill='rgba(255,255,255,0.04)'/%3E%3C/pattern%3E%3C/defs%3E%3Crect width='100' height='100' fill='url(%23grain)'/%3E%3C/svg%3E");
  opacity: 1;
  pointer-events: none;
}

.dark .noise-overlay {
  opacity: 0.7;
}
</style>
