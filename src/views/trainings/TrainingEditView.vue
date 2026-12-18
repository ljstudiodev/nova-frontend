<template>
  <div class="min-h-screen py-8 px-4 sm:px-6 lg:px-8">
    <div class="max-w-2xl mx-auto">
      <div class="mb-8">
        <router-link to="/admin/categories" class="back-link">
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
          <span class="text-sm font-medium">{{ t('training_edit.back') }}</span>
        </router-link>

        <h1 class="text-2xl font-semibold text-zinc-900 dark:text-zinc-50">{{ t('training_edit.title') }}</h1>
        <p class="text-sm text-zinc-500 dark:text-zinc-300 mt-1">
          {{ t('training_edit.subtitle') }}
        </p>
      </div>

      <div v-if="loadingTraining" class="flex justify-center items-center py-12">
        <div class="loading-spinner"></div>
      </div>

      <form v-else @submit.prevent="handleSubmit" class="space-y-6">
        <ApiErrorAlert :error="apiError" @dismiss="clearError" />

        <div class="space-y-5">
          <div>
            <label
              for="name"
              class="block text-sm font-medium text-zinc-700 dark:text-zinc-200 mb-2"
            >
              {{ t('training_edit.field_name') }} <span class="text-required">*</span>
            </label>
            <input
              id="name"
              v-model="form.name"
              type="text"
              required
              :placeholder="t('training_edit.field_name_placeholder')"
              class="input-field"
              :class="{ 'input-error': errors.name }"
            />
            <p v-if="errors.name" class="error-message">
              {{ errors.name }}
            </p>
          </div>

          <BaseDropdown
            id="entity_id"
            v-model="form.entity_id"
            :options="entitiesList"
            :label="t('training_edit.field_entity')"
            :placeholder="t('training_edit.field_entity_placeholder')"
            value-key="id"
            label-key="name"
            searchable
            required
            :error="errors.entity_id"
          />

          <BaseDropdown
            id="training_type"
            v-model="form.training_type"
            :options="trainingTypes"
            :label="t('training_edit.field_type')"
            :placeholder="t('training_edit.field_type_placeholder')"
            value-key="value"
            label-key="label"
            required
            :error="errors.training_type"
          />

          <BaseDropdown
            id="training_dependency_id"
            v-model="form.training_dependency_id"
            :options="availableTrainings"
            :label="t('training_edit.field_dependency')"
            :placeholder="t('training_edit.field_dependency_none')"
            :empty-label="t('training_edit.field_dependency_none')"
            value-key="id"
            label-key="name"
            searchable
            :hint="t('training_edit.field_dependency_hint')"
          />
        </div>

        <div
          class="flex items-center justify-end gap-3 pt-4 border-t border-zinc-200 dark:border-zinc-600"
        >
          <router-link to="/admin/categories" class="cancel-button"> {{ t('training_edit.cancel') }} </router-link>
          <button type="submit" :disabled="isLoading" class="submit-button">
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
            {{ isLoading ? t('training_edit.saving') : t('training_edit.save') }}
          </button>
        </div>
      </form>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted } from 'vue'
import { useI18n } from 'vue-i18n'
import { useTrainingStore } from '@/stores/training.store'
import { useRouter, useRoute } from 'vue-router'
import { useTenantColors } from '@/composables/useTenantColors'
import { useApiError } from '@/composables/useApiError'
import { useTrainingForm } from '@/composables/useTrainingForm'
import { BaseDropdown } from '@/components/common'
import { ApiErrorAlert } from '@/components/feedback'

const { primaryColor } = useTenantColors()
const { t } = useI18n()
const router = useRouter()
const route = useRoute()
const trainingStore = useTrainingStore()
const { apiError, parseError, clearError } = useApiError()

const trainingId = computed(() => route.params.id)

const {
  form,
  errors,
  loadingTraining,
  availableTrainings,
  loadTraining,
  submit: handleSubmit,
} = useTrainingForm({ trainingId, trainingStore, router, t, parseError })

const entitiesList = computed(() => trainingStore.entitiesList)
const trainingTypes = computed(() => trainingStore.trainingTypes)
const isLoading = computed(() => trainingStore.isLoading)

onMounted(async () => {
  await Promise.all([trainingStore.fetchEntities(), trainingStore.fetchTrainings(), loadTraining()])
})
</script>

<style scoped>
.back-link {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  color: v-bind('primaryColor');
  transition: all 0.2s;
  margin-bottom: 1.5rem;
}

.back-link:hover {
  filter: brightness(0.9);
}

.dark .back-link {
  color: v-bind('primaryColor');
  filter: brightness(1.2);
}

.dark .back-link:hover {
  filter: brightness(1.4);
}

.loading-spinner {
  animation: spin 1s linear infinite;
  border-radius: 9999px;
  height: 3rem;
  width: 3rem;
  border-width: 2px;
  border-bottom-color: v-bind('primaryColor');
  border-top-color: transparent;
  border-left-color: transparent;
  border-right-color: transparent;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

.dark .loading-spinner {
  border-bottom-color: v-bind('primaryColor');
}

.text-required {
  color: v-bind('primaryColor');
}

.input-field {
  width: 100%;
  padding: 0.625rem 1rem;
  background-color: white;
  border: 1px solid rgb(212, 212, 216);
  border-radius: 0.5rem;
  color: rgb(24, 24, 27);
  transition: all 0.2s;
}

.input-field::placeholder {
  color: rgb(113, 113, 122);
}

.input-field:focus {
  outline: none;
  border-color: v-bind('primaryColor');
  box-shadow: 0 0 0 2px v-bind('primaryColor + "40"');
}

.dark .input-field {
  background-color: rgb(39, 39, 42);
  border-color: rgb(82, 82, 91);
  color: rgb(250, 250, 250);
}

.dark .input-field:focus {
  border-color: v-bind('primaryColor');
  box-shadow: 0 0 0 2px v-bind('primaryColor + "60"');
}

.input-error {
  border-color: v-bind('primaryColor') !important;
  box-shadow: 0 0 0 2px v-bind('primaryColor') !important;
}

.dark .input-error {
  border-color: v-bind('primaryColor') !important;
  box-shadow: 0 0 0 2px v-bind('primaryColor') !important;
}

.error-message {
  margin-top: 0.375rem;
  font-size: 0.875rem;
  color: v-bind('primaryColor');
}

.dark .error-message {
  color: v-bind('primaryColor');
  filter: brightness(1.2);
}

.cancel-button {
  padding: 0.5rem 1rem;
  font-size: 0.875rem;
  font-weight: 500;
  color: rgb(63, 63, 70);
  transition: color 0.2s;
}

.cancel-button:hover {
  color: rgb(24, 24, 27);
}

.dark .cancel-button {
  color: rgb(228, 228, 231);
}

.dark .cancel-button:hover {
  color: rgb(250, 250, 250);
}

.submit-button {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.5rem 1rem;
  font-size: 0.875rem;
  font-weight: 500;
  color: white;
  background-color: v-bind('primaryColor');
  border-radius: 0.5rem;
  box-shadow: 0 1px 2px 0 rgb(0 0 0 / 0.05);
  transition: all 0.2s;
}

.submit-button:hover:not(:disabled) {
  filter: brightness(0.9);
}

.submit-button:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.dark .submit-button {
  background-color: v-bind('primaryColor');
}

.dark .submit-button:hover:not(:disabled) {
  filter: brightness(1.1);
}
</style>
