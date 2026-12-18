<template>
  <div
    class="bg-white dark:bg-zinc-800 rounded-lg shadow-md overflow-hidden border border-zinc-200 dark:border-zinc-700 dark:shadow-xl dark:shadow-black/25"
  >
    <div
      class="px-6 py-4 border-b border-zinc-200 dark:border-zinc-600 bg-zinc-50 dark:bg-zinc-700"
    >
      <div class="flex items-center justify-between">
        <h2 class="text-lg font-semibold text-zinc-800 dark:text-zinc-100">{{ t('home.current_trainings.title') }}</h2>
        <a
          href="/my-courses"
          class="text-sm text-zinc-600 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-zinc-50 transition-colors font-medium"
        >
          {{ t('home.current_trainings.see_all') }}
        </a>
      </div>
    </div>

    <div class="p-6">
      <!-- Mobile carousel: `-mx-6 px-6` bleeds past the parent's own p-6 and
           re-adds it as the row's own padding, so both edges get a real gap.
           `scroll-padding-inline` matters just as much as the padding itself
           — without it, `snap-x`/`snap-start` auto-aligns the first snapped
           card flush with the scrollport on load, ignoring the padding
           entirely (that's what caused the left edge specifically to look
           glued while the right stayed fine). -->
      <div
        v-if="isLoading"
        class="flex gap-4 overflow-x-auto snap-x snap-mandatory scrollbar-hide -mx-6 px-6 [scroll-padding-inline:1.5rem] md:mx-0 md:px-0 md:grid md:grid-cols-2 md:overflow-visible lg:grid-cols-3"
      >
        <div
          v-for="n in 3"
          :key="n"
          class="w-56 flex-shrink-0 snap-start border border-zinc-200 dark:border-zinc-600 rounded-lg overflow-hidden animate-pulse md:w-auto"
        >
          <div class="h-36 bg-zinc-200 dark:bg-zinc-700"></div>
          <div class="p-4 bg-white dark:bg-zinc-700">
            <div class="h-4 bg-zinc-200 dark:bg-zinc-600 rounded mb-2 w-3/4"></div>
            <div class="h-3 bg-zinc-200 dark:bg-zinc-600 rounded mb-3 w-1/2"></div>
            <div class="h-2 bg-zinc-200 dark:bg-zinc-600 rounded-full"></div>
          </div>
        </div>
      </div>

      <div
        v-else-if="courses.length === 0"
        class="flex flex-col items-center justify-center py-12 text-center"
      >
        <svg
          class="w-16 h-16 text-zinc-300 dark:text-zinc-600 mb-4"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            stroke-linecap="round"
            stroke-linejoin="round"
            stroke-width="1.5"
            d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"
          />
        </svg>
        <p class="text-zinc-500 dark:text-zinc-400 font-medium">{{ t('home.current_trainings.empty_title') }}</p>
        <p class="text-sm text-zinc-400 dark:text-zinc-500 mt-1">
          {{ t('home.current_trainings.empty_description') }}
        </p>
      </div>

      <div
        v-else
        class="flex gap-4 overflow-x-auto snap-x snap-mandatory scrollbar-hide -mx-6 px-6 [scroll-padding-inline:1.5rem] md:mx-0 md:px-0 md:grid md:grid-cols-2 md:overflow-visible lg:grid-cols-3"
      >
        <div
          v-for="course in courses"
          :key="course.id"
          class="group w-56 flex-shrink-0 snap-start border border-zinc-200 dark:border-zinc-600 rounded-lg overflow-hidden hover:shadow-lg dark:hover:shadow-xl hover:border-zinc-300 dark:hover:border-zinc-500 transition-all cursor-pointer md:w-auto"
          @click="handleCourseClick(course)"
        >
          <div
            class="relative aspect-video flex items-center justify-center bg-gradient-to-br from-zinc-200 to-zinc-300 dark:from-zinc-700 dark:to-zinc-900 group-hover:scale-105 transition-transform"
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
            <p v-if="course.trainingName" class="text-xs text-zinc-400 dark:text-zinc-400 mb-2 truncate">
              {{ course.trainingName }}
            </p>
            <p class="text-xs text-zinc-600 dark:text-zinc-300 mb-3 font-medium">
              <template v-if="course.totalLessons > 0">
                {{ t('home.current_trainings.lessons_of', { completed: course.completedLessons, total: course.totalLessons }) }}
              </template>
              <template v-else>
                {{ t('home.current_trainings.completed_count', course.completedLessons) }}
              </template>
            </p>
            <div v-if="course.totalLessons > 0" class="w-full bg-zinc-200 dark:bg-zinc-600 rounded-full h-2 overflow-hidden">
              <div
                class="bg-zinc-800 dark:bg-zinc-300 h-2 rounded-full transition-all duration-500"
                :style="{ width: `${course.progress}%` }"
              ></div>
            </div>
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
import { useI18n } from 'vue-i18n'
import { PhGraduationCap } from '@phosphor-icons/vue'
import { getInitials } from '@/lib/utils'

const logoErrors = ref(new Set())
const onLogoError = (id) => { logoErrors.value = new Set(logoErrors.value.add(id)) }

const { t } = useI18n()

const props = defineProps({
  courses: {
    type: Array,
    default: () => [],
  },
  isLoading: {
    type: Boolean,
    default: false,
  },
})

const emit = defineEmits(['course-click'])

const handleCourseClick = (course) => {
  emit('course-click', course)
}
</script>

<style scoped>
/* Hides the scrollbar on the mobile carousel row without disabling scroll
   (Tailwind has no built-in utility for this). */
.scrollbar-hide {
  -ms-overflow-style: none;
  scrollbar-width: none;
}

.scrollbar-hide::-webkit-scrollbar {
  display: none;
}
</style>
