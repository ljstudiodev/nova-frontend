<template>
  <div class="min-h-screen bg-zinc-50 dark:bg-zinc-800">
    <PageHeader :title="title" :subtitle="subtitle" :show-breadcrumbs="true" :show-button="false" />

    <div class="max-w-screen-2xl mx-auto px-4 py-8">
      <div v-if="$slots.filters" class="mb-6" data-testid="collection-filters">
        <slot name="filters"></slot>
      </div>

      <LoadingSpinner v-if="loading" />

      <AlertBox v-else-if="error" variant="error" :message="error" />

      <template v-else>
        <template v-if="courses.length > 0">
          <div
            class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4 mb-8"
            data-testid="collection-grid"
          >
            <CatalogCourseCard
              v-for="course in courses"
              :key="course.id"
              :course="course"
              neutral
              :owned="isEnrolled(course.id)"
              @view-details="$emit('view-details', course)"
              @add-to-cart="$emit('add-to-cart', course)"
              @enroll="$emit('view-details', course)"
            />
          </div>

          <Pagination
            v-if="pagination && pagination.last_page > 1"
            :current-page="pagination.current_page"
            :total-pages="pagination.last_page"
            :total="pagination.total"
            :per-page="pagination.per_page"
            @page-change="$emit('page-change', $event)"
          />
        </template>

        <EmptyState v-else :title="emptyTitle" :description="emptyDescription" />
      </template>
    </div>
  </div>
</template>

<script setup>
import { PageHeader } from '@/components/headers'
import { LoadingSpinner, AlertBox, EmptyState } from '@/components/feedback'
import { Pagination } from '@/components/tables'
import { CatalogCourseCard } from '@/components/cards'

/**
 * Página de uma coleção de cursos do catálogo (populares, novos, gratuitos):
 * cabeçalho, estados de carregamento/erro/vazio, grade de cards e paginação.
 * Só apresenta: quem carrega os dados e trata os cliques é o composable da tela.
 */
defineProps({
  title: { type: String, required: true },
  subtitle: { type: String, default: '' },
  courses: { type: Array, default: () => [] },
  loading: { type: Boolean, default: false },
  error: { type: String, default: null },
  emptyTitle: { type: String, default: '' },
  emptyDescription: { type: String, default: '' },
  pagination: { type: Object, default: null },
  /** `(courseId) => boolean`: o usuário já está matriculado? */
  isEnrolled: { type: Function, default: () => false },
})

defineEmits(['view-details', 'add-to-cart', 'page-change'])
</script>
