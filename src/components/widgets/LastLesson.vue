<template>
  <div
    class="bg-white dark:bg-zinc-800 rounded-lg shadow-md overflow-hidden border border-zinc-200 dark:border-zinc-700 dark:shadow-xl dark:shadow-black/25"
  >
    <div
      class="px-6 py-4 border-b border-zinc-200 dark:border-zinc-600 bg-zinc-50 dark:bg-zinc-700"
    >
      <h2 class="text-lg font-semibold text-zinc-800 dark:text-zinc-100">{{ t('home.last_lesson.title') }}</h2>
    </div>

    <div class="p-6">
      <!-- Loading skeleton -->
      <div v-if="isLoading" class="flex items-center gap-4 p-4 bg-zinc-50 dark:bg-zinc-700 rounded-lg border border-zinc-200 dark:border-zinc-600 animate-pulse">
        <div class="w-32 h-20 bg-zinc-200 dark:bg-zinc-600 rounded-lg flex-shrink-0"></div>
        <div class="flex-1">
          <div class="h-4 bg-zinc-200 dark:bg-zinc-600 rounded mb-2 w-1/2"></div>
          <div class="h-3 bg-zinc-200 dark:bg-zinc-600 rounded mb-4 w-1/3"></div>
          <div class="h-2 bg-zinc-200 dark:bg-zinc-600 rounded-full"></div>
        </div>
      </div>

      <!-- Empty state -->
      <div
        v-else-if="!courseName"
        class="flex flex-col items-center justify-center py-8 text-center"
      >
        <svg
          class="w-12 h-12 text-zinc-300 dark:text-zinc-600 mb-3"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            stroke-linecap="round"
            stroke-linejoin="round"
            stroke-width="1.5"
            d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z"
          />
          <path
            stroke-linecap="round"
            stroke-linejoin="round"
            stroke-width="1.5"
            d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
          />
        </svg>
        <p class="text-zinc-500 dark:text-zinc-400 font-medium">{{ t('home.last_lesson.empty_title') }}</p>
        <p class="text-sm text-zinc-400 dark:text-zinc-500 mt-1">
          {{ t('home.last_lesson.empty_description') }}
        </p>
      </div>

      <!-- Last lesson card -->
      <div
        v-else
        class="group flex items-center gap-4 p-4 bg-zinc-50 dark:bg-zinc-700 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-600 transition-all cursor-pointer border border-zinc-200 dark:border-zinc-600 hover:border-zinc-300 dark:hover:border-zinc-500 hover:shadow-md dark:hover:shadow-lg"
        @click="handleContinue"
      >
        <div
          class="relative w-32 aspect-video bg-gradient-to-br from-zinc-100 to-zinc-200 dark:from-zinc-600 dark:to-zinc-800 rounded-lg flex items-center justify-center flex-shrink-0 border-2 border-zinc-300 dark:border-zinc-500 shadow group-hover:shadow-lg group-hover:scale-105 transition-all"
        >
          <CourseCover :course="cover">
            <!-- Logo da entidade centralizado atrás do play (só sem capa) -->
            <BlobImg
              v-if="entityLogo"
              :stored="entityLogo"
              :origin-id="entityId"
              origin="entities"
              input-alias="logo"
              :alt="courseName"
              class="absolute inset-0 w-full h-full object-contain p-3 opacity-30"
            />
          </CourseCover>
          <!-- Ícone de play (ação "continuar") sempre visível na frente; é controle, não imagem -->
          <PhPlay
            weight="fill"
            :size="36"
            class="relative"
            :class="hasCover ? 'text-white drop-shadow' : 'text-zinc-300 dark:text-zinc-500'"
          />
        </div>

        <div class="flex-1 min-w-0">
          <div class="flex items-start justify-between gap-2">
            <h3 class="font-semibold text-zinc-900 dark:text-zinc-50 truncate">{{ courseName }}</h3>
            <!-- Progress time badge -->
            <span
              v-if="formattedProgressTime"
              class="flex-shrink-0 inline-flex items-center gap-1 text-xs text-zinc-500 dark:text-zinc-400 bg-zinc-100 dark:bg-zinc-600 px-2 py-0.5 rounded-full"
            >
              <svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              {{ formattedProgressTime }}
            </span>
          </div>

          <p class="text-sm text-zinc-600 dark:text-zinc-300 mt-1 truncate">
            {{ t('home.last_lesson.lesson_label', { n: currentLesson, name: lessonName }) }}
          </p>

          <div v-if="totalLessons > 0" class="mt-3">
            <div
              class="flex items-center justify-between text-xs text-zinc-600 dark:text-zinc-300 mb-1.5"
            >
              <span class="font-medium">{{ t('home.last_lesson.progress_pct', { pct: progress }) }}</span>
              <span>{{ t('home.last_lesson.lessons_of', { completed: completedLessons, total: totalLessons }) }}</span>
            </div>
            <div class="w-full bg-zinc-200 dark:bg-zinc-600 rounded-full h-2 overflow-hidden">
              <div
                class="bg-zinc-800 dark:bg-zinc-300 h-2 rounded-full transition-all duration-500"
                :style="{ width: `${progress}%` }"
              ></div>
            </div>
          </div>

          <div v-else-if="completedLessons > 0" class="mt-2">
            <span class="text-xs text-zinc-500 dark:text-zinc-400">
              {{ t('home.last_lesson.completed_count', completedLessons) }}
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
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { PhPlay } from '@phosphor-icons/vue'

const { t } = useI18n()

const props = defineProps({
  courseName: {
    type: String,
    default: '',
  },
  currentLesson: {
    type: Number,
    default: 0,
  },
  lessonName: {
    type: String,
    default: '',
  },
  progress: {
    type: Number,
    default: 0,
  },
  completedLessons: {
    type: Number,
    default: 0,
  },
  totalLessons: {
    type: Number,
    default: 0,
  },
  progressTime: {
    type: [String, Number],
    default: null,
  },
  courseId: {
    type: Number,
    default: null,
  },
  lessonId: {
    type: Number,
    default: null,
  },
  entityLogo: {
    type: String,
    default: null,
  },
  entityId: {
    type: [Number, String],
    default: null,
  },
  entityColor: {
    type: String,
    default: null,
  },
  /** Capa do curso (URL pública); sem ela, o logo da entidade. */
  thumbnailPath: {
    type: String,
    default: null,
  },
  isLoading: {
    type: Boolean,
    default: false,
  },
})

const emit = defineEmits(['continue'])

const cover = computed(() => ({ name: props.courseName, thumbnail_path: props.thumbnailPath }))
const hasCover = computed(() => !!props.thumbnailPath)

/**
 * Format "HH:MM:SS" progress_time into a readable label.
 * e.g. "00:05:30" → "5min"  |  "01:23:00" → "1h 23min"
 */
const formattedProgressTime = computed(() => {
  if (!props.progressTime) return null

  const parts = String(props.progressTime).split(':')
  if (parts.length !== 3) return props.progressTime

  const hours = parseInt(parts[0], 10)
  const minutes = parseInt(parts[1], 10)

  if (isNaN(hours) || isNaN(minutes)) return props.progressTime
  if (hours === 0 && minutes === 0) return null

  if (hours > 0) return `${hours}h ${minutes > 0 ? minutes + 'min' : ''}`.trim()
  return `${minutes}min`
})

const handleContinue = () => {
  emit('continue', {
    courseName: props.courseName,
    currentLesson: props.currentLesson,
    courseId: props.courseId,
    lessonId: props.lessonId,
  })
}
</script>
