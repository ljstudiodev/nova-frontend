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
          <span
            class="inline-flex items-center px-3 py-1.5 rounded-lg text-xs font-medium bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400"
          >
            <svg class="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            {{ t('exam.questions_count', { count: questions.length }) }}
          </span>
        </template>
      </ExamHeader>

      <div class="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div
          class="bg-white dark:bg-zinc-750 rounded-lg shadow-lg border border-zinc-200 dark:border-zinc-700 p-8"
        >
          <div class="space-y-8">
            <div
              v-for="(question, index) in questions"
              :key="question.id"
              class="pb-8 border-b border-zinc-200 dark:border-zinc-700 last:border-b-0 last:pb-0"
            >
              <div class="flex items-start gap-3 mb-4">
                <div
                  class="flex-shrink-0 w-8 h-8 rounded-full bg-red-600 text-white flex items-center justify-center text-sm font-bold"
                >
                  {{ index + 1 }}
                </div>
                <div class="flex-1">
                  <QuestionMultipleSelect
                    v-if="question.question_type === 'multiple_choice'"
                    :question="question"
                    v-model="answers[question.id]"
                  />

                  <QuestionMultipleChoice
                    v-else-if="question.question_type === 'simple_choice'"
                    :question="question"
                    v-model="answers[question.id]"
                  />

                  <QuestionEssay
                    v-else-if="question.question_type === 'essay'"
                    :question="question"
                    v-model="answers[question.id]"
                  />
                </div>
              </div>
            </div>
          </div>

          <div class="mt-8 pt-6 border-t border-zinc-200 dark:border-zinc-700">
            <div class="flex items-center justify-between">
              <p class="text-sm text-zinc-600 dark:text-zinc-400">
                {{ t('exam.answered_count', { answered: answeredCount, total: questions.length }) }}
              </p>

              <button
                @click="submitExam"
                :disabled="!allQuestionsAnswered || isSubmitting"
                class="px-6 py-3 bg-red-600 hover:bg-red-700 disabled:bg-zinc-300 dark:disabled:bg-zinc-700 disabled:cursor-not-allowed text-white font-semibold rounded-lg transition-colors flex items-center gap-2"
              >
                <svg v-if="isSubmitting" class="animate-spin h-5 w-5" fill="none" viewBox="0 0 24 24">
                  <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4" />
                  <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
                <svg v-else class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                {{ isSubmitting ? 'Enviando...' : t('exam.finish_test') }}
              </button>
            </div>
          </div>
        </div>
      </div>
    </template>

    <ConfirmModal
      v-model="showConfirmModal"
      :title="t('exam.finish_test_title')"
      :message="t('exam.confirm_test')"
      :confirm-text="t('exam.confirm_yes')"
      :cancel-text="t('exam.cancel')"
      @confirm="handleConfirmSubmit"
      @cancel="showConfirmModal = false"
    />
  </div>
</template>

<script setup>
import { onMounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { useAuthStore } from '@/stores/auth.store'
import { useExamSession } from '@/composables/useExamSession'
import { useToast } from '@/composables/useToast'
import { LoadingSpinner, AlertBox } from '@/components/feedback'
import { ExamHeader } from '@/components/headers'
import { QuestionMultipleChoice, QuestionMultipleSelect, QuestionEssay } from '@/components/exams'
import { ConfirmModal } from '@/components/modals'

const { t } = useI18n()
const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()
const toast = useToast()

const {
  isLoading,
  isSubmitting,
  submitError,
  loadError,
  exam,
  questions,
  answers,
  showConfirmModal,
  answeredCount,
  allQuestionsAnswered,
  submitExam,
  confirmSubmit,
  initExam,
} = useExamSession({ isFinalExam: false, authStore, router, t })

const handleBack = () =>
  router.push({ name: 'lesson-details', params: { courseId: route.params.courseId, lessonId: route.params.lessonId } })

const navigate = (result) => {
  router.push({
    name: 'exam-result',
    params: { courseId: route.params.courseId },
    query: result.attemptId ? { attemptId: result.attemptId } : {},
    state: { result },
  })
}

const handleConfirmSubmit = () => confirmSubmit(navigate)

// Envio recusado ou sem rede: avisa e deixa o aluno tentar de novo (não há nota local para mostrar).
watch(submitError, (message) => message && toast.error(message))

onMounted(() => initExam(route.params.examId))
</script>
