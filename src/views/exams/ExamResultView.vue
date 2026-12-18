<template>
  <div class="min-h-screen">
    <LoadingSpinner v-if="isLoading" />

    <template v-else-if="result">
      <ExamHeader :title="t('exam.result_title')" :subtitle="result.examName" @back="handleBack" />

      <div class="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div
          class="bg-white dark:bg-zinc-750 rounded-lg shadow-lg border border-zinc-200 dark:border-zinc-700 overflow-hidden"
        >
          <div
            class="p-8 text-center"
            :class="[
              result.passed
                ? 'bg-gradient-to-br from-green-50 to-green-100 dark:from-green-900/20 dark:to-green-800/20'
                : 'bg-gradient-to-br from-red-50 to-red-100 dark:from-red-900/20 dark:to-red-800/20',
            ]"
          >
            <div class="flex justify-center mb-6">
              <div
                class="w-32 h-32 rounded-full flex items-center justify-center"
                :class="[result.passed ? 'bg-green-500 dark:bg-green-600' : 'bg-red-500 dark:bg-red-600']"
              >
                <svg v-if="result.passed" class="w-16 h-16 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <svg v-else class="w-16 h-16 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </div>
            </div>

            <h2
              class="text-3xl font-bold mb-2"
              :class="[result.passed ? 'text-green-700 dark:text-green-400' : 'text-red-700 dark:text-red-400']"
            >
              {{ result.passed ? t('exam.passed_title') : t('exam.failed_title') }}
            </h2>

            <p class="text-lg text-zinc-700 dark:text-zinc-300 mb-6">
              {{ result.passed ? t('exam.passed_subtitle') : t('exam.failed_subtitle') }}
            </p>

            <div class="inline-flex items-baseline gap-2">
              <span class="text-6xl font-bold text-zinc-900 dark:text-white">{{ result.score }}</span>
              <span class="text-3xl font-semibold text-zinc-600 dark:text-zinc-400"> / 100 </span>
            </div>

            <p v-if="result.passingScore" class="text-sm text-zinc-600 dark:text-zinc-400 mt-2">
              {{ t('exam.min_score') }} {{ result.passingScore }}%
            </p>
          </div>

          <div class="p-8">
            <div v-if="result.totalQuestions" class="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
              <div class="text-center p-4 bg-zinc-50 dark:bg-zinc-900 rounded-lg">
                <div class="text-2xl font-bold text-zinc-900 dark:text-white mb-1">{{ result.score }}%</div>
                <div class="text-sm text-zinc-600 dark:text-zinc-400">{{ t('exam.correct_answers') }}</div>
              </div>

              <div class="text-center p-4 bg-zinc-50 dark:bg-zinc-900 rounded-lg">
                <div class="text-2xl font-bold text-zinc-900 dark:text-white mb-1">{{ result.totalQuestions }}</div>
                <div class="text-sm text-zinc-600 dark:text-zinc-400">{{ t('exam.total_questions') }}</div>
              </div>
            </div>

            <CertificateMock
              v-if="result.passed && !result.isNodeExam"
              class="mb-6"
              :student-name="authStore.user?.name || ''"
              :course-name="result.courseName || result.examName"
              :score="result.score"
            />

            <div
              v-if="!result.passed"
              class="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg p-4 mb-6"
            >
              <div class="flex gap-3">
                <svg class="w-5 h-5 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
                <div>
                  <h3 class="font-semibold text-amber-800 dark:text-amber-400 mb-1">
                    {{ warningTitle }}
                  </h3>
                  <p class="text-sm text-amber-700 dark:text-amber-300">
                    {{ warningBody }}
                  </p>
                </div>
              </div>
            </div>

            <div class="flex flex-col sm:flex-row gap-3 justify-center">
              <button
                @click="handleBack"
                class="px-6 py-3 bg-red-600 hover:bg-red-700 text-white font-semibold rounded-lg transition-colors flex items-center justify-center gap-2"
              >
                <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
                </svg>
                {{ t('exam.back_to_course') }}
              </button>
            </div>
          </div>
        </div>
      </div>
    </template>
  </div>
</template>

<script setup>
import { computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { LoadingSpinner } from '@/components/feedback'
import { ExamHeader } from '@/components/headers'
import { CertificateMock } from '@/components/common'
import { useAuthStore } from '@/stores/auth.store'
import { useExamResult } from '@/composables/useExamResult'

const { t } = useI18n()
const authStore = useAuthStore()
const route = useRoute()
const router = useRouter()

const { isLoading, result, loadResult } = useExamResult({ route, router })

const handleBack = () =>
  router.push({ name: 'my-course-details', params: { id: route.params.courseId } })

// Prova de módulo não tem limite de tentativas a exibir; a final avisa quando as tentativas acabam.
const attemptsExhausted = computed(
  () => !result.value?.isNodeExam && result.value?.maxAttempts && result.value?.attemptNumber >= result.value.maxAttempts,
)
const warningTitle = computed(() =>
  attemptsExhausted.value ? t('exam.final_exam_warning_title') : t('exam.retry_title'),
)
const warningBody = computed(() =>
  attemptsExhausted.value ? t('exam.final_exam_warning_body') : t('exam.retry_body'),
)

onMounted(loadResult)
</script>
