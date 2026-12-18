<template>
  <div class="min-h-screen flex flex-col -mb-6">
    <PageHeader
      :title="
        courseData.name || (courseId ? t('course_edit.title_edit') : t('course_edit.title_new'))
      "
      :subtitle="courseId && courseData.name ? t('course_edit.title_edit') : ''"
      :show-button="false"
    >
      <template v-if="courseId" #actions>
        <!-- o create recusa is_active, então só existe com o curso já salvo -->
        <div class="flex items-center gap-3">
          <button
            type="button"
            :disabled="isSaving || publishing"
            class="publish-button"
            data-testid="publish-toggle"
            @click="togglePublish"
          >
            <span v-if="!isPublished" class="rocket-slot">
              <Rocket class="rocket-icon w-4 h-4" :class="{ 'rocket-icon--busy': publishing }" />
            </span>
            {{ isPublished ? t('course_edit.btn_unpublish') : t('course_edit.btn_publish') }}
          </button>
        </div>
      </template>

      <template #back>
        <router-link
          to="/admin/courses"
          class="inline-flex items-center gap-2 mb-4 text-white/80 hover:text-white transition-colors group"
        >
          <svg
            class="w-5 h-5 transition-transform group-hover:-translate-x-1"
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
          <span class="text-sm font-medium">{{ t('course_edit.back') }}</span>
        </router-link>
      </template>
    </PageHeader>

    <div v-if="isLoading" class="flex justify-center items-center py-20">
      <LoadingSpinner />
    </div>

    <AlertBox
      v-else-if="loadError && !courseData.name"
      variant="error"
      :message="loadError"
      class="m-8"
    />

    <div v-else class="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-6 md:pt-8 pb-10">
      <AlertBox
        v-if="loadError"
        variant="error"
        :message="loadError"
        class="mb-6"
        @dismiss="loadError = null"
      />

      <div>
        <div class="space-y-8 min-w-0">
          <section>
            <div class="grid grid-cols-1 md:grid-cols-[320px_minmax(0,1fr)] gap-3 items-start">
              <div class="aspect-video md:aspect-auto md:h-[180px]">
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

              <div class="space-y-3">
                <FormInput
                  id="name"
                  v-model="courseData.name"
                  :label="t('course_edit.field_name')"
                  :placeholder="t('course_edit.field_name_placeholder')"
                  :icon="formIcons.pencil"
                  :error="errors.name"
                  required
                />

                <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <FormSelect
                    id="training"
                    v-model="courseData.training_id"
                    :options="trainingsList"
                    :label="t('course_edit.field_training')"
                    :placeholder="t('course_edit.field_training_placeholder')"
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
                    v-model="courseData.instructor_id"
                    :options="instructorsList"
                    :label="t('course_edit.field_instructor')"
                    :placeholder="t('course_edit.field_instructor_placeholder')"
                    :icon="formIcons.user"
                    value-key="id"
                    label-key="name"
                    searchable
                    required
                    :error="errors.instructor_id"
                  />
                </div>

                <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <!-- A máscara escreve direto no input; o evento sobe do campo interno. -->
                  <FormInput
                    id="price"
                    :model-value="priceDisplay"
                    :label="t('course_edit.field_price')"
                    placeholder="0,00"
                    :icon="formIcons.currency"
                    :error="errors.price"
                    required
                    @input="onPriceInput"
                    @focusout="onPriceBlur"
                  >
                    <template v-if="courseData.price === 0" #trailing>
                      <span
                        class="px-2 py-0.5 bg-green-100 dark:bg-green-900/40 text-green-700 dark:text-green-300 text-xs font-semibold rounded"
                      >
                        {{ t('course_edit.price_free') }}
                      </span>
                    </template>
                  </FormInput>

                  <FormSelect
                    id="dependency"
                    v-model="courseData.course_dependency_id"
                    :options="coursesList"
                    :label="t('course_edit.field_dependency')"
                    :placeholder="t('course_edit.field_dependency_none')"
                    :empty-label="t('course_edit.field_dependency_none')"
                    :icon="formIcons.link"
                    value-key="id"
                    label-key="name"
                    searchable
                  />
                </div>
              </div>
            </div>
          </section>

          <section v-if="courseId">
            <CourseNodesTab
              v-model:nodes="nodes"
              :course-id="courseId"
              @node-saved="handleNodeSaved"
              @open-lesson="openLesson"
            >
              <template #header>
                <div>
                  <h2 class="section-title flex items-center gap-2">
                    {{ t('course_edit.section_modules') }}
                    <span
                      class="px-2 py-0.5 text-[11px] normal-case tracking-normal rounded-full bg-zinc-200 dark:bg-zinc-700 text-zinc-600 dark:text-zinc-300"
                    >
                      {{ nodes.length }}
                    </span>
                  </h2>
                  <p class="section-hint">{{ t('course_edit.section_modules_hint') }}</p>
                </div>
              </template>
            </CourseNodesTab>
          </section>

          <div
            v-else
            class="flex items-start gap-3 bg-white dark:bg-zinc-800 rounded-md shadow-sm p-5"
          >
            <span
              class="flex-shrink-0 w-9 h-9 rounded-full flex items-center justify-center bg-zinc-100 dark:bg-zinc-700 text-zinc-500 dark:text-zinc-300"
            >
              <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="1.75"
                  d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
            </span>
            <div>
              <h3 class="text-sm font-semibold text-zinc-900 dark:text-white">
                {{ t('course_edit.save_first_title') }}
              </h3>
              <p class="text-sm text-zinc-500 dark:text-zinc-400 mt-0.5">
                {{ t('course_edit.save_first_message') }}
              </p>
            </div>
          </div>

          <CourseExamSummaryCard v-if="courseId" :course-id="courseId" />
        </div>
      </div>
    </div>

    <!-- Barra de ações fixa: o salvar fica sempre à mão, mesmo com muitos módulos -->
    <div
      v-if="!isLoading && !(loadError && !courseData.name)"
      class="sticky bottom-0 z-30 mt-auto pt-0 w-screen ml-[calc(50%-50vw)] bg-white/90 dark:bg-zinc-800/90 backdrop-blur border-t border-zinc-200 dark:border-zinc-700 shadow-[0_-4px_12px_rgba(0,0,0,0.06)]"
    >
      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-end gap-3">
        <router-link
          to="/admin/courses"
          class="px-4 py-2 text-sm font-medium text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-700 rounded-lg transition-colors"
        >
          {{ t('course_edit.back') }}
        </router-link>
        <button type="button" :disabled="isSaving" class="save-button" @click="saveCourse">
          <svg v-if="isSaving" class="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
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
          {{ isSaving ? t('course_edit.btn_saving') : t('course_edit.btn_save') }}
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch, provide } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { useTenantColors } from '@/composables/useTenantColors'
import { useCourseStore } from '@/stores/course.store'
import { useToast } from '@/composables/useToast'
import { useCourseEditor } from '@/composables/useCourseEditor'
import { useCourseImage } from '@/composables/useCourseImage'
import { provideFormFieldStyle } from '@/composables/useFormFieldStyle'
import CourseImageField from '@/components/courses/CourseImageField.vue'
import { useCurrencyInput } from '@/composables/useCurrencyInput'
import { LoadingSpinner, AlertBox } from '@/components/feedback'
import { PageHeader } from '@/components/headers'
import { CourseExamSummaryCard, CourseNodesTab } from '@/components/admin'
import { FormInput, FormSelect } from '@/components/forms'
import { formIcons } from '@/config/formIcons'
import { Rocket } from 'lucide-vue-next'

const { t } = useI18n()
const { primaryColor } = useTenantColors()

// Campos flutuantes e chapados, como nos modais de cadastro, sobre a superfície zinc-100.
provideFormFieldStyle({ floating: true, flat: true })

const route = useRoute()
const router = useRouter()
const courseStore = useCourseStore()
const toast = useToast()

const courseId = computed(() => route.params.id)
const courseImage = useCourseImage()
// As aulas (cartões dentro dos módulos) usam a capa do curso como opção de thumbnail.
provide('courseCoverUrl', courseImage.displayUrl)

const {
  courseData,
  errors,
  isLoading,
  isSaving,
  loadError,
  nodes,
  coursesList,
  isTrainer,
  loadCourse,
  save: saveCourse,
  setPublished,
  handleNodeSaved,
  openLesson,
} = useCourseEditor({ courseId, courseStore, router, toast, t, courseImage })

const trainingsList = computed(() => courseStore.trainingsList)
const instructorsList = computed(() => courseStore.instructorsList)

// ── Máscara de preço ───────────────────────────────────────────────────────
const {
  numericValue: priceNumeric,
  handleInput: priceHandleInput,
  handleBlur: priceHandleBlur,
  setValue: priceSetValue,
  getDisplayValue: priceGetDisplay,
} = useCurrencyInput(0)

const priceDisplay = ref('')

// Quando o curso termina de carregar, sincroniza o display com o valor da API
watch(isLoading, (loading) => {
  if (!loading) {
    priceSetValue(courseData.value.price)
    priceDisplay.value = priceGetDisplay()
  }
})

const onPriceInput = (event) => {
  priceHandleInput(event)
  priceDisplay.value = event.target.value
  courseData.value.price = priceNumeric.value
}

const onPriceBlur = (event) => {
  priceHandleBlur(event)
  priceDisplay.value = event.target.value
  courseData.value.price = priceNumeric.value
}

// Publicar/despublicar: enquanto grava, o botão mostra o estado de antes (e a chama pulsa).
const publishing = ref(false)
const publishFrom = ref(false)
const isPublished = computed(() =>
  publishing.value ? publishFrom.value : courseData.value.is_active === true,
)
const togglePublish = async () => {
  publishFrom.value = courseData.value.is_active === true
  publishing.value = true
  try {
    await setPublished(!publishFrom.value)
  } finally {
    publishing.value = false
  }
}

onMounted(async () => {
  const tasks = [courseStore.fetchTrainings(), courseStore.fetchCourses(), loadCourse()]
  if (!isTrainer.value) {
    tasks.push(courseStore.fetchInstructors())
  }
  await Promise.all(tasks)
})
</script>

<style scoped>
/* Título de seção: pequeno e discreto, para o conteúdo (campos) ganhar o destaque. */
.section-title {
  font-size: 0.75rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: rgb(161, 161, 170);
}

.section-hint {
  margin-top: 0.125rem;
  font-size: 0.875rem;
  color: rgb(113, 113, 122);
}

.dark .section-hint {
  color: rgb(161, 161, 170);
}

.save-button {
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

.save-button:hover:not(:disabled) {
  filter: brightness(0.92);
  transform: translateY(-1px);
}

.save-button:focus-visible {
  outline: none;
  box-shadow:
    0 0 0 2px white,
    0 0 0 4px v-bind('primaryColor');
}

.publish-button {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  flex-shrink: 0;
  padding: 0.5rem 1rem;
  font-size: 0.875rem;
  font-weight: 600;
  color: rgb(24, 24, 27);
  background-color: white;
  border-radius: 0.5rem;
  box-shadow:
    0 10px 15px -3px rgb(0 0 0 / 0.1),
    0 4px 6px -4px rgb(0 0 0 / 0.1);
  transition: all 0.2s;
}

.publish-button:hover:not(:disabled) {
  background-color: rgb(244, 244, 245);
  transform: translateY(-1px);
}

/* Foguete: a chama pulsa no hover; ao publicar ele sai pela ponta (clipado pelo slot)
   e volta pelo lado oposto. */
.rocket-slot {
  display: inline-block;
  width: 1rem;
  height: 1rem;
  overflow: hidden;
}

.rocket-icon {
  display: block;
}

.rocket-icon :deep(path:first-child) {
  transform-box: fill-box;
  transform-origin: top right;
}

.publish-button:hover:not(:disabled) .rocket-icon :deep(path:first-child),
.rocket-icon--busy :deep(path:first-child) {
  animation: rocket-flame 0.4s ease-in-out infinite;
}

.rocket-icon--busy {
  animation: rocket-fly 1s infinite;
}

@keyframes rocket-fly {
  0% {
    transform: translate(0, 0);
    animation-timing-function: ease-in;
  }
  45% {
    transform: translate(18px, -18px);
  }
  46% {
    transform: translate(-18px, 18px);
    animation-timing-function: ease-out;
  }
  100% {
    transform: translate(0, 0);
  }
}

@keyframes rocket-flame {
  0%,
  100% {
    transform: scale(1);
    opacity: 1;
  }
  50% {
    transform: scale(1.35);
    opacity: 0.55;
  }
}

@media (prefers-reduced-motion: reduce) {
  .rocket-icon,
  .rocket-icon :deep(path:first-child) {
    animation: none !important;
  }
}

.publish-button:disabled,
.save-button:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}
</style>
