<template>
  <div class="min-h-screen">
    <LoadingSpinner v-if="isLoading" class="py-20" />

    <div v-else-if="hasError" class="m-8 space-y-4">
      <AlertBox variant="error" :message="hasError" />
      <!-- sem matrícula o aluno precisa saber o que fazer, não só ver um erro -->
      <router-link
        v-if="accessDenied"
        :to="`/courses/${courseId}`"
        data-testid="enroll-link"
        class="inline-block text-sm font-medium underline text-zinc-700 dark:text-zinc-200 hover:text-zinc-900 dark:hover:text-white"
      >
        {{ t('lesson_details.not_enrolled_cta') }}
      </router-link>
    </div>

    <template v-else-if="lesson && course">
      <div
        class="relative left-1/2 right-1/2 -ml-[50vw] -mr-[50vw] w-screen bg-zinc-700 dark:bg-zinc-700 border-b border-zinc-600 dark:border-zinc-700"
      >
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3">
          <nav class="flex items-center gap-2 text-sm" aria-label="Breadcrumb">
            <router-link
              to="/"
              class="flex items-center gap-1.5 text-zinc-300 dark:text-zinc-400 hover:text-white dark:hover:text-zinc-100 transition-colors group"
            >
              <svg class="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                <path
                  d="M10.707 2.293a1 1 0 00-1.414 0l-7 7a1 1 0 001.414 1.414L4 10.414V17a1 1 0 001 1h2a1 1 0 001-1v-2a1 1 0 011-1h2a1 1 0 011 1v2a1 1 0 001 1h2a1 1 0 001-1v-6.586l.293.293a1 1 0 001.414-1.414l-7-7z"
                />
              </svg>
              <span class="group-hover:underline">{{ t('lesson_details.breadcrumb_home') }}</span>
            </router-link>

            <svg
              class="w-4 h-4 text-zinc-500 dark:text-zinc-600"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M9 5l7 7-7 7"
              />
            </svg>

            <router-link
              to="/courses"
              class="text-zinc-300 dark:text-zinc-400 hover:text-white dark:hover:text-zinc-100 transition-colors hover:underline"
            >
              {{ t('lesson_details.breadcrumb_courses') }}
            </router-link>

            <svg
              class="w-4 h-4 text-zinc-500 dark:text-zinc-600"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M9 5l7 7-7 7"
              />
            </svg>

            <router-link
              :to="`/my-courses/${courseId}`"
              class="text-zinc-300 dark:text-zinc-400 hover:text-white dark:hover:text-zinc-100 transition-colors hover:underline truncate max-w-xs"
            >
              {{ course.name }}
            </router-link>

            <svg
              class="w-4 h-4 text-zinc-500 dark:text-zinc-600"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M9 5l7 7-7 7"
              />
            </svg>

            <span class="text-white dark:text-zinc-100 font-medium truncate max-w-xs">{{
              lesson.name
            }}</span>
          </nav>
        </div>
      </div>

      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div class="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div class="lg:col-span-2 space-y-6">
            <!-- Container próprio: o Video.js envolve o <video> num wrapper, então
                 desmontar esse bloco remove player inteiro ao ir pra uma aula sem vídeo. -->
            <div v-if="hasVideo">
              <p
                v-if="videoError"
                data-testid="video-error"
                class="mb-3 p-3 text-sm text-red-700 dark:text-red-400 bg-red-50 dark:bg-red-950/30 rounded-lg border border-red-200 dark:border-red-900/50"
              >
                {{ t('lesson_details.media_error') }}
              </p>
              <video ref="videoElement" class="video-js vjs-big-play-centered w-full"></video>

              <Teleport v-if="vjsContainer" :to="vjsContainer">
                <Transition name="next-lesson-overlay">
                  <div v-if="showNextLesson && nextLesson" class="vjs-next-lesson-overlay">
                    <NextLessonPreview
                      :lesson="nextLesson"
                      :progress="nextLessonProgress"
                      @navigate="goToLesson(nextLesson.id)"
                    />
                  </div>
                </Transition>
              </Teleport>
            </div>

            <LessonAttachmentViewer v-else :attachments="lesson.attachments || []" />

            <div
              class="bg-white dark:bg-zinc-700 rounded-lg shadow-md p-6 border border-zinc-200 dark:border-zinc-600"
            >
              <div class="flex items-start justify-between mb-4">
                <div class="flex-1">
                  <h1 class="text-2xl font-bold text-zinc-900 dark:text-white mb-2">
                    {{ lesson.name }}
                  </h1>
                  <p v-if="currentNode" class="text-sm text-zinc-500 dark:text-zinc-400">
                    {{ currentNode.name }} • {{ t('lesson_details.lesson_of', { current: currentLessonIndex + 1, total: currentNode.lessons?.length || 0 }) }}
                  </p>
                </div>

                <button
                  v-if="!lesson.is_completed"
                  @click="handleMarkAsCompleted"
                  :disabled="isMarkingComplete"
                  class="flex-shrink-0 px-4 py-2 bg-green-600 hover:bg-green-700 text-white text-sm font-medium rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                >
                  <svg
                    v-if="isMarkingComplete"
                    class="animate-spin h-4 w-4"
                    fill="none"
                    viewBox="0 0 24 24"
                  >
                    <circle
                      class="opacity-25"
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      stroke-width="4"
                    />
                    <path
                      class="opacity-75"
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                    />
                  </svg>
                  <svg v-else class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path
                      stroke-linecap="round"
                      stroke-linejoin="round"
                      stroke-width="2"
                      d="M5 13l4 4L19 7"
                    />
                  </svg>
                  {{ t('lesson_details.mark_completed') }}
                </button>

                <div
                  v-else
                  class="flex-shrink-0 flex items-center gap-2 text-green-600 dark:text-green-400 text-sm font-medium"
                >
                  <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path
                      stroke-linecap="round"
                      stroke-linejoin="round"
                      stroke-width="2"
                      d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
                    />
                  </svg>
                  {{ t('lesson_details.completed') }}
                </div>
              </div>

              <!-- Instrutor (estilo canal): avatar, nome e botão de seguir -->
              <div
                v-if="instructor"
                data-testid="lesson-instructor"
                class="py-4 border-t border-zinc-200 dark:border-zinc-600"
              >
                <AuthorFollowRow
                  :name="instructor.name"
                  :photo="instructor.photo"
                  :subtitle="t('course_details.instructor_role')"
                  :can-follow="showFollow"
                  :following="isFollowing"
                  :loading="isInstructorPending"
                  :locked="isInstructorLocked"
                  @toggle="toggleInstructorFollow"
                />
                <p
                  v-if="followActionError"
                  data-testid="instructor-follow-error"
                  class="mt-2 text-xs text-red-600 dark:text-red-400"
                >
                  {{ followActionError }}
                </p>
              </div>

              <!-- Anexos da aula (material de apoio de uma aula em vídeo) -->
              <div
                v-if="hasVideo && lesson.attachments?.length"
                class="pt-4 border-t border-zinc-200 dark:border-zinc-600"
              >
                <h2 class="text-sm font-semibold text-zinc-700 dark:text-zinc-300 mb-2 flex items-center gap-1.5">
                  <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                      d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13" />
                  </svg>
                  {{ t('lesson_details.attachments') }}
                </h2>
                <ul class="space-y-1">
                  <li v-for="attachment in lesson.attachments" :key="attachment.id ?? attachment.file_path">
                    <button
                      type="button"
                      data-testid="lesson-attachment-link"
                      :disabled="isOpening(attachment.id ?? attachment.file_path)"
                      class="inline-flex items-center gap-2 text-sm text-blue-600 dark:text-blue-400 hover:underline disabled:opacity-60"
                      @click="openAttachment(attachment)"
                    >
                      <svg class="w-4 h-4 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                          d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                      </svg>
                      {{ attachment.name || attachment.file_path?.split('/').pop() }}
                    </button>
                  </li>
                </ul>
              </div>

              <div
                class="flex items-center justify-between pt-4 border-t border-zinc-200 dark:border-zinc-600"
              >
                <button
                  v-if="previousLesson"
                  @click="goToLesson(previousLesson.id)"
                  class="flex items-center gap-2 px-4 py-2 text-sm text-zinc-700 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-white transition-colors"
                >
                  <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path
                      stroke-linecap="round"
                      stroke-linejoin="round"
                      stroke-width="2"
                      d="M15 19l-7-7 7-7"
                    />
                  </svg>
                  {{ t('lesson_details.prev_lesson') }}
                </button>
                <div v-else></div>

                <button
                  v-if="nextLesson"
                  @click="goToLesson(nextLesson.id)"
                  class="flex items-center gap-2 px-4 py-2 bg-zinc-700 hover:bg-zinc-800 dark:bg-zinc-600 dark:hover:bg-zinc-500 text-white text-sm font-medium rounded-lg transition-colors"
                >
                  {{ t('lesson_details.next_lesson') }}
                  <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path
                      stroke-linecap="round"
                      stroke-linejoin="round"
                      stroke-width="2"
                      d="M9 5l7 7-7 7"
                    />
                  </svg>
                </button>
              </div>
            </div>
          </div>

          <div class="lg:col-span-1">
            <div
              class="bg-white dark:bg-zinc-700 rounded-lg shadow-md border border-zinc-200 dark:border-zinc-600 sticky top-8"
            >
              <div class="p-4 border-b border-zinc-200 dark:border-zinc-600">
                <h2 class="font-bold text-zinc-900 dark:text-white">{{ t('lesson_details.course_content') }}</h2>
                <p class="text-sm text-zinc-500 dark:text-zinc-400 mt-1">
                  <template v-if="nodes.length === 0">{{ t('lesson_details.no_modules') }}</template>
                  <template v-else-if="nodes.length === 1">{{ t('lesson_details.one_module') }}</template>
                  <template v-else>{{ t('lesson_details.n_modules', { n: nodes.length }) }}</template>
                  •
                  <template v-if="totalLessons === 0">{{ t('lesson_details.no_lessons') }}</template>
                  <template v-else-if="totalLessons === 1">{{ t('lesson_details.one_lesson') }}</template>
                  <template v-else>{{ t('lesson_details.n_lessons', { n: totalLessons }) }}</template>
                </p>
              </div>

              <div class="max-h-[calc(100vh-200px)] overflow-y-auto">
                <div
                  v-for="(node, nodeIndex) in nodes"
                  :key="node.id"
                  class="border-b border-zinc-200 dark:border-zinc-600 last:border-b-0"
                >
                  <button
                    @click="toggleNode(node.id)"
                    class="w-full flex items-center justify-between gap-3 p-4 hover:bg-zinc-50 dark:hover:bg-zinc-600/50 transition-colors text-left"
                  >
                    <div class="flex items-center gap-3 flex-1 min-w-0">
                      <div
                        class="flex-shrink-0 w-6 h-6 rounded-full bg-zinc-700 dark:bg-zinc-500 text-white flex items-center justify-center text-xs font-semibold"
                      >
                        {{ nodeIndex + 1 }}
                      </div>
                      <div class="flex-1 min-w-0">
                        <h3 class="text-sm font-semibold text-zinc-900 dark:text-white truncate">
                          {{ node.name }}
                        </h3>
                        <p class="text-xs text-zinc-500 dark:text-zinc-400">
                          <template v-if="(node.lessons?.length || 0) === 0">{{ t('lesson_details.no_lessons') }}</template>
                          <template v-else-if="(node.lessons?.length || 0) === 1">{{ t('lesson_details.one_lesson') }}</template>
                          <template v-else>{{ t('lesson_details.n_lessons', { n: node.lessons?.length || 0 }) }}</template>
                        </p>
                      </div>
                    </div>
                    <svg
                      class="w-4 h-4 text-zinc-400 transition-transform flex-shrink-0"
                      :class="{ 'rotate-180': expandedNodes.includes(node.id) }"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        stroke-linecap="round"
                        stroke-linejoin="round"
                        stroke-width="2"
                        d="M19 9l-7 7-7-7"
                      />
                    </svg>
                  </button>

                  <div
                    v-show="expandedNodes.includes(node.id)"
                    class="bg-zinc-50 dark:bg-zinc-800/50"
                  >
                    <button
                      v-for="(nodeLesson, lessonIndex) in node.lessons"
                      :key="nodeLesson.id"
                      @click="goToLesson(nodeLesson.id)"
                      class="w-full flex items-center gap-3 p-3 pl-12 hover:bg-zinc-100 dark:hover:bg-zinc-600/50 transition-colors text-left"
                      :class="{ 'bg-zinc-200 dark:bg-zinc-600': nodeLesson.id === lesson.id }"
                    >
                      <div class="flex-shrink-0">
                        <div
                          v-if="nodeLesson.is_completed"
                          class="w-5 h-5 rounded-full bg-green-500 flex items-center justify-center"
                        >
                          <svg
                            class="w-3 h-3 text-white"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <path
                              stroke-linecap="round"
                              stroke-linejoin="round"
                              stroke-width="2"
                              d="M5 13l4 4L19 7"
                            />
                          </svg>
                        </div>
                        <div
                          v-else
                          class="w-5 h-5 rounded-full border-2 border-zinc-300 dark:border-zinc-500 flex items-center justify-center"
                        >
                          <svg
                            class="w-3 h-3 text-zinc-400"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <!-- play: aula em vídeo · documento: aula só de anexo -->
                            <path
                              v-if="nodeLesson.video_path"
                              stroke-linecap="round"
                              stroke-linejoin="round"
                              stroke-width="2"
                              d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z"
                            />
                            <path
                              v-else
                              stroke-linecap="round"
                              stroke-linejoin="round"
                              stroke-width="2"
                              d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                            />
                          </svg>
                        </div>
                      </div>
                      <span
                        class="text-sm flex-1 min-w-0 truncate"
                        :class="{
                          'font-semibold text-zinc-900 dark:text-white':
                            nodeLesson.id === lesson.id,
                          'text-zinc-700 dark:text-zinc-300': nodeLesson.id !== lesson.id,
                        }"
                      >
                        {{ lessonIndex + 1 }}. {{ nodeLesson.name }}
                      </span>
                    </button>

                    <button
                      v-if="node.exam"
                      @click="goToNodeExam(node)"
                      data-testid="node-exam-link"
                      class="w-full flex items-center gap-3 p-3 pl-12 bg-blue-50 dark:bg-blue-900/20 hover:bg-blue-100 dark:hover:bg-blue-900/30 transition-colors text-left border-t border-blue-200 dark:border-blue-800"
                    >
                      <svg class="w-5 h-5 flex-shrink-0 text-blue-600 dark:text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" /></svg>
                      <span class="text-sm flex-1 min-w-0 truncate font-semibold text-blue-700 dark:text-blue-400">
                        {{ t('lesson_details.node_exam') }}
                      </span>
                    </button>
                  </div>
                </div>

                <button
                  v-if="finalExam"
                  @click="goToFinalExam"
                  data-testid="final-exam-link"
                  class="w-full flex items-center gap-3 p-4 bg-blue-50 dark:bg-blue-900/20 hover:bg-blue-100 dark:hover:bg-blue-900/30 transition-colors text-left border-t-2 border-blue-200 dark:border-blue-800"
                >
                  <svg class="w-5 h-5 flex-shrink-0 text-blue-600 dark:text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" /></svg>
                  <span class="text-sm flex-1 min-w-0 truncate font-semibold text-blue-700 dark:text-blue-400">
                    {{ t('lesson_details.final_exam') }}
                  </span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </template>
  </div>

</template>

<script setup>
import { ref, computed, onMounted, watch, onBeforeUnmount } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { useCourseStore } from '@/stores/course.store'
import { useUserCoursesStore } from '@/stores/userCourses.store'
import { useAuthStore } from '@/stores/auth.store'
import { useToast } from '@/composables/useToast'
import { useVideoPlayer } from '@/composables/useVideoPlayer'
import { useLessonProgress } from '@/composables/useLessonProgress'
import { useCourseStructure } from '@/composables/useCourseStructure'
import { useCourseFinalExam } from '@/composables/useCourseFinalExam'
import { LoadingSpinner, AlertBox } from '@/components/feedback'
import { NextLessonPreview, LessonAttachmentViewer, AuthorFollowRow } from '@/components/common'
import { useLessonData } from '@/composables/useLessonData'
import { useFollowing } from '@/composables/useFollowing'
import { useCourseInstructor } from '@/composables/useCourseInstructor'
import { useOpenBlob } from '@/composables/useOpenBlob'
import './videojs-custom.css'

const { t } = useI18n()
const userCoursesStore = useUserCoursesStore()
const authStore = useAuthStore()
const route = useRoute()
const router = useRouter()
const courseStore = useCourseStore()
const toast = useToast()

const lessonId = computed(() => route.params.lessonId)
const courseId = computed(() => route.params.courseId)

// ── estado da view ──────────────────────────────────────────────────────────
const course = ref(null)
const isLoading = ref(false)
const hasError = ref(null)
const videoElement = ref(null)

// ── anexos em lista: abrem pela URL de leitura (SAS) ────────────────────────
const { isOpening, open: openBlob } = useOpenBlob({ toast, t })

const openAttachment = (attachment) =>
  openBlob({
    key: attachment.id ?? attachment.file_path,
    stored: attachment.file_path,
    origin: 'lesson_attachments',
    originId: attachment.id,
    inputAlias: 'attachments',
  })

// ── instrutor (seguir) ──────────────────────────────────────────────────────
const following = useFollowing({ authStore, t })
const {
  instructor,
  showFollow,
  isFollowing,
  isPending: isInstructorPending,
  isLocked: isInstructorLocked,
  load: loadInstructorFollow,
  toggle: toggleInstructorFollow,
} = useCourseInstructor({ course, authStore, following, route, router })
const followActionError = following.actionError

// ── composables ─────────────────────────────────────────────────────────────
const { lesson, hasVideo, accessDenied, fetchLesson } = useLessonData()

const {
  nodes,
  expandedNodes,
  totalLessons,
  loadNodes,
  mergeUserProgress,
  toggleNode,
  expandNode,
} = useCourseStructure()

const {
  userProgressId,
  isMarkingComplete,
  loadInitialProgress,
  startProgressInterval,
  stopProgressInterval,
  markAsCompleted,
} = useLessonProgress(authStore)

// ── navegação entre aulas ───────────────────────────────────────────────────

const allLessons = computed(() => {
  const result = []
  nodes.value.forEach((node) => {
    if (node.lessons) {
      node.lessons.forEach((l) => result.push({ ...l, node: { id: node.id, name: node.name } }))
    }
  })
  return result
})

const currentNode = computed(() =>
  nodes.value.find((node) => node.lessons?.some((l) => l.id === lesson.value?.id)),
)

const currentLessonIndex = computed(() => {
  if (!currentNode.value || !lesson.value) return -1
  return currentNode.value.lessons?.findIndex((l) => l.id === lesson.value.id) ?? -1
})

const currentLessonGlobalIndex = computed(() =>
  allLessons.value.findIndex((l) => l.id === lesson.value?.id),
)

const previousLesson = computed(() => {
  const i = currentLessonGlobalIndex.value
  return i > 0 ? allLessons.value[i - 1] : null
})

const nextLesson = computed(() => {
  const i = currentLessonGlobalIndex.value
  return i < allLessons.value.length - 1 ? allLessons.value[i + 1] : null
})

const { finalExam, goToFinalExam } = useCourseFinalExam({ course, router, route: { get params() { return { id: courseId.value } } } })

const goToNodeExam = (node) => {
  if (!node.exam?.id) return
  router.push({
    name: 'exam-simple',
    params: { courseId: courseId.value, lessonId: node.lessons?.[0]?.id ?? 0, examId: node.exam.id },
  })
}

const goToLesson = (id) => router.push({ name: 'lesson-details', params: { courseId: courseId.value, lessonId: id } })

// ── player ──────────────────────────────────────────────────────────────────

const {
  videoError,
  vjsContainer,
  showNextLesson,
  nextLessonProgress,
  initPlayer,
  saveCurrentTime,
  clearSavedTime,
  setWatermarkVisibility,
  resetState: resetPlayerState,
  cleanup: cleanupPlayer,
} = useVideoPlayer({
  videoElement,
  lesson,
  nextLesson,
  onPlayerReady: (getTimeFn) => {
    startProgressInterval(getTimeFn, lesson.value?.id, saveCurrentTime)
  },
  onVideoEnd: async () => {
    stopProgressInterval()
    clearSavedTime()
    showNextLesson.value = false
    if (!lesson.value?.is_completed) {
      const ok = await markAsCompleted(lesson.value?.id)
      if (ok) applyLocalCompletion()
    }
    if (nextLesson.value) goToLesson(nextLesson.value.id)
  },
})

// ── conclusão local ─────────────────────────────────────────────────────────

const applyLocalCompletion = () => {
  if (!lesson.value) return
  lesson.value.is_completed = true

  const nodeIndex = nodes.value.findIndex((n) => n.id === currentNode.value?.id)
  if (nodeIndex > -1) {
    const lessonIndex = nodes.value[nodeIndex].lessons?.findIndex((l) => l.id === lesson.value.id)
    if (lessonIndex > -1) nodes.value[nodeIndex].lessons[lessonIndex].is_completed = true
  }

  userCoursesStore.markLessonCompleted(courseId.value, lesson.value.id)
}

const handleMarkAsCompleted = async () => {
  const ok = await markAsCompleted(lesson.value?.id)
  if (ok) {
    clearSavedTime()
    applyLocalCompletion()
    toast.success(t('lesson_details.toast_completed'))
  } else {
    toast.error(t('lesson_details.toast_error_completed'))
  }
}

// ── carregamento de dados ───────────────────────────────────────────────────

const loadLesson = async () => {
  try {
    await fetchLesson(lessonId.value)

    const progress = await loadInitialProgress(lessonId.value)
    if (progress) {
      lesson.value.is_completed = progress.is_completed
      if (progress.progress_time > 0) saveCurrentTime(progress.progress_time)
    }
  } catch {
    hasError.value = accessDenied.value
      ? t('lesson_details.not_enrolled')
      : 'Erro ao carregar aula'
  }
}

const loadCourse = async () => {
  try {
    const response = await courseStore.fetchCourse(courseId.value)
    course.value = response.data || response
  } catch {
    toast.error('Erro ao carregar curso.')
  }
}

const loadData = async () => {
  isLoading.value = true
  hasError.value = null
  try {
    await Promise.all([loadLesson(), loadCourse(), loadNodes(courseId.value)])
    loadInstructorFollow()
    await mergeUserProgress(authStore.user?.id)
    if (currentNode.value) expandNode(currentNode.value.id)
  } catch {
    hasError.value = 'Erro ao carregar dados'
  } finally {
    isLoading.value = false
  }
}

// ── watchers ────────────────────────────────────────────────────────────────

// O <video> só existe depois que `isLoading` vira false (antes aparece o spinner) e é um
// elemento novo a cada carga da aula. Antes o player era iniciado 500 ms depois de a aula
// chegar; se o resto da carga (curso, módulos, progresso) demorasse mais que isso, o
// `videoElement` ainda era null, o init era descartado em silêncio e o vídeo nunca
// aparecia (embora a URL SAS estivesse certa). Agora o init espera o elemento existir.
let playerElement = null
watch(
  [lesson, videoElement],
  ([newLesson, element]) => {
    if (!newLesson) return
    if (!hasVideo.value) {
      // Aula de anexo: derruba o player da aula anterior (se havia) — sem isso o
      // Video.js mantém instância e listeners de um <video> que não existe mais.
      playerElement = null
      cleanupPlayer()
      return
    }
    if (!element) {
      playerElement = null
      return
    }
    if (element === playerElement) return
    playerElement = element
    initPlayer()
  },
  { flush: 'post' },
)

watch(showNextLesson, (visible) => setWatermarkVisibility(visible))

watch(lessonId, async () => {
  stopProgressInterval()
  resetPlayerState()
  userProgressId.value = null
  await loadData()
})

// ── lifecycle ───────────────────────────────────────────────────────────────

onMounted(() => loadData())

onBeforeUnmount(() => {
  stopProgressInterval()
  cleanupPlayer()
})
</script>

