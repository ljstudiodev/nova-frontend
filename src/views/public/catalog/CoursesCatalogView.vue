<template>
  <div class="max-w-full mx-auto px-2 pb-8 min-h-screen">
    <PageHeader
      :title="t('courses_catalog.title')"
      :subtitle="t('courses_catalog.subtitle')"
      :show-breadcrumbs="true"
      :show-button="false"
    />

    <div class="flex flex-col gap-4 lg:flex-row lg:items-start">
      <FilterSidebar
        :class="{ 'lg:hidden': !filtersOpen }"
        :title="t('filter_sidebar.title')"
        :close-label="t('filter_sidebar.close')"
        :has-filters="hasActiveFilters"
        :active-count="activeCount"
        :clear-button-text="t('courses_catalog.clear_filters')"
        :results-label="t('courses_catalog.show_results', { n: pagination.total }, pagination.total)"
        @clear="resetFilters"
      >
        <FilterSearch
          v-model="filters.search"
          class="mb-6 mt-3 lg:-ml-1"
          :placeholder="t('courses_catalog.search_placeholder')"
          :label="t('courses_catalog.search_label')"
          :clear-label="t('courses_catalog.search_clear')"
        />

        <FilterCheckList
          v-model="filters.trainings"
          :label="t('courses_catalog.filter_category')"
          :options="trainingOptions"
          :show-more-label="t('courses_catalog.show_more')"
          :show-less-label="t('courses_catalog.show_less')"
          :clear-label="t('courses_catalog.clear_group')"
        />

        <FilterCheckList
          v-model="filters.entities"
          :label="t('courses_catalog.filter_entity')"
          :options="entityOptions"
          :show-more-label="t('courses_catalog.show_more')"
          :show-less-label="t('courses_catalog.show_less')"
          :clear-label="t('courses_catalog.clear_group')"
        />

        <FilterCheckList
          v-model="filters.instructors"
          :label="t('courses_catalog.filter_instructor')"
          :options="instructorOptions"
          :show-more-label="t('courses_catalog.show_more')"
          :show-less-label="t('courses_catalog.show_less')"
          :clear-label="t('courses_catalog.clear_group')"
        />

        <FilterSection
          :title="t('courses_catalog.filter_price')"
          :active-count="priceActiveCount"
          :clear-label="t('courses_catalog.clear_group')"
          @clear="clearPrice"
        >
          <div class="space-y-5">
            <FilterToggle
              v-model="filters.freeOnly"
              :label="t('courses_catalog.filter_free_only')"
              :count="freeCount"
            />
            <FilterRange
              v-if="priceBounds.max > 0"
              :model-value="filters.priceRange"
              :min="priceBounds.min"
              :max="priceBounds.max"
              :step="priceStep"
              :disabled="filters.freeOnly"
              :format="formatMoney"
              :min-label="t('courses_catalog.price_min')"
              :max-label="t('courses_catalog.price_max')"
              @update:model-value="([low, high]) => setPriceRange(low, high)"
            />
          </div>
        </FilterSection>
      </FilterSidebar>

      <div class="min-w-0 flex-1">
        <CatalogCourseRowSkeleton v-if="isLoading" data-testid="catalog-loading" />

        <AlertBox v-else-if="catalogError" variant="error" :message="catalogError" />

        <template v-else>
          <!-- Carrosséis por entidade e por tipo: um só bloco para todos. As setas aparecem ao passar o mouse na faixa. -->
          <div v-if="carouselSections.length > 0" class="mb-10 space-y-9" data-testid="carousel-sections">
            <section v-for="section in carouselSections" :key="section.id" data-testid="carousel-section">
              <div class="mb-4 flex items-baseline justify-between gap-3">
                <h2 class="text-lg font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
                  {{ section.heading }}
                </h2>
                <span class="shrink-0 text-xs text-zinc-400 dark:text-zinc-500">
                  {{ section.total === 1 ? t('courses_catalog.one_course') : t('courses_catalog.n_courses', { n: section.total }) }}
                </span>
              </div>

              <div class="group/section relative">
                <button
                  v-if="canScroll(section.id, 'left')"
                  type="button"
                  class="carousel-arrow left-0 -translate-x-3"
                  :aria-label="t('courses_catalog.scroll_left')"
                  data-testid="carousel-left"
                  @click="scrollSection(section.id, 'left')"
                >
                  <svg class="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7" />
                  </svg>
                </button>

                <div
                  :ref="(el) => registerScrollEl(section.id, el)"
                  class="scrollbar-hide -mx-1 flex gap-4 overflow-x-auto px-1 pb-3 pt-1"
                  @scroll="checkScroll(section.id)"
                >
                  <div v-for="course in section.courses" :key="course.id" class="w-60 flex-shrink-0">
                    <CatalogCourseCard
                      :course="course"
                      neutral
                      :owned="isEnrolled(course.id)"
                      @view-details="goToCourse(course)"
                      @add-to-cart="addCart(course)"
                      @enroll="goToEnroll(course)"
                    />
                  </div>
                </div>

                <button
                  v-if="canScroll(section.id, 'right')"
                  type="button"
                  class="carousel-arrow right-0 translate-x-3"
                  :aria-label="t('courses_catalog.scroll_right')"
                  data-testid="carousel-right"
                  @click="scrollSection(section.id, 'right')"
                >
                  <svg class="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7" />
                  </svg>
                </button>
              </div>
            </section>
          </div>

          <div data-testid="catalog-results">
            <div class="flex items-end justify-between gap-3 border-b border-zinc-200 pb-3 dark:border-zinc-800">
              <div class="min-w-0">
                <h2 class="text-lg font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
                  {{ t('courses_catalog.all_courses') }}
                </h2>
                <p class="mt-0.5 text-xs text-zinc-400 dark:text-zinc-500" data-testid="catalog-count">
                  {{
                    pagination.last_page > 1
                      ? t('courses_catalog.pagination_info', { total: pagination.total, current: pagination.current_page, last: pagination.last_page })
                      : pagination.total === 1
                        ? t('courses_catalog.one_course')
                        : t('courses_catalog.n_courses', { n: pagination.total })
                  }}
                </p>
              </div>
              <div class="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  class="filters-toggle"
                  :aria-pressed="filtersOpen"
                  data-testid="filters-toggle"
                  @click="filtersOpen = !filtersOpen"
                >
                  <svg class="h-4 w-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24" aria-hidden="true">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M4 7h10M18 7h2M4 17h2M10 17h10M14 5v4M8 15v4" />
                  </svg>
                  {{ filtersOpen ? t('courses_catalog.hide_filters') : t('courses_catalog.show_filters') }}
                </button>
                <SortSelect
                  v-if="pagination.total > 1"
                  v-model="filters.sort"
                  :label="t('courses_catalog.filter_sort')"
                  :options="sortOptions"
                />
              </div>
            </div>

            <FilterChips
              v-if="chips.length > 0"
              class="mt-3"
              :chips="chips"
              :clear-label="t('courses_catalog.clear_all')"
              :remove-label="t('courses_catalog.remove_filter')"
              @remove="removeChip"
              @clear="resetFilters"
            />

            <div v-if="mainCourses.length > 0">
              <!-- Lista em linhas, uma por curso, separadas por um fio: mais espaço para o texto. -->
              <div class="mb-8 mt-1 divide-y divide-zinc-200/80 dark:divide-zinc-800" data-testid="courses-list">
                <CatalogCourseRow
                  v-for="course in mainCourses"
                  :key="course.id"
                  :course="course"
                  @view-details="goToCourse(course)"
                  @add-to-cart="addCart(course)"
                  @enroll="goToEnroll(course)"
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

            <EmptyState
              v-else
              class="mt-6"
              :title="t('courses_catalog.empty_title')"
              :description="t('courses_catalog.empty_description')"
              :action-text="hasActiveFilters ? t('courses_catalog.clear_filters') : ''"
              @action-click="resetFilters"
            />
          </div>
        </template>
      </div>
    </div>

  </div>
</template>

<script setup>
import { ref, onMounted, nextTick } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { useCartStore } from '@/stores/cart.store'
import { useWishlistStore } from '@/stores/wishlist.store'
import { useAuthStore } from '@/stores/auth.store'
import { useCoursesCatalog } from '@/composables/useCoursesCatalog'
import { useCatalogFilters } from '@/composables/useCatalogFilters'
import courseService from '@/services/course.service'
import { useEnrolledCourseIds } from '@/composables/useEnrolledCourseIds'
import userCourseService from '@/services/userCourse.service'
import { useToast } from '@/composables/useToast'
import { PageHeader } from '@/components/headers'
import {
  FilterSidebar,
  FilterSection,
  FilterCheckList,
  FilterRange,
  FilterToggle,
  FilterSearch,
  FilterChips,
  SortSelect,
} from '@/components/forms'
import { AlertBox, EmptyState } from '@/components/feedback'
import { Pagination } from '@/components/tables'
import { CatalogCourseCard, CatalogCourseRow, CatalogCourseRowSkeleton } from '@/components/cards'

const { t } = useI18n()
const router = useRouter()
const toast = useToast()
const cartStore = useCartStore()
const wishlistStore = useWishlistStore()
const authStore = useAuthStore()

const { isEnrolled, ensureLoaded: loadEnrolled } = useEnrolledCourseIds({ authStore, userCourseService })

const {
  carouselSections,
  loadPreferenceCourses,
  registerScrollEl,
  checkScroll,
  checkAllScroll,
  canScroll,
  scrollSection,
} = useCoursesCatalog({ t, isOwned: isEnrolled })

const {
  filters,
  isLoading,
  error: catalogError,
  load: loadCatalog,
  mainCourses,
  pagination,
  changePage,
  trainingOptions,
  entityOptions,
  instructorOptions,
  freeCount,
  priceBounds,
  priceStep,
  setPriceRange,
  priceActiveCount,
  clearPrice,
  sortOptions,
  chips,
  activeCount,
  hasActiveFilters,
  removeChip,
  resetFilters,
} = useCatalogFilters({ courseService, t, isOwned: isEnrolled })

// Barra de filtros recolhível no desktop (no celular ela é a gaveta).
const filtersOpen = ref(true)

const formatMoney = (value) => `R$ ${value}`

// Already enrolled → straight to the user's own course page, never back to the shop.
const goToCourse = (course) =>
  isEnrolled(course.id)
    ? router.push({ name: 'my-course-details', params: { id: course.id } })
    : router.push({ name: 'course-details', params: { id: course.id } })

// "Matricular-se" (free course) goes straight to the enrollment screen; an owned course opens in "Meus cursos".
const goToEnroll = (course) =>
  isEnrolled(course.id)
    ? goToCourse(course)
    : router.push({ name: 'course-enroll', params: { id: course.id } })

const addCart = (course) => {
  if (isEnrolled(course.id)) return goToCourse(course)
  cartStore.addItem(course)
  toast.success(`${course.name} adicionado ao carrinho!`)
}

onMounted(async () => {
  loadEnrolled()
  // Uma falha da API não derruba a tela para /error: o alerta da própria página avisa o usuário.
  await loadCatalog()
  await loadPreferenceCourses()
  wishlistStore.fetchWishlist().catch(() => {})
  await nextTick()
  checkAllScroll()
})
</script>

<style scoped>
.scrollbar-hide {
  -ms-overflow-style: none;
  scrollbar-width: none;
}
.scrollbar-hide::-webkit-scrollbar {
  display: none;
}

/* Setas dos carrosséis: círculo branco que só aparece com o mouse na faixa (ou com foco no teclado). */
.carousel-arrow {
  position: absolute;
  top: 50%;
  z-index: 10;
  display: flex;
  height: 2.5rem;
  width: 2.5rem;
  margin-top: -1.5rem;
  align-items: center;
  justify-content: center;
  border-radius: 9999px;
  color: rgb(63 63 70);
  background-color: white;
  box-shadow: 0 2px 10px rgb(24 24 27 / 0.18);
  opacity: 0;
  transition:
    opacity 0.18s,
    transform 0.18s,
    background-color 0.15s;
}
.dark .carousel-arrow {
  color: rgb(228 228 231);
  background-color: rgb(63 63 70);
  box-shadow: 0 2px 10px rgb(0 0 0 / 0.45);
}
.group\/section:hover .carousel-arrow,
.carousel-arrow:focus-visible {
  opacity: 1;
}
.carousel-arrow:hover {
  background-color: rgb(244 244 245);
  transform: scale(1.06);
}
.dark .carousel-arrow:hover {
  background-color: rgb(82 82 91);
}
.carousel-arrow:active {
  transform: scale(0.96);
}

/* Botão "Ocultar filtros": discreto, igual ao seletor de ordenação ao lado. */
.filters-toggle {
  display: none;
  align-items: center;
  gap: 0.5rem;
  padding: 0.375rem 0.75rem;
  border: 1px solid rgb(228 228 231);
  border-radius: 0.5rem;
  font-size: 0.8125rem;
  font-weight: 500;
  color: rgb(39 39 42);
  background-color: white;
  transition:
    border-color 0.15s,
    background-color 0.15s;
}
@media (min-width: 1024px) {
  .filters-toggle {
    display: inline-flex;
  }
}
.dark .filters-toggle {
  color: rgb(244 244 245);
  background-color: rgb(39 39 42);
  border-color: rgb(63 63 70);
}
.filters-toggle:hover {
  border-color: rgb(161 161 170);
}
.dark .filters-toggle:hover {
  border-color: rgb(113 113 122);
}
.filters-toggle:focus-visible {
  outline: 2px solid var(--color-primary, #b91c1c);
  outline-offset: 2px;
}
</style>
