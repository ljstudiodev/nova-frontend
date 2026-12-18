<template>
  <div class="w-full space-y-6" :class="{ 'mt-6': authStore.isAuthenticated }">
    <template v-if="authStore.isAuthenticated">
      <Carousel
        class="hidden lg:block"
        :slides="slides"
        height="460px"
        :autoplay="true"
        :interval="6000"
        @slide-action="openSlide"
      />

      <UserWelcome />

      <LastLesson
        v-if="loadingLastLesson || hasLastLesson"
        :course-name="lastLesson.courseName"
        :current-lesson="lastLesson.currentLesson"
        :lesson-name="lastLesson.lessonName"
        :progress="lastLesson.progress"
        :completed-lessons="lastLesson.completedLessons"
        :total-lessons="lastLesson.totalLessons"
        :progress-time="lastLesson.progressTime"
        :course-id="lastLesson.courseId"
        :lesson-id="lastLesson.lessonId"
        :entity-logo="lastLesson.entityLogo"
        :entity-id="lastLesson.entityId"
        :entity-color="lastLesson.entityColor"
        :thumbnail-path="lastLesson.thumbnail_path"
        :is-loading="loadingLastLesson"
        @continue="handleContinueLesson"
      />

      <template v-if="isTrainer">
        <TrainerMetrics :metrics="trainerMetrics" :is-loading="loadingTrainerMetrics" />

        <TrainerCourses
          :courses="myCourses"
          :is-loading="loadingTrainerCourses"
          @course-click="handleTrainerCourseClick"
        />

        <TrainerResources class="pb-2" />
      </template>

      <template v-else>
        <CurrentCourses
          data-tour="current-courses"
          :courses="currentCourses"
          :is-loading="loadingCourses"
          @course-click="handleCourseClick"
        />

        <RelatedTrainings
          data-tour="related-courses"
          :courses="suggestedCourses"
          :is-loading="loadingSuggested"
          @course-click="handleSuggestedCourseClick"
        />
      </template>
    </template>

    <template v-else>
      <!-- Explicit mt-* per section instead of a blanket space-y: the <hr>
           between TechnologiesCarousel and CoursesShowcase is a real sibling,
           so it necessarily splits that one visual gap into two margins
           (Tech→hr, hr→Courses) instead of one — a single space-y value
           can't give that pair the same *total* gap as every other pair
           without also matching each half against the other, plain,
           one-margin gaps. So every plain gap is sized double the hr's own
           half-gap (mt-24/32 vs mt-12/16) — halves either side of the <hr>
           sum to the same visual distance as everywhere else. -->
      <div>
        <HeroSection />
        <TechnologiesCarousel class="mt-24 md:mt-32" />
        <hr
          class="relative left-1/2 right-1/2 -ml-[50vw] -mr-[50vw] w-screen mt-12 md:mt-16 border-zinc-200 dark:border-zinc-700"
        />
        <CoursesShowcase class="mt-12 md:mt-16" />
        <SubscriptionBanner class="mt-24 md:mt-32" />
        <TestimonialsSection class="mt-24 md:mt-32" />
      </div>
    </template>

    <TourOverlay
      v-if="currentTourStep"
      :step="currentTourStep"
      :index="tourIndex"
      :total="tourTotal"
      :is-first="tourIsFirst"
      :is-last="tourIsLast"
      @next="nextTourStep"
      @prev="prevTourStep"
      @skip="finishTour"
    />
  </div>
</template>

<script setup>
import { computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { useAuthStore } from '@/stores/auth.store'
import { useHomeData } from '@/composables/useHomeData'
import { useTrainerHome } from '@/composables/useTrainerHome'
import { useHomeCarousel } from '@/composables/useHomeCarousel'
import { useTour } from '@/composables/useTour'
import {
  UserWelcome,
  RelatedTrainings,
  CurrentCourses,
  LastLesson,
  HeroSection,
  TechnologiesCarousel,
  CoursesShowcase,
  SubscriptionBanner,
  TestimonialsSection,
  TrainerCourses,
  TrainerMetrics,
  TrainerResources,
} from '@/components/widgets'
import { Carousel, TourOverlay } from '@/components/common'

const router = useRouter()
const route = useRoute()
const authStore = useAuthStore()
const { t } = useI18n()

const {
  loadingLastLesson,
  loadingCourses,
  loadingSuggested,
  hasLastLesson,
  lastLesson,
  currentCourses,
  suggestedCourses,
  loadHomeData,
} = useHomeData({ authStore })

const isTrainer = computed(() => authStore.hasRole('trainer'))

const {
  loadingCourses: loadingTrainerCourses,
  loadingMetrics: loadingTrainerMetrics,
  myCourses,
  metrics: trainerMetrics,
  loadTrainerHome,
} = useTrainerHome({ authStore })

const { slides, openSlide } = useHomeCarousel({ authStore, router, t })

const {
  current: currentTourStep,
  index: tourIndex,
  total: tourTotal,
  isFirst: tourIsFirst,
  isLast: tourIsLast,
  start: startTour,
  startIfPending: startTourIfPending,
  next: nextTourStep,
  prev: prevTourStep,
  finish: finishTour,
} = useTour({ authStore })

onMounted(() => {
  loadHomeData()
  if (isTrainer.value) loadTrainerHome()
  if (!authStore.isAuthenticated) return
  // "/?tour=1" abre o tutorial de novo; senão ele só aparece uma vez, após as preferências.
  if (route.query.tour) startTour()
  else startTourIfPending()
})

// ---------------------------------------------------------------------------
// Event handlers
// ---------------------------------------------------------------------------

const handleContinueLesson = (data) => {
  if (data.courseId && data.lessonId) {
    router.push({
      name: 'lesson-details',
      params: { courseId: data.courseId, lessonId: data.lessonId },
    })
  }
}

const handleCourseClick = (course) => {
  router.push({ name: 'my-course-details', params: { id: course.id } })
}

const handleTrainerCourseClick = (course) => {
  router.push({ name: 'course-edit', params: { id: course.id } })
}

const handleSuggestedCourseClick = (course) => {
  router.push({ name: 'course-details', params: { id: course.id } })
}
</script>
