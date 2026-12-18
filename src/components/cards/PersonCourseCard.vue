<template>
  <RouterLink
    :to="{ name: 'course-details', params: { id: course.id } }"
    class="person-course-card flex flex-col gap-2 bg-white dark:bg-zinc-700 rounded-lg border border-zinc-200 dark:border-zinc-600 shadow-sm hover:shadow-md transition-shadow p-5"
    data-testid="person-course-card"
  >
    <h3 class="font-semibold text-zinc-900 dark:text-zinc-100 leading-snug line-clamp-2">{{ course.name }}</h3>
    <div class="flex items-center justify-between gap-3 mt-auto pt-2 text-sm text-zinc-500 dark:text-zinc-400">
      <span v-if="course.lessons_count != null" data-testid="person-course-lessons">
        {{ t('person_profile.lessons_count', { count: course.lessons_count }, course.lessons_count) }}
      </span>
      <span class="font-semibold text-zinc-800 dark:text-zinc-100" data-testid="person-course-price">
        {{ priceLabel }}
      </span>
    </div>
  </RouterLink>
</template>

<script setup>
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { formatPrice } from '@/lib/utils'

const props = defineProps({
  /** Course as returned in the public profile: `{ id, name, price, lessons_count }`. */
  course: { type: Object, required: true },
})

const { t } = useI18n()

const priceLabel = computed(() =>
  Number(props.course.price) > 0 ? `R$ ${formatPrice(props.course.price)}` : t('person_profile.free'),
)
</script>
