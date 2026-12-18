<template>
  <CourseCollection
    :title="t('courses_collection.popular.title')"
    :subtitle="t('courses_collection.popular.subtitle')"
    :courses="courses"
    :loading="loading"
    :error="error"
    :empty-title="t('courses_collection.popular.empty_title')"
    :empty-description="t('courses_collection.popular.empty_description')"
    :pagination="pagination"
    :is-enrolled="isEnrolled"
    @view-details="goToCourse"
    @add-to-cart="addToCart"
    @page-change="changePage"
  >
    <template v-if="authStore.isAuthenticated" #filters>
      <div class="inline-flex rounded-lg border border-zinc-200 bg-white p-1 dark:border-zinc-600 dark:bg-zinc-750">
        <button
          v-for="range in POPULAR_RANGES"
          :key="range"
          type="button"
          class="rounded-md px-4 py-1.5 text-sm font-medium transition-colors"
          :class="
            range === timeRange
              ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900'
              : 'text-zinc-600 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-700'
          "
          :data-testid="`range-${range}`"
          @click="setTimeRange(range)"
        >
          {{ t(`courses_collection.popular.range_${range}`) }}
        </button>
      </div>
    </template>
  </CourseCollection>
</template>

<script setup>
import { onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { useAuthStore } from '@/stores/auth.store'
import { useCartStore } from '@/stores/cart.store'
import { useWishlistStore } from '@/stores/wishlist.store'
import courseService from '@/services/course.service'
import dashboardService from '@/services/dashboard.service'
import userCourseService from '@/services/userCourse.service'
import { useToast } from '@/composables/useToast'
import { useCourseCollection, POPULAR_RANGES } from '@/composables/useCourseCollection'
import { CourseCollection } from '@/components/widgets'

const { t } = useI18n()
const authStore = useAuthStore()

const {
  courses,
  loading,
  error,
  pagination,
  timeRange,
  isEnrolled,
  goToCourse,
  addToCart,
  changePage,
  setTimeRange,
  init,
} = useCourseCollection({
  kind: 'popular',
  courseService,
  dashboardService,
  userCourseService,
  authStore,
  cartStore: useCartStore(),
  wishlistStore: useWishlistStore(),
  toast: useToast(),
  router: useRouter(),
  t,
})

onMounted(init)
</script>
