<template>
  <div class="min-h-screen">
    <PageHeader
      :title="t('search.title')"
      :subtitle="hasQuery ? t('search.subtitle_for', { query }) : t('search.subtitle_empty')"
      :show-breadcrumbs="true"
      :show-button="false"
    />

    <div class="max-w-screen-2xl mx-auto px-4 py-8">
      <LoadingSpinner v-if="isLoading" />

      <AlertBox v-else-if="hasError" variant="error" :message="hasError" />

      <template v-else-if="hasQuery">
        <div v-if="results.length > 0">
          <p class="text-sm text-zinc-500 dark:text-zinc-400 mb-6">
            {{ t('search.results_count', { n: pagination.total }) }}
          </p>

          <div
            class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4 mb-8"
          >
            <CatalogCourseCard
              v-for="course in results"
              :key="course.id"
              :course="course"
              :owned="isEnrolled(course.id)"
              @view-details="goToCourse(course)"
              @add-to-cart="addCart(course)"
              @enroll="goToCourse(course)"
            />
          </div>

          <Pagination
            :current-page="pagination.current_page"
            :total-pages="pagination.last_page"
            :total="pagination.total"
            :per-page="pagination.per_page"
            @page-change="changePage"
          />
        </div>

        <EmptyState v-else :title="t('search.empty_title')" :description="t('search.empty_description', { query })" />
      </template>

      <EmptyState v-else :title="t('search.no_query_title')" :description="t('search.no_query_description')" />
    </div>
  </div>
</template>

<script setup>
import { computed, watch, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { useCartStore } from '@/stores/cart.store'
import { useToast } from '@/composables/useToast'
import { useSearch } from '@/composables/useSearch'
import { useAuthStore } from '@/stores/auth.store'
import { useEnrolledCourseIds } from '@/composables/useEnrolledCourseIds'
import userCourseService from '@/services/userCourse.service'
import { PageHeader } from '@/components/headers'
import { LoadingSpinner, AlertBox, EmptyState } from '@/components/feedback'
import { Pagination } from '@/components/tables'
import { CatalogCourseCard } from '@/components/cards'

const { t } = useI18n()
const route = useRoute()
const router = useRouter()
const toast = useToast()
const cartStore = useCartStore()
const authStore = useAuthStore()

const { isEnrolled, ensureLoaded: loadEnrolled } = useEnrolledCourseIds({ authStore, userCourseService })

const query = computed(() => (route.query.q || '').toString())
const hasQuery = computed(() => query.value.trim().length > 0)

const { results, isLoading, hasError, pagination, search, changePage } = useSearch({ query })

const goToCourse = (course) =>
  isEnrolled(course.id)
    ? router.push({ name: 'my-course-details', params: { id: course.id } })
    : router.push({ name: 'course-details', params: { id: course.id } })

const addCart = (course) => {
  if (isEnrolled(course.id)) return goToCourse(course)
  cartStore.addItem(course)
  toast.success(t('search.toast_added_to_cart', { name: course.name }))
}

watch(query, () => search())

onMounted(() => {
  loadEnrolled()
  search()
})
</script>
