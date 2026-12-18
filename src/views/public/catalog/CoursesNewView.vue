<template>
  <CourseCollection
    :title="t('courses_collection.new.title')"
    :subtitle="t('courses_collection.new.subtitle')"
    :courses="courses"
    :loading="loading"
    :error="error"
    :empty-title="t('courses_collection.new.empty_title')"
    :empty-description="t('courses_collection.new.empty_description')"
    :pagination="pagination"
    :is-enrolled="isEnrolled"
    @view-details="goToCourse"
    @add-to-cart="addToCart"
    @page-change="changePage"
  />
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
import { useCourseCollection } from '@/composables/useCourseCollection'
import { CourseCollection } from '@/components/widgets'

const { t } = useI18n()

const { courses, loading, error, pagination, isEnrolled, goToCourse, addToCart, changePage, init } =
  useCourseCollection({
    kind: 'new',
    courseService,
    dashboardService,
    userCourseService,
    authStore: useAuthStore(),
    cartStore: useCartStore(),
    wishlistStore: useWishlistStore(),
    toast: useToast(),
    router: useRouter(),
    t,
  })

onMounted(init)
</script>
