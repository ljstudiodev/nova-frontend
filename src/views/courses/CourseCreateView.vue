<template>
  <div class="min-h-screen py-8 px-4 sm:px-6 lg:px-8">
    <div class="max-w-2xl mx-auto">
      <div class="mb-8">
        <router-link
          to="/admin/courses"
          class="back-link inline-flex items-center gap-2 transition-colors mb-6 group"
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
          <span class="text-sm font-medium">{{ t('course_create.back') }}</span>
        </router-link>

        <h1 class="text-2xl font-semibold text-zinc-900 dark:text-zinc-500">{{ t('course_create.title') }}</h1>
        <p class="text-sm text-zinc-500 dark:text-zinc-400 mt-1">
          {{ t('course_create.subtitle') }}
        </p>
      </div>

      <form @submit.prevent="handleSubmit" class="space-y-6">
        <ApiErrorAlert :error="apiError" @dismiss="clearError" />

        <div class="space-y-5">
          <div>
            <label
              for="name"
              class="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2"
            >
              {{ t('course_create.field_name') }} <span class="text-red-600">*</span>
            </label>
            <input
              id="name"
              ref="nameInput"
              v-model="form.name"
              type="text"
              required
              :placeholder="t('course_create.field_name_placeholder')"
              class="w-full px-4 py-2.5 bg-white dark:bg-zinc-700 border border-zinc-300 dark:border-zinc-600 rounded-lg text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 focus:outline-none focus:ring-2 focus:ring-zinc-900 dark:focus:ring-zinc-100 focus:border-transparent transition"
              :class="{
                'border-red-600 ring-2 ring-red-600 dark:border-red-500 dark:ring-red-500':
                  errors.name,
              }"
            />
            <p v-if="errors.name" class="mt-1.5 text-sm text-red-600 dark:text-red-400">
              {{ errors.name }}
            </p>
          </div>

          <BaseDropdown
            id="training_id"
            v-model="form.training_id"
            :options="trainingsList"
            :label="t('course_create.field_training')"
            :placeholder="t('course_create.field_select')"
            value-key="id"
            label-key="name"
            searchable
            required
            :error="errors.training_id"
          />

          <BaseDropdown
            v-if="!isTrainer"
            id="instructor_id"
            v-model="form.instructor_id"
            :options="instructorsList"
            :label="t('course_create.field_instructor')"
            :placeholder="t('course_create.field_instructor_placeholder')"
            value-key="id"
            label-key="name"
            searchable
            required
            :error="errors.instructor_id"
          />

          <div>
            <label
              for="price"
              class="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2"
            >
              {{ t('course_create.field_price') }} <span class="text-red-600">*</span>
            </label>
            <div class="relative">
              <span
                class="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-500 dark:text-zinc-400"
              >
                R$
              </span>
              <input
                id="price"
                type="text"
                required
                placeholder="0,00"
                :value="priceInput.getDisplayValue()"
                @input="priceInput.handleInput"
                @blur="priceInput.handleBlur"
                class="w-full pl-12 pr-4 py-2.5 bg-white dark:bg-zinc-700 border border-zinc-300 dark:border-zinc-600 rounded-lg text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 focus:outline-none focus:ring-2 focus:ring-zinc-900 dark:focus:ring-zinc-100 focus:border-transparent transition"
                :class="{
                  'border-red-600 ring-2 ring-red-600 dark:border-red-500 dark:ring-red-500':
                    errors.price,
                }"
              />
            </div>
            <p class="mt-1.5 text-xs text-zinc-500 dark:text-zinc-400">
              {{ t('course_create.field_price_hint') }}
            </p>
            <p v-if="errors.price" class="mt-1.5 text-sm text-red-600 dark:text-red-400">
              {{ errors.price }}
            </p>
          </div>

          <BaseDropdown
            id="course_dependency_id"
            v-model="form.course_dependency_id"
            :options="availableCourses"
            :label="t('course_create.field_dependency')"
            :placeholder="t('course_create.field_dependency_none')"
            :empty-label="t('course_create.field_dependency_none')"
            value-key="id"
            label-key="name"
            searchable
            :hint="t('course_create.field_dependency_hint')"
          />
        </div>

        <div
          class="flex items-center justify-end gap-3 pt-4 border-t border-zinc-200 dark:border-zinc-700"
        >
          <router-link
            to="/admin/courses"
            class="px-4 py-2 text-sm font-medium text-zinc-700 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-zinc-100 transition"
          >
            {{ t('course_create.btn_cancel') }}
          </router-link>
          <button
            type="submit"
            :disabled="isLoading"
            class="submit-button px-4 py-2 text-sm font-medium text-white rounded-lg transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
          >
            <svg v-if="isLoading" class="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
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
            {{ isLoading ? t('course_create.btn_saving') : t('course_create.btn_save') }}
          </button>
        </div>
      </form>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useCourseStore } from '@/stores/course.store'
import { useTenantColors } from '@/composables/useTenantColors'
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { useCurrencyInput } from '@/composables/useCurrencyInput'
import { useApiError } from '@/composables/useApiError'
import { useCourseForm } from '@/composables/useCourseForm'
import { BaseDropdown } from '@/components/common'
import { ApiErrorAlert } from '@/components/feedback'

const { t } = useI18n()
const router = useRouter()
const courseStore = useCourseStore()
const { primaryColor } = useTenantColors()
const nameInput = ref(null)

const priceInput = useCurrencyInput(0)
const { apiError, parseError, clearError } = useApiError()

const { form, errors, isTrainer, submit } = useCourseForm({ courseStore, router, t, parseError })

const trainingsList = computed(() => courseStore.trainingsList)
const availableCourses = computed(() => courseStore.coursesList)
const instructorsList = computed(() => courseStore.instructorsList)
const isLoading = computed(() => courseStore.isLoading)

const handleSubmit = () => submit(priceInput.numericValue.value)

onMounted(async () => {
  await courseStore.fetchTrainings()
  await courseStore.fetchCourses()
  if (!isTrainer.value) {
    await courseStore.fetchInstructors()
  }
  nameInput.value?.focus()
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

.submit-button {
  background-color: v-bind('primaryColor');
}

.submit-button:hover:not(:disabled) {
  filter: brightness(0.9);
}

.dark .submit-button {
  filter: brightness(0.9);
}

.dark .submit-button:hover:not(:disabled) {
}
</style>
