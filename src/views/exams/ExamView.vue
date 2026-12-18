<template>
  <div class="min-h-screen">
    <LoadingSpinner v-if="isLoading" />

    <AlertBox
      v-else-if="loadError"
      variant="error"
      :message="loadError"
      class="m-8"
    />

    <AlertBox
      v-else-if="exam && !questions.length"
      variant="warning"
      :message="t('exam.no_questions')"
      class="m-8"
    />

    <template v-else-if="exam && questions.length">
      <ExamHeader
        :title="exam.name"
        :subtitle="`${t('exam.min_score')} ${exam.passing_score}%`"
        @back="handleBack"
      >
        <template #actions>
          <ExamTimer
            v-if="exam.duration_minutes"
            :initial-time="exam.duration_minutes * 60"
            @time-up="handleTimeUp"
            ref="timerRef"
          />

          <span
            class="inline-flex items-center px-3 py-1.5 rounded-lg text-xs font-medium bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400"
          >
            <svg class="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
            {{ t('exam.once_only') }}
          </span>
        </template>
      </ExamHeader>

      <div class="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div class="mb-6">
          <ExamProgress
            :current-question="currentQuestionIndex + 1"
            :total-questions="questions.length"
            :answered-questions="answeredQuestions"
          />
        </div>

        <div
          class="bg-white dark:bg-zinc-750 rounded-lg shadow-lg border border-zinc-200 dark:border-zinc-700 p-8"
        >
          <div class="mb-8">
            <QuestionMultipleSelect
              v-if="currentQuestion.question_type === 'multiple_choice'"
              :question="currentQuestion"
              v-model="answers[currentQuestion.id]"
            />

            <QuestionMultipleChoice
              v-else-if="currentQuestion.question_type === 'simple_choice'"
              :question="currentQuestion"
              v-model="answers[currentQuestion.id]"
            />

            <QuestionEssay
              v-else-if="currentQuestion.question_type === 'essay'"
              :question="currentQuestion"
              v-model="answers[currentQuestion.id]"
            />
          </div>

          <div
            class="flex items-center justify-between pt-6 border-t border-zinc-200 dark:border-zinc-700"
          >
            <button
              v-if="currentQuestionIndex > 0"
              @click="previousQuestion"
              class="flex items-center gap-2 px-5 py-2.5 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-700 rounded-lg transition-colors"
            >
              <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7" />
              </svg>
              {{ t('exam.previous') }}
            </button>
            <div v-else></div>

            <button
              v-if="currentQuestionIndex < questions.length - 1"
              @click="nextQuestion"
              class="flex items-center gap-2 px-5 py-2.5 bg-zinc-700 hover:bg-zinc-800 dark:bg-zinc-600 dark:hover:bg-zinc-500 text-white font-semibold rounded-lg transition-colors"
            >
              {{ t('exam.next') }}
              <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7" />
              </svg>
            </button>

            <button
              v-else
              @click="submitExam"
              :disabled="!allQuestionsAnswered || isSubmitting"
              class="flex items-center gap-2 px-6 py-2.5 bg-red-600 hover:bg-red-700 disabled:bg-zinc-300 dark:disabled:bg-zinc-700 disabled:cursor-not-allowed text-white font-semibold rounded-lg transition-colors"
            >
              <svg v-if="isSubmitting" class="animate-spin h-5 w-5" fill="none" viewBox="0 0 24 24">
                <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4" />
                <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
              </svg>
              <svg v-else class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              {{ isSubmitting ? 'Enviando...' : t('exam.finish_exam') }}
            </button>
          </div>
        </div>

        <div v-if="!allQuestionsAnswered" class="mt-4 text-center">
          <p class="text-sm text-amber-600 dark:text-amber-400 flex items-center justify-center gap-2">
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
            {{ t('exam.questions_unanswered', { count: questions.length - answeredQuestions.length }) }}
          </p>
        </div>
      </div>
    </template>

    <ConfirmModal
      v-model="showConfirmModal"
      :title="t('exam.finish_exam_title')"
      :message="confirmMessage"
      :confirm-text="t('exam.confirm_yes')"
      :cancel-text="t('exam.cancel')"
      @confirm="handleConfirmSubmit"
    />
  </div>
</template>

<script setup>
import { ref, onMounted, onBeforeUnmount, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { useAuthStore } from '@/stores/auth.store'
import { useExamSession } from '@/composables/useExamSession'
import { useToast } from '@/composables/useToast'
import { LoadingSpinner, AlertBox } from '@/components/feedback'
import { ExamHeader } from '@/components/headers'
import { ExamTimer, ExamProgress, QuestionMultipleChoice, QuestionMultipleSelect, QuestionEssay } from '@/components/exams'
import { ConfirmModal } from '@/components/modals'

const { t } = useI18n()
const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()
const toast = useToast()

const timerRef = ref(null)

const {
  isLoading,
  isSubmitting,
  submitError,
  loadError,
  exam,
  questions,
  answers,
  currentQuestionIndex,
  showConfirmModal,
  currentQuestion,
  answeredQuestions,
  allQuestionsAnswered,
  confirmMessage,
  nextQuestion,
  previousQuestion,
  submitExam,
  confirmSubmit,
  initExam,
} = useExamSession({ isFinalExam: true, authStore, router, t })

const handleBack = () =>
  router.push({ name: 'my-course-details', params: { id: route.params.courseId } })

const navigate = (result) => {
  router.push({
    name: 'exam-result',
    params: { courseId: route.params.courseId },
    query: result.attemptId ? { attemptId: result.attemptId } : {},
    state: { result },
  })
}

const handleTimeUp = () => confirmSubmit(navigate, timerRef)

const handleConfirmSubmit = () => confirmSubmit(navigate, timerRef)

// Envio recusado ou sem rede: avisa e deixa o aluno tentar de novo (não há nota local para mostrar).
watch(submitError, (message) => message && toast.error(message))

onMounted(() => initExam(route.query.examId))

onBeforeUnmount(() => {
  if (timerRef.value?.stopTimer) timerRef.value.stopTimer()
})
</script>
