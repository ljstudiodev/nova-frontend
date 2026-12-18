<template>
  <div class="h-[calc(100%+1.5rem)] flex flex-col" data-testid="wizard-root">
    <!-- Altura cheia (meta da rota): sem rolagem da página; só o miolo rola, e só se o passo for longo. -->
    <!-- Hero compacto: mesma faixa das telas de administração, só mais baixa. -->
    <PageHeader
      compact
      class="flex-shrink-0"
      :title="t('course_wizard.title')"
      :show-button="false"
    >
      <template #back>
        <router-link
          v-if="currentStep === 1"
          to="/admin/courses"
          class="back-link group"
          data-testid="wizard-cancel"
        >
          <svg
            class="w-4 h-4 transition-transform group-hover:-translate-x-1"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              d="M10 19l-7-7m0 0l7-7m-7 7h18"
            />
          </svg>
          <span>{{ t('course_wizard.btn_cancel') }}</span>
        </router-link>
        <button
          v-else
          type="button"
          :disabled="isCreatingNode"
          class="back-link group"
          data-testid="wizard-back"
          @click="goBack"
        >
          <svg
            class="w-4 h-4 transition-transform group-hover:-translate-x-1"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              d="M10 19l-7-7m0 0l7-7m-7 7h18"
            />
          </svg>
          <span>{{ t('course_wizard.btn_back') }}</span>
        </button>
      </template>
    </PageHeader>

    <div class="flex-1 min-h-0 overflow-y-auto" data-testid="wizard-body">
      <div class="max-w-4xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-8 md:pt-10 pb-10">
        <WizardStepper
          class="mb-10"
          :steps="stepperSteps"
          :current="currentStep"
          :disabled="isSaving || isCreatingNode"
          :optional-label="t('course_wizard.step_optional')"
          @select="goToStep"
        />

        <div v-if="isLoadingCourse" class="flex justify-center py-20">
          <LoadingSpinner />
        </div>

        <div v-else-if="loadError" class="flex flex-col items-center gap-4 py-20 text-center">
          <p class="text-sm text-zinc-500 dark:text-zinc-400">
            {{ t('course_wizard.load_error') }}
          </p>
          <button
            type="button"
            class="next-button"
            data-testid="wizard-retry"
            @click="loadExistingCourse"
          >
            {{ t('course_wizard.btn_retry') }}
          </button>
        </div>

        <template v-else>
          <ApiErrorAlert :error="apiError" class="mb-6" @dismiss="clearError" />

          <Transition name="step" mode="out-in">
            <!-- ── Etapa 1: Informações ─────────────────────────────────── -->
            <!-- Capa à esquerda, com a altura dos campos ao lado (mesma composição da edição). -->
            <!-- O topo mantém o espaço que o antigo título ocupava (1,856rem de texto + 2rem de intervalo):
               o resto da etapa fica na mesma altura de antes. -->
            <div v-if="currentStep === 1" key="step-1" class="pt-[3.856rem]">
              <div
                class="grid grid-cols-1 md:grid-cols-[var(--cover-w)_minmax(0,1fr)] gap-6 items-start"
                :style="coverVars"
              >
                <div>
                  <div class="aspect-video md:aspect-auto md:h-[var(--cover-h)]">
                    <CourseImageField
                      hide-label
                      fill
                      :url="courseImage.displayUrl.value"
                      :error-key="courseImage.errorKey.value"
                      :warning-key="courseImage.warningKey.value"
                      :uploading="courseImage.uploading.value"
                      :disabled="isSaving"
                      @select="courseImage.select"
                      @clear="courseImage.clear"
                    />
                  </div>
                  <p v-if="errors.thumbnail" class="mt-2 text-sm text-red-600 dark:text-red-400">
                    {{ errors.thumbnail }}
                  </p>
                </div>

                <div class="space-y-5">
                  <FormInput
                    id="name"
                    v-model="form.name"
                    :label="t('course_wizard.field_name')"
                    :placeholder="t('course_wizard.field_name_placeholder')"
                    :icon="formIcons.pencil"
                    :error="errors.name"
                    required
                  />

                  <div class="grid grid-cols-1 gap-5" :class="isTrainer ? '' : 'md:grid-cols-2'">
                    <FormSelect
                      id="training_id"
                      v-model="form.training_id"
                      :options="trainingsList"
                      :label="t('course_wizard.field_training')"
                      :placeholder="t('course_wizard.field_select')"
                      :icon="formIcons.tag"
                      value-key="id"
                      label-key="name"
                      searchable
                      required
                      :error="errors.training_id"
                    />

                    <FormSelect
                      v-if="!isTrainer"
                      id="instructor_id"
                      v-model="form.instructor_id"
                      :options="instructorsList"
                      :label="t('course_wizard.field_instructor')"
                      :placeholder="t('course_wizard.field_instructor_placeholder')"
                      :icon="formIcons.user"
                      value-key="id"
                      label-key="name"
                      searchable
                      required
                      :error="errors.instructor_id"
                    />
                  </div>

                  <!-- Caso específico (a maioria dos cursos não tem pré-requisito): fica discreto, com pouca opacidade,
                   e só ganha destaque ao passar o mouse, ao focar ou quando já tem um valor. -->
                  <div
                    v-if="hasDependencyRow"
                    class="dependency-field"
                    :class="{ 'dependency-field--quiet': !form.course_dependency_id }"
                    data-testid="dependency-field"
                  >
                    <FormSelect
                      id="course_dependency_id"
                      v-model="form.course_dependency_id"
                      :options="dependencyOptions"
                      :label="t('course_wizard.field_dependency')"
                      :placeholder="t('course_wizard.field_dependency_none')"
                      :empty-label="t('course_wizard.field_dependency_none')"
                      :icon="formIcons.link"
                      value-key="id"
                      label-key="name"
                      searchable
                    />
                  </div>
                </div>
              </div>
            </div>

            <!-- ── Etapa 2: Conteúdo (módulos e prova final, os dois opcionais) ───── -->
            <div v-else-if="currentStep === 2" key="step-2" data-testid="content-step">
              <!-- Ainda sem módulo: uma pergunta com duas saídas claras (criar agora ou pular). -->
              <section v-if="!showContent" class="start-card" data-testid="content-start">
                <h2 class="start-card__title">{{ t('course_wizard.content_title') }}</h2>
                <p class="start-card__hint">{{ t('course_wizard.content_hint') }}</p>
                <div class="start-card__actions">
                  <button
                    type="button"
                    class="next-button"
                    data-testid="content-add-first"
                    @click="startFirstModule"
                  >
                    <Plus class="w-4 h-4" :stroke-width="2.5" />
                    {{ t('course_wizard.content_add_first') }}
                  </button>
                </div>
                <p
                  v-if="contentError"
                  class="start-card__error"
                  role="alert"
                  data-testid="content-error"
                >
                  {{ contentError }}
                </p>
              </section>

              <!-- Com módulo (ou criando o primeiro): a lista de módulos e, embaixo, a prova final. -->
              <div v-else class="space-y-10" data-testid="content-full">
                <section>
                  <h2 class="section-label mb-3">{{ t('course_wizard.section_modules') }}</h2>
                  <CourseNodesTab
                    ref="nodesTab"
                    v-model:nodes="nodes"
                    :course-id="courseId"
                    @update:creating="isCreatingNode = $event"
                    @node-saved="handleNodeSaved"
                  />
                </section>

                <CourseExamSummaryCard
                  :course-id="courseId"
                  optional
                  :optional-label="t('course_wizard.step_optional')"
                />
              </div>
            </div>

            <!-- ── Etapa 3: Preço — só o valor, grande; cada dígito digitado chega com força ── -->
            <div v-else key="step-3" class="price-step" data-testid="price-step">
              <div class="price-intro" data-testid="price-intro">
                <h2 class="start-card__title">{{ t('course_wizard.price_title') }}</h2>
                <p class="start-card__hint">{{ t('course_wizard.price_hint') }}</p>
              </div>
              <!-- A máscara escreve direto no campo; o evento de digitação sobe do campo interno. -->
              <ImpactPriceInput
                id="price"
                ref="priceField"
                :model-value="priceDisplay"
                :label="t('course_wizard.field_price')"
                :error="errors.price"
                @input="onPriceInput"
                @focusout="onPriceBlur"
                @enter="handlePriceSubmit"
              />
              <span v-if="isFree" class="price-free" data-testid="price-free">
                {{ t('course_wizard.price_free') }}
              </span>
            </div>
          </Transition>
        </template>
      </div>
    </div>

    <!-- Barra de ações: fica sempre à mão, colada no fim da tela (a página não rola). -->
    <div v-if="!isLoadingCourse && !loadError" class="action-bar" data-testid="wizard-actions">
      <div
        class="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-between gap-3"
      >
        <button
          v-if="(currentStep === 2 && nodes.length === 0) || (currentStep === 3 && !priceDisplay)"
          type="button"
          :disabled="isCreatingNode || isSaving"
          class="skip-button"
          data-testid="wizard-skip"
          @click="currentStep === 3 ? finish() : skipContent()"
        >
          {{ t('course_wizard.btn_skip') }}
        </button>
        <span v-else />

        <button
          v-if="currentStep === 1"
          type="button"
          :disabled="isSaving"
          class="next-button"
          data-testid="wizard-primary"
          @click="handleInfoSubmit"
        >
          {{ isSaving ? t('course_wizard.btn_saving') : t('course_wizard.btn_create_continue') }}
        </button>
        <button
          v-else-if="currentStep < totalSteps"
          type="button"
          :disabled="isCreatingNode"
          :title="isCreatingNode ? t('course_wizard.creating_module_hint') : undefined"
          class="next-button"
          data-testid="wizard-primary"
          @click="goNext"
        >
          {{ t('course_wizard.btn_continue') }}
        </button>
        <button
          v-else
          type="button"
          :disabled="isSaving"
          class="next-button"
          data-testid="wizard-primary"
          @click="handlePriceSubmit"
        >
          {{ isSaving ? t('course_wizard.btn_saving') : t('course_wizard.btn_finish') }}
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, nextTick, onMounted, provide, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Plus } from 'lucide-vue-next'
import { useI18n } from 'vue-i18n'
import { useCourseStore } from '@/stores/course.store'
import { useTenantColors } from '@/composables/useTenantColors'
import { useCurrencyInput } from '@/composables/useCurrencyInput'
import { useApiError } from '@/composables/useApiError'
import { useCourseWizard } from '@/composables/useCourseWizard'
import { useCourseImage } from '@/composables/useCourseImage'
import { provideFormFieldStyle } from '@/composables/useFormFieldStyle'
import CourseImageField from '@/components/courses/CourseImageField.vue'
import { WizardStepper } from '@/components/common'
import { FormInput, FormSelect, ImpactPriceInput } from '@/components/forms'
import { PageHeader } from '@/components/headers'
import { ApiErrorAlert, LoadingSpinner } from '@/components/feedback'
import { CourseExamSummaryCard, CourseNodesTab } from '@/components/admin'
import { formIcons } from '@/config/formIcons'

const { t } = useI18n()
const route = useRoute()
const router = useRouter()
const courseStore = useCourseStore()
const { primaryColor } = useTenantColors()
const isCreatingNode = ref(false)

// Campos flutuantes e chapados, como nos modais de cadastro, sobre o fundo da página.
provideFormFieldStyle({ floating: true, flat: true })

const priceInput = useCurrencyInput(0)
const { apiError, parseError, clearError } = useApiError()
const courseImage = useCourseImage()
// As aulas (etapa do currículo) usam a capa do curso como opção de thumbnail.
provide('courseCoverUrl', courseImage.displayUrl)

const {
  isTrainer,
  totalSteps,
  currentStep,
  courseId,
  isLoadingCourse,
  loadError,
  isSaving,
  form,
  errors,
  nodes,
  dependencyOptions,
  loadDependencyOptions,
  submitInfoStep,
  loadExistingCourse,
  handleNodeSaved,
  submitPriceStep,
  goToStep,
  goBack,
  goNext,
  skipContent,
  finish,
  contentError,
  clearContentError,
} = useCourseWizard({ courseStore, router, route, t, parseError, courseImage })

const steps = [
  { key: 'info', titleKey: 'course_wizard.step_1_title' },
  { key: 'content', titleKey: 'course_wizard.step_2_title', optional: true },
  { key: 'price', titleKey: 'course_wizard.step_3_title', optional: true },
]

const stepperSteps = computed(() =>
  steps.map((step) => ({ key: step.key, label: t(step.titleKey), optional: !!step.optional })),
)

const trainingsList = computed(() => courseStore.trainingsList)
const instructorsList = computed(() => courseStore.instructorsList)

// ── Capa com a altura dos campos ──────────────────────────────────────────
// Cada campo tem 52px e o espaço entre eles 20px; a capa (16:9) acompanha quantas linhas há.
const FIELD_HEIGHT = 52
const FIELD_GAP = 20
const hasDependencyRow = computed(() => dependencyOptions.value.length > 0)
const fieldRows = computed(() => 2 + (hasDependencyRow.value ? 1 : 0))
const coverVars = computed(() => {
  const height = fieldRows.value * FIELD_HEIGHT + (fieldRows.value - 1) * FIELD_GAP
  return { '--cover-h': `${height}px`, '--cover-w': `${Math.round((height * 16) / 9)}px` }
})

// ── Etapa de conteúdo ─────────────────────────────────────────────────────
// Sem módulos, a etapa começa como uma pergunta (criar o primeiro agora ou pular). Assim que há
// módulo, ou o primeiro está sendo criado, aparecem a lista de módulos e a prova final.
const nodesTab = ref(null)
const wantsFirstModule = ref(false)
const showContent = computed(
  () => nodes.value.length > 0 || isCreatingNode.value || wantsFirstModule.value,
)

const startFirstModule = async () => {
  clearContentError()
  wantsFirstModule.value = true
  await nextTick()
  nodesTab.value?.startCreate()
}

// Cancelou a criação do primeiro módulo e continua sem nenhum: volta para a pergunta.
watch(isCreatingNode, (creating) => {
  if (!creating && nodes.value.length === 0) wantsFirstModule.value = false
})

// ── Máscara de preço ──────────────────────────────────────────────────────
const priceDisplay = ref('')

const onPriceInput = (event) => {
  priceInput.handleInput(event)
  priceDisplay.value = event.target.value
}

const onPriceBlur = (event) => {
  priceInput.handleBlur(event)
  priceDisplay.value = event.target.value
}

const isFree = computed(() => priceInput.numericValue.value === 0)

// ── Foco no preço ─────────────────────────────────────────────────────────
// Ao chegar na etapa final o campo já está pronto para digitar.
const priceField = ref(null)
watch([currentStep, isLoadingCourse], async ([step, loading]) => {
  if (step !== totalSteps || loading) return
  await nextTick()
  priceField.value?.focus()
})

const handleInfoSubmit = async () => {
  await submitInfoStep()
}

const handlePriceSubmit = async () => {
  await submitPriceStep(priceInput.numericValue.value)
}

onMounted(async () => {
  const tasks = [courseStore.fetchTrainings(), loadDependencyOptions()]
  if (!isTrainer.value) {
    tasks.push(courseStore.fetchInstructors())
  }
  // allSettled, não all: essas três são dados auxiliares pros dropdowns —
  // uma delas falhando (ex.: lista de instrutores) não pode impedir o passo
  // seguinte de rodar. Com Promise.all, uma única rejeição aqui abortava
  // silenciosamente o restante do onMounted, pulando loadExistingCourse()
  // por completo: ao dar F5 numa etapa >1, a página caía na etapa 1 com o
  // formulário vazio, mesmo com courseId correto na URL.
  await Promise.allSettled(tasks)

  if (courseId.value) {
    await loadExistingCourse()
    priceInput.setValue(form.value.price)
    priceDisplay.value = priceInput.getDisplayValue()
  } else {
    await nextTick()
    document.getElementById('name')?.focus()
  }
})
</script>

<style scoped>
/* Voltar/Cancelar no hero, à esquerda, sobre a cor do tenant. */
.back-link {
  display: inline-flex;
  align-items: center;
  gap: 0.375rem;
  margin-bottom: 0.25rem;
  font-size: 0.875rem;
  font-weight: 500;
  color: rgb(255 255 255 / 0.8);
  transition: color 0.2s;
}
.back-link:hover:not(:disabled) {
  color: white;
}
.back-link:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.next-button {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.625rem 1.5rem;
  background-color: v-bind('primaryColor');
  color: white;
  font-size: 0.875rem;
  font-weight: 600;
  border-radius: 0.5rem;
  box-shadow: 0 4px 6px -1px rgb(0 0 0 / 0.15);
  transition: all 0.2s;
}
.next-button:hover:not(:disabled) {
  filter: brightness(0.92);
  transform: translateY(-1px);
}
.next-button:focus-visible {
  outline: none;
  box-shadow:
    0 0 0 2px white,
    0 0 0 4px v-bind('primaryColor');
}
.next-button:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.skip-button {
  padding: 0.5rem 1rem;
  font-size: 0.875rem;
  font-weight: 500;
  color: rgb(82, 82, 91);
  border-radius: 0.5rem;
  transition: all 0.15s;
}
.skip-button:hover:not(:disabled) {
  color: rgb(24, 24, 27);
  background-color: rgb(244, 244, 245);
}
.dark .skip-button {
  color: rgb(212, 212, 216);
}
.dark .skip-button:hover:not(:disabled) {
  color: white;
  background-color: rgb(63, 63, 70);
}
.skip-button:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

/* Barra fixa: acompanha a rolagem e, no fim da página, para logo acima do rodapé. */
.action-bar {
  position: relative;
  flex-shrink: 0;
  z-index: 30;
  width: 100vw;
  margin-left: calc(50% - 50vw);
  background-color: rgb(255 255 255 / 0.9);
  backdrop-filter: blur(8px);
  border-top: 1px solid rgb(228, 228, 231);
  box-shadow: 0 -4px 12px rgb(0 0 0 / 0.06);
}
.dark .action-bar {
  background-color: rgb(39 39 42 / 0.9);
  border-top-color: rgb(63, 63, 70);
}

.section-label {
  font-size: 0.75rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: rgb(161, 161, 170);
}

/* Pré-requisito: opcional e específico, então fica em segundo plano até alguém interagir. */
.dependency-field {
  transition: opacity 0.2s;
}
.dependency-field--quiet {
  opacity: 0.5;
}
.dependency-field--quiet:hover,
.dependency-field--quiet:focus-within {
  opacity: 1;
}

/* Pergunta da etapa de conteúdo: centralizada, com o "Opcional" bem à vista e duas saídas. */
.start-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  max-width: 34rem;
  margin: 0 auto;
  padding: 2.5rem 1.5rem 1rem;
  text-align: center;
}
.start-card__title {
  font-size: 1.5rem;
  font-weight: 700;
  line-height: 1.25;
  letter-spacing: -0.01em;
  color: rgb(24, 24, 27);
}
.dark .start-card__title {
  color: white;
}
.start-card__hint {
  margin-top: 0.75rem;
  max-width: 28rem;
  font-size: 0.9375rem;
  line-height: 1.6;
  color: rgb(113, 113, 122);
}
.dark .start-card__hint {
  color: rgb(161, 161, 170);
}
.start-card__actions {
  margin-top: 2rem;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: 0.75rem;
}
.start-card__error {
  margin-top: 1.25rem;
  max-width: 26rem;
  font-size: 0.875rem;
  line-height: 1.5;
  color: rgb(220, 38, 38);
}
.dark .start-card__error {
  color: rgb(252, 165, 165);
}

/* Etapa de preço: só o valor, centralizado na área disponível. */
.price-step {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 1.25rem;
  min-height: 18rem;
  padding: 1rem 0;
}
.price-intro {
  display: flex;
  flex-direction: column;
  align-items: center;
  margin-bottom: 1.5rem;
  text-align: center;
}
.price-free {
  padding: 0.25rem 0.875rem;
  font-size: 0.8125rem;
  font-weight: 600;
  border-radius: 9999px;
  background-color: rgb(220 252 231);
  color: rgb(21 128 61);
}
.dark .price-free {
  background-color: rgb(20 83 45 / 0.4);
  color: rgb(134 239 172);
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
