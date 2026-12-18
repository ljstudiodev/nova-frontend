<template>
  <div class="min-h-screen py-8 px-4 sm:px-6 lg:px-8">
    <div class="max-w-3xl mx-auto">
      <div class="bg-white dark:bg-zinc-750 rounded-lg shadow-md dark:shadow-xl dark:shadow-black/25 border border-zinc-200 dark:border-zinc-600 p-6 sm:p-8">
        <div class="mb-8">
          <router-link
            v-if="currentStep === 1"
            :to="isEditMode && trailId ? { name: 'trails-view', params: { id: trailId } } : { name: 'trails' }"
            class="back-link inline-flex items-center gap-2 transition-colors mb-6 group"
            data-testid="cancel-link"
            @click="clearDraft"
          >
            <svg class="w-5 h-5 transition-transform group-hover:-translate-x-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
            <span class="text-sm font-medium">{{ t('trail_wizard.btn_cancel') }}</span>
          </router-link>
          <button
            v-else
            type="button"
            @click="goBack"
            class="back-link inline-flex items-center gap-2 transition-colors mb-6 group"
            data-testid="back-btn"
          >
            <svg class="w-5 h-5 transition-transform group-hover:-translate-x-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
            <span class="text-sm font-medium">{{ t('trail_wizard.btn_back') }}</span>
          </button>

          <h1 class="text-2xl font-semibold text-zinc-900 dark:text-zinc-100">
            {{ isEditMode ? t('trail_wizard.title_edit') : t('trail_wizard.title_create') }}
          </h1>
        </div>

        <!-- ── Stepper ───────────────────────────────────────────────────── -->
        <!-- A linha fica entre os CENTROS do primeiro e do último círculo: cada círculo é centralizado
             numa coluna de largura 100/steps.length%, então o centro do primeiro fica a
             (50/steps.length)% da esquerda, não em 0%. -->
        <div class="relative mb-10">
          <div
            class="absolute top-4 h-0.5 bg-zinc-200 dark:bg-zinc-700"
            :style="{ left: lineInset, right: lineInset }"
          />
          <div
            class="absolute top-4 h-0.5 transition-all duration-300"
            :style="{ left: lineInset, width: progressWidth, backgroundColor: primaryColor }"
          />
          <div class="relative flex justify-between">
            <div
              v-for="(stepDef, idx) in steps"
              :key="stepDef.key"
              class="flex flex-col items-center gap-2"
              :style="{ width: `${100 / steps.length}%` }"
            >
              <div
                class="step-circle w-8 h-8 rounded-full flex items-center justify-center text-sm font-semibold transition-colors"
                :class="circleClass(idx + 1)"
                :style="circleStyle(idx + 1)"
              >
                <svg v-if="idx + 1 < currentStep" class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="3" d="M5 13l4 4L19 7" />
                </svg>
                <span v-else>{{ idx + 1 }}</span>
              </div>
              <span
                class="text-xs font-medium text-center hidden sm:block"
                :class="idx + 1 === currentStep ? 'text-zinc-900 dark:text-zinc-100' : 'text-zinc-400 dark:text-zinc-500'"
              >
                {{ t(stepDef.titleKey) }}
              </span>
            </div>
          </div>
        </div>

        <div v-if="isLoadingTrail" class="flex justify-center py-20">
          <LoadingSpinner />
        </div>

        <div v-else-if="loadError" class="flex flex-col items-center gap-4 py-20 text-center" data-testid="load-error">
          <p class="text-sm text-zinc-500 dark:text-zinc-400">{{ t('trail_wizard.load_error') }}</p>
          <button
            type="button"
            @click="retryLoad"
            class="next-button px-5 py-2.5 text-sm font-medium text-white rounded-lg transition"
          >
            {{ t('trail_wizard.btn_retry') }}
          </button>
        </div>

        <template v-else>
          <div class="mb-6">
            <h2 class="text-lg font-bold text-zinc-900 dark:text-white">{{ t(steps[currentStep - 1].titleKey) }}</h2>
            <p class="text-sm text-zinc-500 dark:text-zinc-400 mt-1">
              {{ t(steps[currentStep - 1].subtitleKey) }}
            </p>
          </div>

          <div
            v-if="draftRestored"
            class="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200"
            data-testid="draft-notice"
          >
            <span>{{ t('trail_wizard.draft_restored') }}</span>
            <button
              type="button"
              class="font-medium underline underline-offset-2 hover:no-underline"
              data-testid="draft-discard"
              @click="discardDraft"
            >
              {{ t('trail_wizard.draft_discard') }}
            </button>
          </div>

          <ApiErrorAlert :error="apiError" @dismiss="clearError" />

          <Transition name="step" mode="out-in">
            <!-- ── Etapa 1: Informações ─────────────────────────────────── -->
            <div v-if="currentStep === 1" key="step-1" class="space-y-5">
              <div>
                <label for="name" class="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2">
                  {{ t('trail_wizard.field_name') }} <span class="text-red-600">*</span>
                </label>
                <input
                  id="name"
                  ref="nameInput"
                  v-model="form.name"
                  type="text"
                  maxlength="255"
                  :placeholder="t('trail_wizard.field_name_placeholder')"
                  class="w-full px-4 py-2.5 bg-white dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-600 rounded-lg text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 focus:outline-none focus:ring-2 focus:ring-zinc-900 dark:focus:ring-zinc-100 focus:border-transparent transition"
                  :class="{ 'border-red-600 ring-2 ring-red-600 dark:border-red-500 dark:ring-red-500': errors.name }"
                  @keyup.enter="handleContinue"
                />
                <p v-if="!errors.name" class="mt-1.5 text-xs text-zinc-500 dark:text-zinc-400">
                  {{ t('trail_wizard.field_name_hint') }}
                </p>
                <p v-else class="mt-1.5 text-sm text-red-600 dark:text-red-400" data-testid="name-error">
                  {{ errors.name }}
                </p>
              </div>
            </div>

            <!-- ── Etapa 2: Cursos ──────────────────────────────────────── -->
            <div v-else-if="currentStep === 2" key="step-2">
              <TrailCoursesList
                v-model:selected-courses="selectedCourses"
                :available-courses="availableCourses"
              />
              <p v-if="errors.courses" class="mt-3 text-sm text-red-600 dark:text-red-400" data-testid="courses-error">
                {{ errors.courses }}
              </p>
            </div>

            <!-- ── Etapa 3: Revisão ─────────────────────────────────────── -->
            <div v-else key="step-3" class="space-y-6">
              <dl class="space-y-4">
                <div>
                  <dt class="text-xs font-medium uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
                    {{ t('trail_wizard.review_name') }}
                  </dt>
                  <dd class="mt-1 text-base font-semibold text-zinc-900 dark:text-zinc-100" data-testid="review-name">
                    {{ form.name }}
                  </dd>
                </div>
                <div>
                  <dt class="text-xs font-medium uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
                    {{ t('trail_wizard.review_courses') }}
                  </dt>
                  <dd class="mt-2">
                    <ol v-if="selectedCourses.length" class="space-y-2" data-testid="review-courses">
                      <li
                        v-for="(course, index) in selectedCourses"
                        :key="course.id"
                        class="flex items-center gap-3 rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm text-zinc-900 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                      >
                        <span class="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-zinc-200 text-xs font-semibold text-zinc-700 dark:bg-zinc-700 dark:text-zinc-200">
                          {{ index + 1 }}
                        </span>
                        <span class="truncate">{{ course.name }}</span>
                      </li>
                    </ol>
                    <p v-else class="text-sm text-zinc-500 dark:text-zinc-400">
                      {{ t('trail_wizard.review_courses_empty') }}
                    </p>
                  </dd>
                </div>
              </dl>

              <div class="rounded-lg border border-zinc-200 p-4 dark:border-zinc-700">
                <div class="flex items-center justify-between gap-4">
                  <div>
                    <p class="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                      {{ t('trail_wizard.visibility_title') }}
                    </p>
                    <p class="mt-1 text-xs text-zinc-500 dark:text-zinc-400" data-testid="visibility-hint">
                      {{ isAdminLike && form.is_public ? t('trail_wizard.visibility_public_hint') : t('trail_wizard.visibility_private_hint') }}
                    </p>
                  </div>
                  <ToggleSwitch v-if="isAdminLike" v-model="form.is_public" :aria-label="t('trail_wizard.visibility_public')" />
                </div>
              </div>
            </div>
          </Transition>

          <!-- ── Rodapé de navegação ──────────────────────────────────── -->
          <!-- Voltar já vive no link do topo (vira "Voltar" a partir da etapa 2). -->
          <div class="flex items-center justify-end gap-3 pt-8 mt-8 border-t border-zinc-200 dark:border-zinc-700">
            <button
              type="button"
              :disabled="isSaving"
              @click="handleContinue"
              class="next-button px-5 py-2.5 text-sm font-medium text-white rounded-lg transition disabled:opacity-50 disabled:cursor-not-allowed"
              data-testid="continue-btn"
            >
              {{ continueLabel }}
            </button>
          </div>
        </template>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { useTrailStore } from '@/stores/trail.store'
import { useUserCoursesStore } from '@/stores/userCourses.store'
import { useAuthStore } from '@/stores/auth.store'
import courseService from '@/services/course.service'
import { useTenantColors } from '@/composables/useTenantColors'
import { useApiError } from '@/composables/useApiError'
import { useMyCourses } from '@/composables/useMyCourses'
import { useTrailWizard } from '@/composables/useTrailWizard'
import { ToggleSwitch } from '@/components/common'
import { ApiErrorAlert, LoadingSpinner } from '@/components/feedback'
import { TrailCoursesList } from '@/components/admin'

const { t } = useI18n()
const route = useRoute()
const router = useRouter()
const trailStore = useTrailStore()
const userCoursesStore = useUserCoursesStore()
const authStore = useAuthStore()
const { primaryColor } = useTenantColors()
const nameInput = ref(null)

const { apiError, parseError, clearError } = useApiError()
const { loadCourses: loadMyCourses } = useMyCourses({ userCoursesStore, authStore, t })

const {
  isAdminLike,
  isEditMode,
  totalSteps,
  currentStep,
  trailId,
  isLoadingTrail,
  loadError,
  isSaving,
  form,
  errors,
  selectedCourses,
  availableCourses,
  loadAvailableCourses,
  submitInfoStep,
  submitCoursesStep,
  submitFinishStep,
  loadExistingTrail,
  draftRestored,
  restoreDraft,
  discardDraft,
  clearDraft,
  goBack,
} = useTrailWizard({
  trailStore,
  courseService,
  userCoursesStore,
  loadMyCourses,
  authStore,
  router,
  route,
  t,
  parseError,
  clearError,
})

const steps = [
  { key: 'info', titleKey: 'trail_wizard.step_1_title', subtitleKey: 'trail_wizard.step_1_subtitle' },
  { key: 'courses', titleKey: 'trail_wizard.step_2_title', subtitleKey: 'trail_wizard.step_2_subtitle' },
  { key: 'review', titleKey: 'trail_wizard.step_3_title', subtitleKey: 'trail_wizard.step_3_subtitle' },
]

// Cada círculo fica centralizado numa coluna de 100/steps.length% de largura,
// então seu centro está a (50/steps.length)% da borda — não em 0%/100%.
const lineInsetPercent = 50 / steps.length
const lineInset = `${lineInsetPercent}%`
const lineSpanPercent = 100 - 2 * lineInsetPercent

const progressWidth = computed(
  () => `${(lineSpanPercent * (currentStep.value - 1)) / (steps.length - 1)}%`,
)

const circleClass = (step) => {
  if (step <= currentStep.value) return 'text-white'
  return 'bg-zinc-200 dark:bg-zinc-700 text-zinc-500 dark:text-zinc-400'
}

const circleStyle = (step) => (step <= currentStep.value ? { backgroundColor: primaryColor.value } : {})

const continueLabel = computed(() => {
  if (isSaving.value) return t('trail_wizard.btn_saving')
  if (currentStep.value < totalSteps) return t('trail_wizard.btn_continue')
  return isEditMode.value ? t('trail_wizard.btn_save') : t('trail_wizard.btn_finish')
})

const handleContinue = async () => {
  if (isSaving.value) return
  if (currentStep.value === 1) await submitInfoStep()
  else if (currentStep.value === 2) await submitCoursesStep()
  else await submitFinishStep()
}

const retryLoad = async () => {
  await loadExistingTrail()
}

onMounted(async () => {
  // allSettled dentro do composable: os cursos disponíveis são dado auxiliar e não podem impedir
  // o carregamento da trilha existente (F5 numa etapa > 1 caía no formulário vazio com Promise.all).
  await loadAvailableCourses()

  if (trailId.value) {
    await loadExistingTrail()
  } else {
    // Rascunho guardado (F5, ou saiu e voltou na mesma aba): retoma de onde parou.
    restoreDraft()
    nameInput.value?.focus()
  }
})
</script>

<style scoped>
.back-link {
  color: v-bind('primaryColor');
}

.back-link:hover {
  filter: brightness(0.9);
}

.dark .back-link {
  color: #a1a1aa;
}

.dark .back-link:hover {
  color: #f4f4f5;
}

.next-button {
  background-color: v-bind('primaryColor');
}

.next-button:hover:not(:disabled) {
  filter: brightness(0.9);
}

.dark .next-button {
  filter: brightness(0.9);
}

.step-enter-active,
.step-leave-active {
  transition: opacity 0.15s ease;
}

.step-enter-from,
.step-leave-to {
  opacity: 0;
}
</style>
