<template>
  <div
    class="bg-white dark:bg-zinc-800 rounded-lg shadow-md overflow-hidden border border-zinc-200 dark:border-zinc-700 dark:shadow-xl dark:shadow-black/25"
  >
    <div
      class="px-6 py-4 border-b border-zinc-200 dark:border-zinc-600 bg-zinc-50 dark:bg-zinc-700"
    >
      <div class="flex items-center justify-between">
        <h2 class="text-lg font-semibold text-zinc-800 dark:text-zinc-100">
          {{ t('home.trainer_courses.title') }}
        </h2>
        <RouterLink
          :to="{ name: 'admin-courses' }"
          class="text-sm text-zinc-600 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-zinc-50 transition-colors font-medium"
        >
          {{ t('home.trainer_courses.see_all') }}
        </RouterLink>
      </div>
    </div>

    <div class="p-6">
      <div
        v-if="isLoading"
        class="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3"
      >
        <div
          v-for="n in 3"
          :key="n"
          class="border border-zinc-200 dark:border-zinc-600 rounded-lg overflow-hidden animate-pulse"
        >
          <div class="h-36 bg-zinc-200 dark:bg-zinc-700"></div>
          <div class="p-4 bg-white dark:bg-zinc-700">
            <div class="h-4 bg-zinc-200 dark:bg-zinc-600 rounded mb-2 w-3/4"></div>
            <div class="h-3 bg-zinc-200 dark:bg-zinc-600 rounded w-1/2"></div>
          </div>
        </div>
      </div>

      <div
        v-else-if="courses.length === 0"
        class="flex flex-col items-center justify-center py-12 text-center"
      >
        <PhGraduationCap
          class="w-16 h-16 text-zinc-300 dark:text-zinc-600 mb-4"
          weight="duotone"
        />
        <p class="text-zinc-500 dark:text-zinc-400 font-medium">
          {{ t('home.trainer_courses.empty_title') }}
        </p>
        <p class="text-sm text-zinc-400 dark:text-zinc-500 mt-1 mb-4">
          {{ t('home.trainer_courses.empty_description') }}
        </p>
        <RouterLink
          :to="{ name: 'admin-courses-create' }"
          class="px-5 py-2 rounded-sm bg-red-700 hover:bg-red-800 text-white text-sm font-medium transition-colors"
        >
          {{ t('home.trainer_courses.create') }}
        </RouterLink>
      </div>

      <div v-else class="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        <div
          v-for="course in courses"
          :key="course.id"
          class="group border border-zinc-200 dark:border-zinc-600 rounded-lg overflow-hidden hover:shadow-lg dark:hover:shadow-xl hover:border-zinc-300 dark:hover:border-zinc-500 transition-all cursor-pointer"
          @click="emit('course-click', course)"
        >
          <div
            class="relative aspect-video flex items-center justify-center bg-gradient-to-br from-zinc-200 to-zinc-300 dark:from-zinc-700 dark:to-zinc-900"
          >
            <CourseCover :course="course">
              <div
                class="z-10 bg-white dark:bg-zinc-600 rounded-lg shadow-lg flex items-center justify-center w-14 h-14 p-2"
              >
                <BlobImg
                  v-if="course.entityLogo && !logoErrors.has(course.id)"
                  :stored="course.entityLogo"
                  :origin-id="course.entityId"
                  origin="entities"
                  input-alias="logo"
                  :alt="course.entityName || course.name"
                  class="w-full h-full object-contain"
                  @error="onLogoError(course.id)"
                />
                <PhGraduationCap
                  v-else-if="logoErrors.has(course.id)"
                  class="w-10 h-10 text-zinc-400 dark:text-zinc-500"
                  weight="duotone"
                />
                <span v-else class="font-bold text-zinc-500 dark:text-zinc-300 text-xl">
                  {{ getInitials(course.name) }}
                </span>
              </div>
            </CourseCover>
          </div>

          <div class="p-4 bg-white dark:bg-zinc-700">
            <h3 class="font-semibold text-zinc-900 dark:text-zinc-50 mb-1 line-clamp-2">
              {{ course.name }}
            </h3>
            <p v-if="course.trainingName" class="text-xs text-zinc-400 mb-2 truncate">
              {{ course.trainingName }}
            </p>
            <span
              v-if="course.isPublished !== null"
              class="inline-block text-xs font-medium px-2 py-0.5 rounded-full"
              :class="
                course.isPublished
                  ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300'
                  : 'bg-zinc-100 text-zinc-600 dark:bg-zinc-600 dark:text-zinc-200'
              "
            >
              {{ course.isPublished ? t('home.trainer_courses.published') : t('home.trainer_courses.draft') }}
            </span>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import BlobImg from '@/components/common/BlobImg.vue'
import CourseCover from '@/components/common/CourseCover.vue'
import { ref } from 'vue'
import { RouterLink } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { PhGraduationCap } from '@phosphor-icons/vue'
import { getInitials } from '@/lib/utils'

const { t } = useI18n()

defineProps({
  courses: { type: Array, default: () => [] },
  isLoading: { type: Boolean, default: false },
})

const emit = defineEmits(['course-click'])

const logoErrors = ref(new Set())
const onLogoError = (id) => {
  logoErrors.value = new Set(logoErrors.value.add(id))
}
</script>
