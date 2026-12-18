<template>
  <Teleport to="body">
    <div
      class="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-6"
    >
      <div
        class="modal-card w-full max-h-[90vh] flex flex-col transition-[max-width] duration-200"
        :class="step === 1 ? 'max-w-2xl' : 'max-w-3xl'"
      >
        <!-- ── Header ──────────────────────────────────────────────────── -->
        <div class="flex items-center justify-between px-8 pt-8 pb-0 flex-shrink-0">
          <div class="flex items-center gap-4">
            <button v-if="step > 1 || stepOffset" @click="onBack" class="btn-back" title="Voltar">
              <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="2"
                  d="M15 19l-7-7 7-7"
                />
              </svg>
            </button>
            <div>
              <p
                class="text-xs font-medium text-zinc-400 dark:text-zinc-500 uppercase tracking-widest mb-1"
              >
                Etapa {{ step + stepOffset }} de {{ 2 + stepOffset }}
              </p>
              <h3 class="text-xl font-bold text-zinc-900 dark:text-white leading-none">
                {{ stepTitle }}
              </h3>
            </div>
          </div>
          <!-- Dots de progresso -->
          <div class="flex items-center gap-2">
            <span
              v-for="n in 2 + stepOffset"
              :key="n"
              class="step-dot"
              :class="n === step + stepOffset ? 'step-dot-active' : ''"
            />
          </div>
        </div>

        <!-- ── Corpo com transição ────────────────────────────────────── -->
        <div class="overflow-y-auto flex-1 px-8 pb-8 pt-7">
          <AlertBox
            v-if="saveError"
            variant="error"
            :message="saveError"
            @dismiss="saveError = null"
            class="mb-5"
          />

          <Transition name="step" mode="out-in">
            <!-- Etapa 1: Informações ─────────────────────────────────── -->
            <div v-if="step === 1" key="step-1" class="space-y-5">
              <FormInput
                v-model="examData.name"
                :icon="formIcons.pencil"
                label="Nome"
                placeholder="Ex: Prova do Módulo 1"
                required
                :error="errors.name"
              />

              <FormTextarea
                v-model="examData.description"
                :icon="formIcons.textLeft"
                label="Descrição"
                placeholder="Objetivo da prova"
                :rows="2"
                :resize="false"
                required
                :error="errors.description"
              />

              <div class="grid grid-cols-3 gap-4">
                <FormInput
                  :model-value="examData.duration_minutes"
                  type="number"
                  :icon="formIcons.clock"
                  label="Duração (min)"
                  placeholder="60"
                  required
                  :error="errors.duration_minutes"
                  @update:model-value="examData.duration_minutes = Number($event)"
                />
                <FormInput
                  :model-value="examData.passing_score"
                  type="number"
                  :icon="formIcons.star"
                  label="Nota mínima"
                  placeholder="70"
                  required
                  :error="errors.passing_score"
                  @update:model-value="examData.passing_score = Number($event)"
                />
                <FormInput
                  :model-value="examData.max_attempts"
                  type="number"
                  :icon="formIcons.hash"
                  label="Tentativas"
                  placeholder="3"
                  required
                  :error="errors.max_attempts"
                  @update:model-value="examData.max_attempts = Number($event)"
                />
              </div>
            </div>

            <!-- Etapa 2: Perguntas ──────────────────────────────────── -->
            <div v-else key="step-2">
              <div v-if="questions.length > 0" class="flex justify-end mb-4">
                <button
                  @click="startCreateQuestion"
                  class="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-zinc-700 dark:text-zinc-200 bg-zinc-100 dark:bg-zinc-700 hover:bg-zinc-200 dark:hover:bg-zinc-600 rounded-lg transition"
                >
                  <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path
                      stroke-linecap="round"
                      stroke-linejoin="round"
                      stroke-width="2"
                      d="M12 6v6m0 0v6m0-6h6m-6 0H6"
                    />
                  </svg>
                  Adicionar Pergunta
                </button>
              </div>

              <!-- Lista de perguntas -->
              <div v-if="questions.length > 0" class="space-y-2 mb-4">
                <div
                  v-for="(q, idx) in questions"
                  :key="q.id"
                  class="flex items-start gap-3 p-3 bg-zinc-50 dark:bg-zinc-700/50 rounded-lg"
                >
                  <span
                    class="flex-shrink-0 w-6 h-6 rounded-full bg-zinc-200 dark:bg-zinc-600 flex items-center justify-center text-xs font-bold text-zinc-600 dark:text-zinc-300"
                  >
                    {{ idx + 1 }}
                  </span>
                  <div class="flex-1 min-w-0">
                    <p class="text-sm text-zinc-900 dark:text-white break-words">
                      {{ q.question }}
                    </p>
                    <div class="flex gap-2 mt-1">
                      <span
                        class="text-xs px-1.5 py-0.5 rounded bg-zinc-200 dark:bg-zinc-600 text-zinc-600 dark:text-zinc-300"
                        >{{ questionTypeLabel(q.question_type) }}</span
                      >
                      <span
                        class="text-xs px-1.5 py-0.5 rounded bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300"
                        >{{ q.score }} pts</span
                      >
                    </div>
                  </div>
                  <div class="flex-shrink-0 flex items-center gap-1">
                    <button
                      @click="startEditQuestion(q)"
                      class="p-1 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 transition-colors"
                    >
                      <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path
                          stroke-linecap="round"
                          stroke-linejoin="round"
                          stroke-width="2"
                          d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
                        />
                      </svg>
                    </button>
                    <button
                      @click="deleteQuestion(q.id)"
                      class="p-1 text-zinc-400 hover:text-red-500 transition-colors"
                    >
                      <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path
                          stroke-linecap="round"
                          stroke-linejoin="round"
                          stroke-width="2"
                          d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                        />
                      </svg>
                    </button>
                  </div>
                </div>
              </div>

              <!-- Estado vazio — mesmo padrão do CourseNodesTab -->
              <div
                v-else-if="!showQuestionForm"
                class="bg-zinc-50 dark:bg-zinc-700 rounded-lg p-12 text-center border border-zinc-200 dark:border-zinc-600 mb-4"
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
                <h3 class="text-lg font-medium text-zinc-900 dark:text-white mb-2">
                  Nenhuma pergunta criada
                </h3>
                <p class="text-sm text-zinc-500 dark:text-zinc-400 mb-6">
                  Comece adicionando a primeira pergunta da prova
                </p>
                <button
                  @click="startCreateQuestion"
                  class="question-save-button inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white transition"
                >
                  <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path
                      stroke-linecap="round"
                      stroke-linejoin="round"
                      stroke-width="2"
                      d="M12 6v6m0 0v6m0-6h6m-6 0H6"
                    />
                  </svg>
                  Criar Primeira Pergunta
                </button>
              </div>

              <!-- Formulário de nova/edição de pergunta -->
              <div
                v-if="showQuestionForm"
                class="border border-dashed border-zinc-300 dark:border-zinc-500 rounded-lg p-4 space-y-4"
              >
                <div class="flex items-center justify-between gap-2">
                  <div class="flex items-center gap-2">
                    <button
                      v-if="questionStep === 2"
                      @click="goBackToQuestionType"
                      class="q-btn-back"
                      title="Voltar ao tipo"
                    >
                      <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path
                          stroke-linecap="round"
                          stroke-linejoin="round"
                          stroke-width="2"
                          d="M15 19l-7-7 7-7"
                        />
                      </svg>
                    </button>
                    <h4 class="text-sm font-semibold text-zinc-700 dark:text-zinc-300">
                      {{
                        editingQuestionId
                          ? 'Editar Pergunta'
                          : questionStep === 1
                            ? 'Qual o tipo da pergunta?'
                            : 'Nova Pergunta'
                      }}
                    </h4>
                  </div>

                  <!-- Peso da pergunta — discreto, num canto, não é o foco do formulário -->
                  <label
                    v-if="questionStep === 2"
                    class="score-badge"
                    :class="{ 'score-badge-error': qErrors.score }"
                  >
                    <input
                      v-model.number="qForm.score"
                      type="number"
                      min="0"
                      step="0.5"
                      placeholder="10"
                      class="score-badge-input"
                    />
                    <span class="score-badge-suffix">pts</span>
                  </label>
                </div>
                <p v-if="qErrors.score" class="error-msg text-right">{{ qErrors.score }}</p>

                <!-- Sub-etapa 1: tipo (cards com ícone, igual ao wizard de aula) -->
                <div v-if="questionStep === 1">
                  <div class="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      @click="selectQuestionType('simple_choice')"
                      class="q-type-card"
                      :class="{ 'q-type-card-selected': qForm.question_type === 'simple_choice' }"
                    >
                      <div class="q-type-icon-wrap">
                        <ListTodo class="w-7 h-7" />
                      </div>
                      <span class="q-type-label">Escolha Única</span>
                      <span class="q-type-desc">Apenas 1 opção correta</span>
                    </button>

                    <button
                      type="button"
                      @click="selectQuestionType('multiple_choice')"
                      class="q-type-card"
                      :class="{ 'q-type-card-selected': qForm.question_type === 'multiple_choice' }"
                    >
                      <div class="q-type-icon-wrap">
                        <ListChecks class="w-7 h-7" />
                      </div>
                      <span class="q-type-label">Múltiplas Respostas</span>
                      <span class="q-type-desc">Mais de uma opção pode estar certa</span>
                    </button>
                  </div>

                  <div class="flex justify-end gap-2 pt-3">
                    <button
                      type="button"
                      @click="cancelQuestionForm"
                      class="px-3 py-1.5 text-sm text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 transition"
                    >
                      Cancelar
                    </button>
                    <button
                      type="button"
                      :disabled="!qForm.question_type"
                      @click="goToQuestionDetails"
                      class="inline-flex items-center gap-2 px-3 py-1.5 text-sm font-medium text-white question-save-button transition disabled:opacity-50"
                    >
                      Continuar
                    </button>
                  </div>
                </div>

                <!-- Sub-etapa 2: detalhes -->
                <template v-else>
                  <div>
                    <div
                      class="grow-wrap question-grow-wrap"
                      :data-replicated-value="qForm.question"
                    >
                      <textarea
                        v-model="qForm.question"
                        rows="1"
                        placeholder="Escreve aqui a pergunta"
                        class="input-field resize-none"
                        :class="{ 'input-error': qErrors.question }"
                      />
                    </div>
                    <p v-if="qErrors.question" class="error-msg">{{ qErrors.question }}</p>
                  </div>

                  <!-- Alternativas + resposta correta numa lista só: marcar a
                       certa é clicar no seletor da própria linha, sem repetir
                       as opções numa segunda lista embaixo. -->
                  <div>
                    <div class="space-y-2">
                      <div
                        v-for="(opt, idx) in qForm.options"
                        :key="idx"
                        class="option-row"
                        :class="{ 'option-row-correct': isOptionCorrect(idx) }"
                      >
                        <button
                          type="button"
                          @click="toggleCorrectOption(idx)"
                          :disabled="!opt.trim()"
                          class="option-marker"
                          :class="
                            qForm.question_type === 'multiple_choice'
                              ? 'option-marker-checkbox'
                              : 'option-marker-radio'
                          "
                          :title="isOptionCorrect(idx) ? 'Resposta correta' : 'Marcar como correta'"
                        >
                          <Check v-if="isOptionCorrect(idx)" class="w-3 h-3" />
                        </button>
                        <div class="grow-wrap option-grow-wrap" :data-replicated-value="opt">
                          <textarea
                            v-model="qForm.options[idx]"
                            rows="1"
                            :placeholder="`Alternativa ${idx + 1}`"
                            class="option-input"
                          />
                        </div>
                        <button
                          v-if="qForm.options.length > 1"
                          type="button"
                          @click="removeOption(idx)"
                          class="option-remove"
                          title="Remover"
                        >
                          <X class="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                    <p v-if="qErrors.options" class="error-msg">{{ qErrors.options }}</p>
                    <p v-else-if="qErrors.correct_answer" class="error-msg">
                      {{ qErrors.correct_answer }}
                    </p>
                  </div>

                  <div class="flex justify-end gap-2 pt-1">
                    <button
                      type="button"
                      @click="cancelQuestionForm"
                      class="px-3 py-1.5 text-sm text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 transition"
                    >
                      Cancelar
                    </button>
                    <button
                      type="button"
                      @click="editingQuestionId ? updateQuestion() : createQuestion()"
                      :disabled="isCreatingQuestion"
                      class="inline-flex items-center gap-2 px-3 py-1.5 text-sm font-medium text-white question-save-button transition disabled:opacity-50"
                    >
                      <svg
                        v-if="isCreatingQuestion"
                        class="animate-spin h-3.5 w-3.5"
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
                      {{
                        isCreatingQuestion
                          ? 'Salvando...'
                          : editingQuestionId
                            ? 'Salvar'
                            : 'Adicionar'
                      }}
                    </button>
                  </div>
                </template>
              </div>
            </div>
          </Transition>
        </div>

        <!-- ── Footer ─────────────────────────────────────────────────── -->
        <div
          class="flex items-center justify-between px-8 py-5 border-t border-zinc-100 dark:border-zinc-700 flex-shrink-0"
        >
          <button @click="finish" class="footer-cancel">
            {{ step === 1 ? 'Cancelar' : 'Fechar' }}
          </button>

          <button
            v-if="step === 1"
            :disabled="isSaving"
            @click="goToQuestions"
            class="footer-primary"
          >
            <svg v-if="isSaving" class="animate-spin w-4 h-4" fill="none" viewBox="0 0 24 24">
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
            {{ isSaving ? 'Salvando...' : 'Continuar' }}
            <svg
              v-if="!isSaving"
              class="w-4 h-4"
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
          </button>
          <button v-else @click="finish" class="footer-primary">Concluir</button>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script setup>
import { computed, onMounted } from 'vue'
import { FormInput, FormTextarea } from '@/components/forms'
import { formIcons } from '@/config/formIcons'
import { provideFormFieldStyle } from '@/composables/useFormFieldStyle'
import { ListChecks, ListTodo, Check, X } from 'lucide-vue-next'
import { useTenantColors } from '@/composables/useTenantColors'
import { useNodeExamModal } from '@/composables/useNodeExamModal'
import { AlertBox } from '@/components/feedback'

// White dialog: fields keep their border, with the label sitting on it.
provideFormFieldStyle({ floating: true, flat: false })

const props = defineProps({
  nodeId: { type: [String, Number], required: true },
  existingExam: { type: Object, default: null },
  /** 1 quando o wizard vem depois do passo de escolha (aula ou prova): desloca a contagem de etapas. */
  stepOffset: { type: Number, default: 0 },
})

const emit = defineEmits(['close', 'exam-saved', 'back'])

const { primaryColor } = useTenantColors()

const {
  step,
  examId,
  isSaving,
  saveError,
  errors,
  examData,
  questions,
  showQuestionForm,
  questionStep,
  isCreatingQuestion,
  editingQuestionId,
  qErrors,
  qForm,
  questionTypeLabel,
  selectQuestionType,
  goToQuestionDetails,
  goBackToQuestionType,
  startCreateQuestion,
  removeOption,
  isOptionCorrect,
  toggleCorrectOption,
  cancelQuestionForm,
  startEditQuestion,
  createQuestion,
  updateQuestion,
  deleteQuestion,
  loadQuestions,
  goBack,
  goToQuestions,
  finish,
} = useNodeExamModal(
  computed(() => props.nodeId),
  computed(() => props.existingExam),
  emit,
)

const stepTitle = computed(() => (step.value === 1 ? 'Informações da Prova' : 'Perguntas'))

// Na primeira etapa, com o passo de escolha antes, voltar devolve ao passo de escolha.
const onBack = () => {
  if (step.value === 1 && props.stepOffset) {
    emit('back')
    return
  }
  goBack()
}

onMounted(() => {
  if (examId.value) loadQuestions()
})
</script>

<style scoped>
/* Escala única de raio pra tudo no modal — em vez de cada elemento inventar
   o seu, só existem 4 tamanhos e cada categoria de elemento usa sempre o
   mesmo: xs pros botões/marcadores pequenos, sm pros campos de formulário,
   md pros cards e botões de ação, full pros círculos. */
.modal-card {
  --radius-xs: 0.375rem;
  --radius-sm: 0.5rem;
  --radius-md: 0.75rem;
  --radius-full: 9999px;

  background-color: white;
  border-radius: 1.25rem;
  box-shadow: 0 25px 60px -12px rgb(0 0 0 / 0.45);
  border: 1px solid rgb(228, 228, 231);
  overflow: hidden;
}
.dark .modal-card {
  background-color: rgb(24, 24, 27);
  border-color: rgb(63, 63, 70);
}

/* Progress dots */
.step-dot {
  display: block;
  width: 0.5rem;
  height: 0.5rem;
  border-radius: var(--radius-full);
  background-color: rgb(228, 228, 231);
  transition:
    background-color 0.3s,
    width 0.3s;
}
.dark .step-dot {
  background-color: rgb(63, 63, 70);
}
.step-dot-active {
  background-color: v-bind('primaryColor');
  width: 1.5rem;
}

/* Voltar */
.btn-back {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 2.25rem;
  height: 2.25rem;
  border-radius: var(--radius-xs);
  color: rgb(113, 113, 122);
  transition: all 0.15s;
  flex-shrink: 0;
}
.btn-back:hover {
  background-color: rgb(244, 244, 245);
  color: rgb(24, 24, 27);
}
.dark .btn-back:hover {
  background-color: rgb(39, 39, 42);
  color: rgb(244, 244, 245);
}

/* Voltar pro tipo da pergunta (mesmo botão, versão menor pro card inline) */
.q-btn-back {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 1.75rem;
  height: 1.75rem;
  border-radius: var(--radius-xs);
  color: rgb(113, 113, 122);
  transition: all 0.15s;
  flex-shrink: 0;
}
.q-btn-back:hover {
  background-color: rgb(244, 244, 245);
  color: rgb(24, 24, 27);
}
.dark .q-btn-back:hover {
  background-color: rgb(39, 39, 42);
  color: rgb(244, 244, 245);
}

/* Cards de tipo de pergunta (mesmo padrão do wizard de aula) */
.q-type-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.5rem;
  padding: 1.25rem 1rem;
  border: 1.5px solid rgb(228, 228, 231);
  border-radius: var(--radius-md);
  transition: all 0.18s;
  cursor: pointer;
}
.q-type-card:hover {
  border-color: v-bind('primaryColor');
  box-shadow: 0 0 0 3px v-bind('primaryColor + "20"');
}
.dark .q-type-card {
  border-color: rgb(82, 82, 91);
}
.dark .q-type-card:hover {
  border-color: v-bind('primaryColor');
  box-shadow: 0 0 0 3px v-bind('primaryColor + "30"');
}

.q-type-card-selected {
  border-color: v-bind('primaryColor');
  box-shadow: 0 0 0 3px v-bind('primaryColor + "20"');
  background: v-bind('primaryColor + "08"');
}
.dark .q-type-card-selected {
  box-shadow: 0 0 0 3px v-bind('primaryColor + "30"');
  background: v-bind('primaryColor + "12"');
}
.q-type-card-selected .q-type-icon-wrap {
  background-color: v-bind('primaryColor + "20"');
  color: v-bind('primaryColor');
}
.dark .q-type-card-selected .q-type-icon-wrap {
  background-color: v-bind('primaryColor + "30"');
  color: v-bind('primaryColor');
}

.q-type-icon-wrap {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 3rem;
  height: 3rem;
  border-radius: var(--radius-md);
  background-color: rgb(244, 244, 245);
  color: rgb(113, 113, 122);
  transition: all 0.18s;
}
.dark .q-type-icon-wrap {
  background-color: rgb(39, 39, 42);
  color: rgb(161, 161, 170);
}

.q-type-label {
  font-size: 0.875rem;
  font-weight: 600;
  color: rgb(24, 24, 27);
}
.dark .q-type-label {
  color: rgb(244, 244, 245);
}
.q-type-desc {
  font-size: 0.75rem;
  color: rgb(161, 161, 170);
  text-align: center;
  line-height: 1.3;
}

.input-field {
  width: 100%;
  padding: 0.5rem 0.75rem;
  background-color: white;
  border: 1px solid rgb(212, 212, 216);
  border-radius: var(--radius-sm);
  color: rgb(24, 24, 27);
  font-size: 0.875rem;
  line-height: 1.375rem;
  transition: all 0.2s;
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
}
.error-msg {
  margin-top: 0.25rem;
  font-size: 0.75rem;
  color: rgb(239, 68, 68);
}
.text-required {
  color: v-bind('primaryColor');
}

/* Peso da pergunta — um badge discreto no canto do formulário, não um campo
   de formulário completo (é metadado secundário, não o foco da tela). */
.score-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.3125rem;
  flex-shrink: 0;
  height: 2rem;
  padding: 0 0.875rem;
  border-radius: var(--radius-full);
  background-color: rgb(244, 244, 245);
  cursor: text;
  transition:
    background-color 0.15s,
    box-shadow 0.15s;
}
.dark .score-badge {
  background-color: rgb(39, 39, 42);
}
.score-badge:focus-within {
  box-shadow: 0 0 0 2px v-bind('primaryColor + "40"');
}
.score-badge-error {
  box-shadow: 0 0 0 1.5px rgb(239, 68, 68);
}

.score-badge-input {
  width: 2.25rem;
  background: transparent;
  border: none;
  outline: none;
  font-size: 0.9375rem;
  font-weight: 600;
  line-height: 1;
  color: rgb(24, 24, 27);
  text-align: right;
}
.score-badge-input::-webkit-outer-spin-button,
.score-badge-input::-webkit-inner-spin-button {
  -webkit-appearance: none;
  margin: 0;
}
.dark .score-badge-input {
  color: rgb(244, 244, 245);
}

.score-badge-suffix {
  font-size: 0.75rem;
  font-weight: 500;
  line-height: 1;
  color: rgb(161, 161, 170);
}

/* Linha de alternativa: mesmo padding/altura/raio do .input-field, só que com
   o seletor de correta embutido como um "prefixo" em vez de campo à parte. */
.option-row {
  display: flex;
  align-items: flex-start;
  gap: 0.625rem;
  padding: 0.5rem 0.625rem;
  border: 1px solid rgb(212, 212, 216);
  border-radius: var(--radius-sm);
  background-color: white;
  transition: all 0.15s;
}
.option-row:focus-within {
  border-color: v-bind('primaryColor');
  box-shadow: 0 0 0 2px v-bind('primaryColor + "20"');
}
.dark .option-row {
  background-color: rgb(39, 39, 42);
  border-color: rgb(82, 82, 91);
}

.option-row-correct {
  border-color: v-bind('primaryColor');
  background-color: v-bind('primaryColor + "08"');
}
.dark .option-row-correct {
  background-color: v-bind('primaryColor + "14"');
}

.option-marker {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 1.25rem;
  height: 1.25rem;
  margin-top: 0.0625rem; /* alinha com a primeira linha do texto quando ele cresce */
  border: 1.5px solid rgb(180, 180, 186);
  color: white;
  transition: all 0.15s;
}
.option-marker:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}
.option-marker-radio {
  border-radius: var(--radius-full);
}
.option-marker-checkbox {
  border-radius: var(--radius-xs);
}
.dark .option-marker {
  border-color: rgb(96, 96, 102);
}

.option-row-correct .option-marker {
  background-color: v-bind('primaryColor');
  border-color: v-bind('primaryColor');
}

.option-input {
  display: block;
  width: 100%;
  resize: none;
  overflow: hidden;
  background: transparent;
  border: none;
  outline: none;
  font-family: inherit;
  font-size: 0.875rem;
  line-height: 1.375rem;
  color: rgb(24, 24, 27);
}
.option-input::placeholder {
  color: rgb(161, 161, 170);
}
.dark .option-input {
  color: rgb(244, 244, 245);
}

.option-remove {
  flex-shrink: 0;
  margin-top: 0.1875rem; /* alinha com a primeira linha do texto quando ele cresce */
  color: rgb(180, 180, 186);
  transition: color 0.15s;
}
.option-remove:hover {
  color: rgb(239, 68, 68);
}

/* Auto-crescimento: um ::after invisível espelha o texto pra dimensionar a
   grid, e o textarea real ocupa a mesma célula — cresce junto sem precisar
   medir altura via JS. https://css-tricks.com/the-cleanest-trick-for-autogrowing-textareas/ */
.grow-wrap {
  display: grid;
}
.grow-wrap::after {
  content: attr(data-replicated-value) ' ';
  white-space: pre-wrap;
  visibility: hidden;
}
.grow-wrap > textarea,
.grow-wrap::after {
  grid-area: 1 / 1 / 2 / 2;
  font-family: inherit;
  font-size: 0.875rem;
  line-height: 1.375rem;
  box-sizing: border-box;
}

/* O ::after precisa do mesmo padding/borda do textarea real (.input-field)
   pra calcular a mesma altura — senão a grid cresce fora de proporção. */
.question-grow-wrap::after {
  padding: 0.5rem 0.75rem;
  border: 1px solid transparent;
}

.option-grow-wrap {
  flex: 1;
  min-width: 0;
}

.question-save-button {
  background-color: v-bind('primaryColor');
  border-radius: var(--radius-md);
}
.question-save-button:hover:not(:disabled) {
  filter: brightness(0.9);
}

/* Footer */
.footer-cancel {
  font-size: 0.9375rem;
  font-weight: 500;
  color: rgb(113, 113, 122);
  padding: 0.5rem 0.875rem;
  border-radius: var(--radius-md);
  transition:
    color 0.15s,
    background 0.15s;
}
.footer-cancel:hover {
  color: rgb(24, 24, 27);
  background: rgb(244, 244, 245);
}
.dark .footer-cancel {
  color: rgb(161, 161, 170);
}
.dark .footer-cancel:hover {
  color: rgb(244, 244, 245);
  background: rgb(39, 39, 42);
}

.footer-primary {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.625rem 1.375rem;
  font-size: 0.9375rem;
  font-weight: 600;
  color: white;
  background-color: v-bind('primaryColor');
  border-radius: var(--radius-md);
  transition: all 0.18s;
}
.footer-primary:hover:not(:disabled) {
  filter: brightness(0.92);
  transform: translateY(-1px);
  box-shadow: 0 4px 14px v-bind('primaryColor + "50"');
}
.footer-primary:disabled {
  opacity: 0.45;
  cursor: not-allowed;
  transform: none;
  box-shadow: none;
}

/* Step transition */
.step-enter-active,
.step-leave-active {
  transition:
    opacity 0.22s ease,
    transform 0.22s ease;
}
.step-enter-from {
  opacity: 0;
  transform: translateX(18px);
}
.step-leave-to {
  opacity: 0;
  transform: translateX(-18px);
}
</style>
