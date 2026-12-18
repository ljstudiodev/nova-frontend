<template>
  <div
    class="bg-white dark:bg-zinc-800 rounded-lg shadow-md overflow-hidden border border-zinc-200 dark:border-zinc-700 dark:shadow-xl dark:shadow-black/25"
  >
    <div
      class="px-6 py-4 border-b border-zinc-200 dark:border-zinc-600 bg-zinc-50 dark:bg-zinc-700"
    >
      <div class="flex items-center justify-between">
        <h2 class="text-lg font-semibold text-zinc-800 dark:text-zinc-100">
          {{ t('home.trainer_metrics.title') }}
        </h2>
        <RouterLink
          :to="{ name: 'admin-dashboard' }"
          class="text-sm text-zinc-600 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-zinc-50 transition-colors font-medium"
        >
          {{ t('home.trainer_metrics.see_all') }}
        </RouterLink>
      </div>
    </div>

    <div class="p-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
      <div
        v-for="item in items"
        :key="item.key"
        class="rounded-lg border border-zinc-200 dark:border-zinc-600 bg-white dark:bg-zinc-700 p-4"
      >
        <p class="text-sm text-zinc-500 dark:text-zinc-300">{{ item.label }}</p>
        <div
          v-if="isLoading"
          class="h-8 mt-2 w-16 rounded bg-zinc-200 dark:bg-zinc-600 animate-pulse"
        ></div>
        <p v-else class="mt-1 text-3xl font-bold text-zinc-900 dark:text-zinc-50">
          {{ item.value }}
        </p>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import { useI18n } from 'vue-i18n'

const { t } = useI18n()

const props = defineProps({
  metrics: {
    type: Object,
    default: () => ({}),
  },
  isLoading: { type: Boolean, default: false },
})

const items = computed(() => [
  { key: 'courses', label: t('home.trainer_metrics.courses'), value: props.metrics.totalCourses ?? 0 },
  { key: 'students', label: t('home.trainer_metrics.students'), value: props.metrics.totalStudents ?? 0 },
  { key: 'enrollments', label: t('home.trainer_metrics.enrollments'), value: props.metrics.totalEnrollments ?? 0 },
  {
    key: 'completion',
    label: t('home.trainer_metrics.completion_rate'),
    value: `${props.metrics.completionRate ?? 0}%`,
  },
])
</script>
