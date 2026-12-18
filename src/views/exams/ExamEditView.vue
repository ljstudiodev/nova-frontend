<template>
  <div class="min-h-screen">
    <PageHeader
      title="Editar Prova Final"
      :subtitle="`Curso #${courseId}`"
      :show-button="false"
    >
      <template #actions>
        <div class="flex items-center gap-4">
          <router-link
            :to="{ name: 'course-edit', params: { id: courseId } }"
            class="inline-flex items-center gap-2 text-white/80 hover:text-white transition-colors group"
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
            <span class="text-sm font-medium">Voltar ao Curso</span>
          </router-link>

          <button @click="saveExam" :disabled="isSaving" class="save-button">
            <svg v-if="isSaving" class="animate-spin h-5 w-5 mr-2" fill="none" viewBox="0 0 24 24">
              <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4" />
              <path
                class="opacity-75"
                fill="currentColor"
                d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
              />
            </svg>
            {{ isSaving ? 'Salvando...' : 'Salvar Prova' }}
          </button>
        </div>
      </template>
    </PageHeader>

    <div v-if="isLoading" class="flex justify-center items-center py-20">
      <LoadingSpinner />
    </div>

    <div v-else class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <AlertBox
        v-if="loadError"
        variant="error"
        :message="loadError"
        class="mb-6"
        @dismiss="loadError = null"
      />

      <div class="space-y-8">
        <!-- Informações da Prova -->
        <div
          class="bg-white dark:bg-zinc-800 rounded-lg shadow-md dark:shadow-xl dark:shadow-black/25 p-6 border border-zinc-200 dark:border-zinc-600"
        >
          <h2 class="text-xl font-bold text-zinc-900 dark:text-white mb-6 flex items-center gap-2">
            <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4"
              />
            </svg>
            Informações da Prova
          </h2>

          <div class="space-y-6">
            <div>
              <label class="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2">
                Nome da Prova <span class="text-required">*</span>
              </label>
              <input
                v-model="examData.name"
                type="text"
                placeholder="Ex: Prova Final do Curso"
                class="input-field"
                :class="{ 'input-error': errors.name }"
              />
              <p v-if="errors.name" class="error-message">{{ errors.name }}</p>
            </div>

            <div>
              <label class="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2">
                Descrição <span class="text-required">*</span>
              </label>
              <textarea
                v-model="examData.description"
                rows="3"
                placeholder="Descreva o objetivo e conteúdo da prova"
                class="input-field resize-none"
                :class="{ 'input-error': errors.description }"
              />
              <p v-if="errors.description" class="error-message">{{ errors.description }}</p>
            </div>

            <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div>
                <label class="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2">
                  Duração (minutos) <span class="text-required">*</span>
                </label>
                <input
                  v-model.number="examData.duration_minutes"
                  type="number"
                  min="1"
                  placeholder="60"
                  class="input-field"
                  :class="{ 'input-error': errors.duration_minutes }"
                />
                <p v-if="errors.duration_minutes" class="error-message">{{ errors.duration_minutes }}</p>
              </div>

              <div>
                <label class="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2">
                  Nota mínima para aprovação <span class="text-required">*</span>
                </label>
                <input
                  v-model.number="examData.passing_score"
                  type="number"
                  min="0"
                  max="100"
                  step="0.1"
                  placeholder="70"
                  class="input-field"
                  :class="{ 'input-error': errors.passing_score }"
                />
                <p class="mt-1 text-xs text-zinc-500 dark:text-zinc-400">Pontuação de 0 a 100</p>
                <p v-if="errors.passing_score" class="error-message">{{ errors.passing_score }}</p>
              </div>

              <div>
                <label class="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2">
                  Máximo de tentativas <span class="text-required">*</span>
                </label>
                <input
                  v-model.number="examData.max_attempts"
                  type="number"
                  min="1"
                  placeholder="3"
                  class="input-field"
                  :class="{ 'input-error': errors.max_attempts }"
                />
                <p v-if="errors.max_attempts" class="error-message">{{ errors.max_attempts }}</p>
              </div>
            </div>

            <div class="flex items-center gap-3">
              <button
                type="button"
                @click="examData.is_active = !examData.is_active"
                :class="[
                  'relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none',
                  examData.is_active ? 'bg-green-500' : 'bg-zinc-300 dark:bg-zinc-600',
                ]"
              >
                <span
                  :class="[
                    'pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out',
                    examData.is_active ? 'translate-x-5' : 'translate-x-0',
                  ]"
                />
              </button>
              <label class="text-sm font-medium text-zinc-700 dark:text-zinc-300">
                Prova ativa
                <span class="text-xs text-zinc-500 dark:text-zinc-400 ml-1">
                  ({{ examData.is_active ? 'Visível para os alunos' : 'Oculta para os alunos' }})
                </span>
              </label>
            </div>
          </div>
        </div>

        <!-- Seção de Perguntas -->
        <div>
          <div class="flex items-center justify-between mb-4">
            <h2 class="text-xl font-bold text-zinc-900 dark:text-white flex items-center gap-2">
              <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="2"
                  d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
              Perguntas
              <span
                class="ml-2 px-2 py-1 text-xs rounded-full bg-zinc-200 dark:bg-zinc-600 text-zinc-700 dark:text-zinc-300"
              >
                {{ questions.length }}
              </span>
            </h2>
            <button
              @click="showQuestionForm = true"
              class="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-zinc-700 hover:bg-zinc-800 dark:bg-zinc-600 dark:hover:bg-zinc-500 rounded-lg transition"
            >
              <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
              </svg>
              Adicionar Pergunta
            </button>
          </div>

          <!-- Lista de perguntas existentes -->
          <div
            v-if="questions.length === 0 && !showQuestionForm"
            class="bg-zinc-50 dark:bg-zinc-700 rounded-lg shadow-md p-12 text-center border border-zinc-200 dark:border-zinc-600"
          >
            <svg
              class="w-16 h-16 mx-auto text-zinc-400 dark:text-zinc-500 mb-4"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
            <h3 class="text-lg font-medium text-zinc-900 dark:text-white mb-2">Nenhuma pergunta cadastrada</h3>
            <p class="text-sm text-zinc-500 dark:text-zinc-400 mb-6">
              Comece adicionando a primeira pergunta à prova
            </p>
            <button
              @click="showQuestionForm = true"
              class="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-zinc-700 hover:bg-zinc-800 dark:bg-zinc-600 dark:hover:bg-zinc-500 rounded-lg transition"
            >
              <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
              </svg>
              Criar Primeira Pergunta
            </button>
          </div>

          <div v-else class="space-y-4">
            <div
              v-for="(q, index) in questions"
              :key="q.id"
              class="bg-white dark:bg-zinc-800 rounded-lg border border-zinc-200 dark:border-zinc-600 p-5 shadow-sm"
            >
              <div class="flex items-start justify-between gap-4">
                <div class="flex items-start gap-3 flex-1 min-w-0">
                  <span
                    class="flex-shrink-0 w-7 h-7 rounded-full bg-zinc-100 dark:bg-zinc-700 flex items-center justify-center text-xs font-bold text-zinc-600 dark:text-zinc-300"
                  >
                    {{ index + 1 }}
                  </span>
                  <div class="flex-1 min-w-0">
                    <p class="text-sm font-medium text-zinc-900 dark:text-white break-words">{{ q.question }}</p>
                    <div class="flex flex-wrap items-center gap-2 mt-2">
                      <span class="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-zinc-100 dark:bg-zinc-700 text-zinc-600 dark:text-zinc-300">
                        {{ questionTypeLabel(q.question_type) }}
                      </span>
                      <span class="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300">
                        {{ q.score }} pts
                      </span>
                    </div>
                  </div>
                </div>
                <button
                  @click="deleteQuestion(q.id)"
                  class="flex-shrink-0 p-1.5 text-zinc-400 hover:text-red-500 dark:hover:text-red-400 transition-colors"
                  title="Remover pergunta"
                >
                  <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                  </svg>
                </button>
              </div>
            </div>
          </div>

          <!-- Formulário de nova pergunta (inline) -->
          <div
            v-if="showQuestionForm"
            class="mt-4 bg-white dark:bg-zinc-800 rounded-lg border-2 border-dashed border-zinc-300 dark:border-zinc-500 p-6"
          >
            <h3 class="text-base font-bold text-zinc-900 dark:text-white mb-5 flex items-center gap-2">
              <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
              </svg>
              Nova Pergunta
            </h3>

            <form @submit.prevent="createQuestion" class="space-y-5">
              <!-- Texto da pergunta -->
              <div>
                <label class="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2">
                  Enunciado <span class="text-required">*</span>
                </label>
                <textarea
                  v-model="questionForm.question"
                  rows="3"
                  placeholder="Digite o enunciado da pergunta"
                  class="w-full px-4 py-2.5 bg-white dark:bg-zinc-700 border border-zinc-300 dark:border-zinc-600 rounded-lg text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 focus:outline-none focus:ring-2 focus:ring-zinc-500 dark:focus:ring-zinc-400 focus:border-transparent transition resize-none"
                  :class="{ 'border-red-500': qErrors.question }"
                />
                <p v-if="qErrors.question" class="mt-1 text-sm text-red-500">{{ qErrors.question }}</p>
              </div>

              <div class="grid grid-cols-1 md:grid-cols-2 gap-5">
                <!-- Tipo de questão -->
                <div>
                  <label class="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2">
                    Tipo de Questão <span class="text-required">*</span>
                  </label>
                  <FormSelect
                    v-model="questionForm.question_type"
                    placeholder="Selecione o tipo"
                    :options="QUESTION_TYPE_OPTIONS"
                    option-value="value"
                    option-label="label"
                    :required="true"
                    :error="qErrors.question_type"
                    @change="onQuestionTypeChange"
                  />
                </div>

                <!-- Pontuação -->
                <div>
                  <label class="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2">
                    Pontuação <span class="text-required">*</span>
                  </label>
                  <input
                    v-model.number="questionForm.score"
                    type="number"
                    min="0"
                    step="0.5"
                    placeholder="10"
                    class="w-full px-4 py-2.5 bg-white dark:bg-zinc-700 border border-zinc-300 dark:border-zinc-600 rounded-lg text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 focus:outline-none focus:ring-2 focus:ring-zinc-500 dark:focus:ring-zinc-400 focus:border-transparent transition"
                    :class="{ 'border-red-500': qErrors.score }"
                  />
                  <p v-if="qErrors.score" class="mt-1 text-sm text-red-500">{{ qErrors.score }}</p>
                </div>
              </div>

              <!-- Opções -->
              <div v-if="questionForm.question_type">
                <label class="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2">
                  Opções de resposta <span class="text-required">*</span>
                </label>
                <div class="space-y-2">
                  <div
                    v-for="(option, idx) in questionForm.options"
                    :key="idx"
                    class="flex items-center gap-2"
                  >
                    <span class="flex-shrink-0 w-6 h-6 rounded-full bg-zinc-100 dark:bg-zinc-700 flex items-center justify-center text-xs font-bold text-zinc-500">
                      {{ idx + 1 }}
                    </span>
                    <input
                      v-model="questionForm.options[idx]"
                      type="text"
                      :placeholder="`Opção ${idx + 1}`"
                      class="flex-1 px-3 py-2 bg-white dark:bg-zinc-700 border border-zinc-300 dark:border-zinc-600 rounded-lg text-sm text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 focus:outline-none focus:ring-2 focus:ring-zinc-500 focus:border-transparent transition"
                    />
                    <button
                      type="button"
                      @click="removeOption(idx)"
                      class="flex-shrink-0 p-1.5 text-zinc-400 hover:text-red-500 transition-colors"
                    >
                      <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </button>
                  </div>
                </div>
                <button
                  type="button"
                  @click="addOption"
                  class="mt-2 text-sm text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 flex items-center gap-1 transition-colors"
                >
                  <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                  </svg>
                  Adicionar opção
                </button>
                <p v-if="qErrors.options" class="mt-1 text-sm text-red-500">{{ qErrors.options }}</p>
              </div>

              <!-- Resposta correta -->
              <div v-if="questionForm.question_type">
                <label class="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2">
                  Resposta Correta <span class="text-required">*</span>
                </label>

                <!-- Multiple choice: checkboxes -->
                <div v-if="questionForm.question_type === 'multiple_choice'" class="space-y-2">
                  <p class="text-xs text-zinc-500 dark:text-zinc-400">Marque todas as opções corretas</p>
                  <label
                    v-for="(option, idx) in questionForm.options"
                    :key="idx"
                    class="flex items-center gap-2 cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      :value="idx"
                      v-model="questionForm.correct_answer_multiple"
                      class="w-4 h-4 rounded text-zinc-700 border-zinc-300 focus:ring-zinc-500"
                    />
                    <span class="text-sm text-zinc-700 dark:text-zinc-300">{{ option || `Opção ${idx + 1}` }}</span>
                  </label>
                </div>

                <!-- Simple choice: radio buttons -->
                <div v-else-if="questionForm.question_type === 'simple_choice'" class="space-y-2">
                  <p class="text-xs text-zinc-500 dark:text-zinc-400">Marque a única opção correta</p>
                  <label
                    v-for="(option, idx) in questionForm.options"
                    :key="idx"
                    class="flex items-center gap-2 cursor-pointer"
                  >
                    <input
                      type="radio"
                      :value="idx"
                      v-model="questionForm.correct_answer_simple"
                      class="w-4 h-4 text-zinc-700 border-zinc-300 focus:ring-zinc-500"
                    />
                    <span class="text-sm text-zinc-700 dark:text-zinc-300">{{ option || `Opção ${idx + 1}` }}</span>
                  </label>
                </div>

                <p v-if="qErrors.correct_answer" class="mt-1 text-sm text-red-500">{{ qErrors.correct_answer }}</p>
              </div>

              <div class="flex items-center justify-end gap-3 pt-2 border-t border-zinc-200 dark:border-zinc-600">
                <button
                  type="button"
                  @click="cancelQuestionForm"
                  class="px-4 py-2 text-sm font-medium text-zinc-700 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-zinc-100 transition"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  :disabled="isCreatingQuestion"
                  class="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-zinc-700 hover:bg-zinc-800 dark:bg-zinc-600 dark:hover:bg-zinc-500 rounded-lg transition disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <svg v-if="isCreatingQuestion" class="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
                    <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4" />
                    <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                  </svg>
                  {{ isCreatingQuestion ? 'Salvando...' : 'Adicionar Pergunta' }}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { useAuthStore } from '@/stores/auth.store'
import { useTenantColors } from '@/composables/useTenantColors'
import { useToast } from '@/composables/useToast'
import { useExamEditor } from '@/composables/useExamEditor'
import { LoadingSpinner, AlertBox } from '@/components/feedback'
import { PageHeader } from '@/components/headers'
import { FormSelect } from '@/components/forms'

// Só multiple_choice e simple_choice existem no backend (App\Enums\QuestionTypes).
const QUESTION_TYPE_OPTIONS = [
  { value: 'multiple_choice', label: 'Múltipla escolha (várias corretas)' },
  { value: 'simple_choice', label: 'Escolha simples (uma correta)' },
]

const { primaryColor } = useTenantColors()
const route = useRoute()
const authStore = useAuthStore()
const toast = useToast()

const courseId = computed(() => route.params.courseId)
const examId = computed(() => route.params.examId)

const {
  examData,
  errors,
  isLoading,
  isSaving,
  loadError,
  saveExam,
  loadExam,
  questions,
  showQuestionForm,
  isCreatingQuestion,
  qErrors,
  questionForm,
  questionTypeLabel,
  onQuestionTypeChange,
  addOption,
  removeOption,
  cancelQuestionForm,
  createQuestion,
  deleteQuestion,
} = useExamEditor({ courseId, examId, authStore, toast })

onMounted(() => {
  loadExam()
})
</script>

<style scoped>
.save-button {
  display: inline-flex;
  align-items: center;
  padding: 0.625rem 1.25rem;
  background-color: white;
  color: rgb(24, 24, 27);
  font-size: 0.875rem;
  font-weight: 600;
  border-radius: 0.5rem;
  box-shadow: 0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1);
  transition: all 0.2s;
}

.save-button:hover:not(:disabled) {
  background-color: rgb(250, 250, 250);
  box-shadow: 0 20px 25px -5px rgb(0 0 0 / 0.1), 0 8px 10px -6px rgb(0 0 0 / 0.1);
}

.save-button:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.dark .save-button {
  background-color: rgb(244, 244, 245);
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
  color: rgb(161, 161, 170);
}

.input-field:focus {
  outline: none;
  border-color: v-bind('primaryColor');
  box-shadow: 0 0 0 2px v-bind('primaryColor + "40"');
}

.dark .input-field {
  background-color: rgb(39, 39, 42);
  border-color: rgb(82, 82, 91);
  color: rgb(244, 244, 245);
}

.dark .input-field:focus {
  border-color: v-bind('primaryColor');
  box-shadow: 0 0 0 2px v-bind('primaryColor + "60"');
}

.input-error {
  border-color: rgb(239, 68, 68) !important;
  box-shadow: 0 0 0 2px rgb(239 68 68 / 0.3) !important;
}

.error-message {
  margin-top: 0.375rem;
  font-size: 0.875rem;
  color: rgb(239, 68, 68);
}
</style>
