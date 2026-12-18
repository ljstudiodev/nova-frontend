<template>
  <div class="min-h-screen py-8 px-4 sm:px-6 lg:px-8">
    <div class="max-w-3xl mx-auto">
      <div class="bg-white dark:bg-zinc-750 rounded-lg shadow-md dark:shadow-xl dark:shadow-black/25 border border-zinc-200 dark:border-zinc-600 p-6 sm:p-8">
        <div class="mb-8">
          <router-link
            v-if="currentStep === 1"
            :to="{ name: 'course-edit', params: { id: courseId } }"
            class="back-link inline-flex items-center gap-2 transition-colors mb-6 group"
          >
            <svg class="w-5 h-5 transition-transform group-hover:-translate-x-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
            <span class="text-sm font-medium">Cancelar</span>
          </router-link>
          <button
            v-else
            type="button"
            @click="goBack"
            class="back-link inline-flex items-center gap-2 transition-colors mb-6 group"
          >
            <svg class="w-5 h-5 transition-transform group-hover:-translate-x-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
            <span class="text-sm font-medium">Voltar</span>
          </button>

          <h1 class="text-2xl font-semibold text-zinc-900 dark:text-zinc-100">Nova Prova Final</h1>
        </div>

        <div v-if="isLoadingExam" class="flex justify-center py-20">
          <LoadingSpinner />
        </div>

        <div v-else-if="loadError" class="flex flex-col items-center gap-4 py-20 text-center">
          <p class="text-sm text-zinc-500 dark:text-zinc-400">
            Não foi possível carregar a prova. Tente novamente.
          </p>
          <button
            type="button"
            @click="loadExistingExam"
            class="next-button px-5 py-2.5 text-sm font-medium text-white rounded-lg transition"
          >
            Tentar novamente
          </button>
        </div>

        <template v-else>
        <!-- ── Stepper ─────────────────────────────────────────────────────── -->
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
                class="w-8 h-8 rounded-full flex items-center justify-center text-sm font-semibold transition-colors"
                :class="circleClass(idx + 1)"
                :style="circleStyle(idx + 1)"
              >
                <svg v-if="idx + 1 < currentStep" class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="3" d="M5 13l4 4L19 7" />
                </svg>
                <span v-else>{{ idx + 1 }}</span>
              </div>
              <span
                class="text-xs font-medium text-center"
                :class="idx + 1 === currentStep ? 'text-zinc-900 dark:text-zinc-100' : 'text-zinc-400 dark:text-zinc-500'"
              >
                {{ stepDef.title }}
              </span>
            </div>
          </div>
        </div>

        <div class="mb-6">
          <h2 class="text-lg font-bold text-zinc-900 dark:text-white">{{ steps[currentStep - 1].title }}</h2>
          <p class="text-sm text-zinc-500 dark:text-zinc-400 mt-1">{{ steps[currentStep - 1].subtitle }}</p>
        </div>

        <Transition name="step" mode="out-in">
          <!-- ── Etapa 1: Informações ─────────────────────────────────── -->
          <div v-if="currentStep === 1" key="step-1" class="space-y-5">
            <div>
              <label class="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2">
                Nome da Prova <span class="text-red-600">*</span>
              </label>
              <input
                ref="nameInput"
                v-model="form.name"
                type="text"
                placeholder="Ex: Prova Final do Curso"
                class="w-full px-4 py-2.5 bg-white dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-600 rounded-lg text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 focus:outline-none focus:ring-2 focus:ring-zinc-900 dark:focus:ring-zinc-100 focus:border-transparent transition"
                :class="{ 'border-red-600 ring-2 ring-red-600 dark:border-red-500 dark:ring-red-500': errors.name }"
              />
              <p v-if="errors.name" class="mt-1.5 text-sm text-red-600 dark:text-red-400">{{ errors.name }}</p>
            </div>

            <div>
              <label class="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2">
                Descrição <span class="text-red-600">*</span>
              </label>
              <textarea
                v-model="form.description"
                rows="3"
                placeholder="Descreva o objetivo e conteúdo da prova"
                class="w-full px-4 py-2.5 bg-white dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-600 rounded-lg text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 focus:outline-none focus:ring-2 focus:ring-zinc-900 dark:focus:ring-zinc-100 focus:border-transparent transition resize-none"
                :class="{ 'border-red-600 ring-2 ring-red-600 dark:border-red-500 dark:ring-red-500': errors.description }"
              />
              <p v-if="errors.description" class="mt-1.5 text-sm text-red-600 dark:text-red-400">{{ errors.description }}</p>
            </div>
          </div>

          <!-- ── Etapa 2: Configurações ───────────────────────────────── -->
          <div v-else-if="currentStep === 2" key="step-2" class="space-y-5">
            <div class="grid grid-cols-1 md:grid-cols-3 gap-5">
              <div>
                <label class="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2">
                  Duração <span class="text-red-600">*</span>
                </label>
                <div class="relative">
                  <input
                    v-model.number="form.duration_minutes"
                    type="number"
                    min="1"
                    placeholder="60"
                    class="w-full pl-4 pr-12 py-2.5 bg-white dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-600 rounded-lg text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 focus:outline-none focus:ring-2 focus:ring-zinc-900 dark:focus:ring-zinc-100 focus:border-transparent transition"
                    :class="{ 'border-red-600 ring-2 ring-red-600 dark:border-red-500 dark:ring-red-500': errors.duration_minutes }"
                  />
                  <span class="absolute right-4 top-1/2 -translate-y-1/2 text-sm text-zinc-400 dark:text-zinc-500">
                    min
                  </span>
                </div>
                <p v-if="errors.duration_minutes" class="mt-1.5 text-sm text-red-600 dark:text-red-400">{{ errors.duration_minutes }}</p>
              </div>

              <div>
                <label class="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2">
                  Nota mínima para aprovação <span class="text-red-600">*</span>
                </label>
                <div class="relative">
                  <input
                    v-model.number="form.passing_score"
                    type="number"
                    min="0"
                    max="100"
                    step="0.1"
                    placeholder="70"
                    class="w-full pl-4 pr-12 py-2.5 bg-white dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-600 rounded-lg text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 focus:outline-none focus:ring-2 focus:ring-zinc-900 dark:focus:ring-zinc-100 focus:border-transparent transition"
                    :class="{ 'border-red-600 ring-2 ring-red-600 dark:border-red-500 dark:ring-red-500': errors.passing_score }"
                  />
                  <span class="absolute right-4 top-1/2 -translate-y-1/2 text-sm text-zinc-400 dark:text-zinc-500">
                    /100
                  </span>
                </div>
                <p v-if="errors.passing_score" class="mt-1.5 text-sm text-red-600 dark:text-red-400">{{ errors.passing_score }}</p>
              </div>

              <div>
                <label class="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2">
                  Máximo de tentativas <span class="text-red-600">*</span>
                </label>
                <input
                  v-model.number="form.max_attempts"
                  type="number"
                  min="1"
                  placeholder="3"
                  class="w-full px-4 py-2.5 bg-white dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-600 rounded-lg text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 focus:outline-none focus:ring-2 focus:ring-zinc-900 dark:focus:ring-zinc-100 focus:border-transparent transition"
                  :class="{ 'border-red-600 ring-2 ring-red-600 dark:border-red-500 dark:ring-red-500': errors.max_attempts }"
                />
                <p v-if="errors.max_attempts" class="mt-1.5 text-sm text-red-600 dark:text-red-400">{{ errors.max_attempts }}</p>
              </div>
            </div>
          </div>

          <!-- ── Etapa 3: Perguntas ───────────────────────────────────── -->
          <div v-else-if="currentStep === 3" key="step-3">
            <div v-if="questions.length > 0" class="flex justify-end mb-4">
              <button
                type="button"
                @click="startCreateQuestion"
                class="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-zinc-700 dark:text-zinc-200 bg-zinc-100 dark:bg-zinc-700 hover:bg-zinc-200 dark:hover:bg-zinc-600 rounded-lg transition"
              >
                <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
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
                <span class="flex-shrink-0 w-6 h-6 rounded-full bg-zinc-200 dark:bg-zinc-600 flex items-center justify-center text-xs font-bold text-zinc-600 dark:text-zinc-300">
                  {{ idx + 1 }}
                </span>
                <div class="flex-1 min-w-0">
                  <p class="text-sm text-zinc-900 dark:text-white break-words">{{ q.question }}</p>
                  <div class="flex gap-2 mt-1">
                    <span class="text-xs px-1.5 py-0.5 rounded bg-zinc-200 dark:bg-zinc-600 text-zinc-600 dark:text-zinc-300">{{ questionTypeLabel(q.question_type) }}</span>
                    <span class="text-xs px-1.5 py-0.5 rounded bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300">{{ q.score }} pts</span>
                  </div>
                </div>
                <div class="flex-shrink-0 flex items-center gap-1">
                  <button type="button" @click="startEditQuestion(q)" class="p-1 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 transition-colors">
                    <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                    </svg>
                  </button>
                  <button type="button" @click="deleteQuestion(q.id)" class="p-1 text-zinc-400 hover:text-red-500 transition-colors">
                    <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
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
              <svg class="w-16 h-16 mx-auto text-zinc-400 dark:text-zinc-500 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="2"
                  d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
              <h3 class="text-lg font-medium text-zinc-900 dark:text-white mb-2">Nenhuma pergunta criada</h3>
              <p class="text-sm text-zinc-500 dark:text-zinc-400 mb-6">
                Você pode adicionar agora ou pular e criar as perguntas depois
              </p>
              <button
                type="button"
                @click="startCreateQuestion"
                class="question-save-button inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white transition"
              >
                <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                </svg>
                Criar Primeira Pergunta
              </button>
            </div>

            <!-- Formulário de nova/edição de pergunta -->
            <div v-if="showQuestionForm" class="border border-dashed border-zinc-300 dark:border-zinc-500 rounded-lg p-4 space-y-4">
              <div class="flex items-center justify-between gap-2">
                <div class="flex items-center gap-2">
                  <button
                    v-if="questionStep === 2"
                    type="button"
                    @click="goBackToQuestionType"
                    class="q-btn-back"
                    title="Voltar ao tipo"
                  >
                    <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7" />
                    </svg>
                  </button>
                  <h4 class="text-sm font-semibold text-zinc-700 dark:text-zinc-300">
                    {{ editingQuestionId ? 'Editar Pergunta' : questionStep === 1 ? 'Qual o tipo da pergunta?' : 'Nova Pergunta' }}
                  </h4>
                </div>

                <!-- Peso da pergunta — discreto, num canto, não é o foco do formulário -->
                <label v-if="questionStep === 2" class="score-badge" :class="{ 'score-badge-error': qErrors.score }">
                  <input v-model.number="questionForm.score" type="number" min="0" step="0.5" placeholder="10" class="score-badge-input" />
                  <span class="score-badge-suffix">pts</span>
                </label>
              </div>
              <p v-if="qErrors.score" class="error-msg text-right">{{ qErrors.score }}</p>

              <!-- Sub-etapa 1: tipo (cards com ícone) -->
              <div v-if="questionStep === 1">
                <div class="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    @click="selectQuestionType('simple_choice')"
                    class="q-type-card"
                    :class="{ 'q-type-card-selected': questionForm.question_type === 'simple_choice' }"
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
                    :class="{ 'q-type-card-selected': questionForm.question_type === 'multiple_choice' }"
                  >
                    <div class="q-type-icon-wrap">
                      <ListChecks class="w-7 h-7" />
                    </div>
                    <span class="q-type-label">Múltiplas Respostas</span>
                    <span class="q-type-desc">Mais de uma opção pode estar certa</span>
                  </button>
                </div>

                <div class="flex justify-end gap-2 pt-3">
                  <button type="button" @click="cancelQuestionForm" class="px-3 py-1.5 text-sm text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 transition">Cancelar</button>
                  <button
                    type="button"
                    :disabled="!questionForm.question_type"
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
                  <div class="grow-wrap question-grow-wrap" :data-replicated-value="questionForm.question">
                    <textarea
                      v-model="questionForm.question"
                      rows="1"
                      placeholder="Escreve aqui a pergunta"
                      class="q-input-field resize-none"
                      :class="{ 'q-input-error': qErrors.question }"
                    />
                  </div>
                  <p v-if="qErrors.question" class="error-msg">{{ qErrors.question }}</p>
                </div>

                <!-- Alternativas + resposta correta numa lista só: marcar a
                     certa é clicar no seletor da própria linha. -->
                <div>
                  <div class="space-y-2">
                    <div
                      v-for="(option, idx) in questionForm.options"
                      :key="idx"
                      class="option-row"
                      :class="{ 'option-row-correct': isOptionCorrect(idx) }"
                    >
                      <button
                        type="button"
                        @click="toggleCorrectOption(idx)"
                        :disabled="!option.trim()"
                        class="option-marker"
                        :class="questionForm.question_type === 'multiple_choice' ? 'option-marker-checkbox' : 'option-marker-radio'"
                        :title="isOptionCorrect(idx) ? 'Resposta correta' : 'Marcar como correta'"
                      >
                        <Check v-if="isOptionCorrect(idx)" class="w-3 h-3" />
                      </button>
                      <div class="grow-wrap option-grow-wrap" :data-replicated-value="option">
                        <textarea
                          v-model="questionForm.options[idx]"
                          rows="1"
                          :placeholder="`Alternativa ${idx + 1}`"
                          class="option-input"
                        />
                      </div>
                      <button
                        v-if="questionForm.options.length > 1"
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
                  <p v-else-if="qErrors.correct_answer" class="error-msg">{{ qErrors.correct_answer }}</p>
                </div>

                <div class="flex justify-end gap-2 pt-1">
                  <button type="button" @click="cancelQuestionForm" class="px-3 py-1.5 text-sm text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 transition">Cancelar</button>
                  <button
                    type="button"
                    @click="editingQuestionId ? updateQuestion() : createQuestion()"
                    :disabled="isCreatingQuestion"
                    class="inline-flex items-center gap-2 px-3 py-1.5 text-sm font-medium text-white question-save-button transition disabled:opacity-50"
                  >
                    <svg v-if="isCreatingQuestion" class="animate-spin h-3.5 w-3.5" fill="none" viewBox="0 0 24 24">
                      <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"/>
                      <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"/>
                    </svg>
                    {{ isCreatingQuestion ? 'Salvando...' : editingQuestionId ? 'Salvar' : 'Adicionar' }}
                  </button>
                </div>
              </template>
            </div>
          </div>

          <!-- ── Etapa 4: Publicar ────────────────────────────────────── -->
          <div v-else key="step-4">
            <div class="grid grid-cols-2 gap-3 max-w-md mx-auto">
              <button
                type="button"
                @click="form.is_active = false"
                class="q-type-card"
                :class="{ 'q-type-card-selected': !form.is_active }"
              >
                <div class="q-type-icon-wrap">
                  <EyeOff class="w-7 h-7" />
                </div>
                <span class="q-type-label">Manter rascunho</span>
                <span class="q-type-desc">Fica oculta, publique quando quiser</span>
              </button>

              <button
                type="button"
                @click="form.is_active = true"
                class="q-type-card"
                :class="{ 'q-type-card-selected': form.is_active }"
              >
                <div class="q-type-icon-wrap">
                  <Rocket class="w-7 h-7" />
                </div>
                <span class="q-type-label">Publicar agora</span>
                <span class="q-type-desc">Visível para os alunos na hora</span>
              </button>
            </div>

            <div class="mt-4 flex items-start gap-3 p-4 rounded-lg bg-zinc-50 dark:bg-zinc-700/50 border border-zinc-200 dark:border-zinc-600 max-w-md mx-auto">
              <svg class="w-5 h-5 text-zinc-400 dark:text-zinc-500 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <p class="text-sm text-zinc-600 dark:text-zinc-400">
                Essa escolha não é definitiva — dá pra mudar quando quiser na tela de edição da prova.
              </p>
            </div>
          </div>
        </Transition>

        <!-- ── Rodapé de navegação ────────────────────────────────────── -->
        <div class="flex items-center justify-between gap-3 pt-8 mt-8 border-t border-zinc-200 dark:border-zinc-700">
          <button
            v-if="currentStep === 3"
            type="button"
            :disabled="showQuestionForm"
            @click="goNext"
            class="px-4 py-2 text-sm font-medium text-zinc-700 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-zinc-100 transition disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Pular
          </button>
          <span v-else />

          <button
            v-if="currentStep === 1"
            type="button"
            @click="goNext"
            class="next-button px-5 py-2.5 text-sm font-medium text-white rounded-lg transition"
          >
            Continuar
          </button>
          <button
            v-else-if="currentStep === 2"
            type="button"
            :disabled="isSaving"
            @click="goToQuestions"
            class="next-button px-5 py-2.5 text-sm font-medium text-white rounded-lg transition disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {{ isSaving ? 'Salvando...' : 'Continuar' }}
          </button>
          <button
            v-else-if="currentStep === 3"
            type="button"
            :disabled="showQuestionForm"
            :title="showQuestionForm ? 'Adicione ou cancele a pergunta em criação para continuar' : undefined"
            @click="goNext"
            class="next-button px-5 py-2.5 text-sm font-medium text-white rounded-lg transition disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Continuar
          </button>
          <button
            v-else
            type="button"
            :disabled="isSaving"
            @click="finish"
            class="next-button px-5 py-2.5 text-sm font-medium text-white rounded-lg transition disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {{ isSaving ? 'Publicando...' : form.is_active ? 'Publicar e Concluir' : 'Concluir' }}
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
import { ListChecks, ListTodo, Check, X, Rocket, EyeOff } from 'lucide-vue-next'
import { useTenantColors } from '@/composables/useTenantColors'
import { useToast } from '@/composables/useToast'
import { useExamWizard } from '@/composables/useExamWizard'
import { LoadingSpinner } from '@/components/feedback'

const { primaryColor } = useTenantColors()
const route = useRoute()
const router = useRouter()
const toast = useToast()
const nameInput = ref(null)

const courseId = computed(() => route.params.courseId)

const {
  currentStep,
  isSaving,
  isLoadingExam,
  loadError,
  form,
  errors,
  questions,
  showQuestionForm,
  questionStep,
  editingQuestionId,
  isCreatingQuestion,
  qErrors,
  questionForm,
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
  goNext,
  goBack,
  goToQuestions,
  loadExistingExam,
  finish,
} = useExamWizard({
  courseId,
  router,
  route,
  toast,
})

const steps = [
  { key: 'info', title: 'Informações', subtitle: 'Nome e descrição da prova' },
  { key: 'config', title: 'Configurações', subtitle: 'Duração, aprovação e tentativas' },
  { key: 'questions', title: 'Perguntas', subtitle: 'Adicione as perguntas da prova (opcional agora)' },
  { key: 'publish', title: 'Publicar', subtitle: 'Ative a prova para os alunos, ou deixe pra depois' },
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

onMounted(async () => {
  await loadExistingExam()
  if (currentStep.value === 1) {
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

/* ── Mini-wizard de pergunta (etapa 3) — mesmo padrão visual do NodeExamModal ── */

/* Voltar pro tipo da pergunta */
.q-btn-back {
  display: flex; align-items: center; justify-content: center;
  width: 1.75rem; height: 1.75rem;
  border-radius: 0.375rem;
  color: rgb(113, 113, 122);
  transition: all 0.15s;
  flex-shrink: 0;
}
.q-btn-back:hover { background-color: rgb(244, 244, 245); color: rgb(24, 24, 27); }
.dark .q-btn-back:hover { background-color: rgb(39, 39, 42); color: rgb(244, 244, 245); }

/* Cards de tipo de pergunta */
.q-type-card {
  display: flex; flex-direction: column; align-items: center;
  gap: 0.5rem; padding: 1.25rem 1rem;
  border: 1.5px solid rgb(228, 228, 231);
  border-radius: 0.75rem;
  transition: all 0.18s; cursor: pointer;
}
.q-type-card:hover {
  border-color: v-bind('primaryColor');
  box-shadow: 0 0 0 3px v-bind('primaryColor + "20"');
}
.dark .q-type-card { border-color: rgb(82, 82, 91); }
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
  display: flex; align-items: center; justify-content: center;
  width: 3rem; height: 3rem; border-radius: 0.75rem;
  background-color: rgb(244, 244, 245); color: rgb(113, 113, 122);
  transition: all 0.18s;
}
.dark .q-type-icon-wrap { background-color: rgb(39, 39, 42); color: rgb(161, 161, 170); }

.q-type-label { font-size: 0.875rem; font-weight: 600; color: rgb(24, 24, 27); }
.dark .q-type-label { color: rgb(244, 244, 245); }
.q-type-desc { font-size: 0.75rem; color: rgb(161, 161, 170); text-align: center; line-height: 1.3; }

.q-input-field {
  width: 100%;
  padding: 0.5rem 0.75rem;
  background-color: white;
  border: 1px solid rgb(212, 212, 216);
  border-radius: 0.5rem;
  color: rgb(24, 24, 27);
  font-size: 0.875rem;
  line-height: 1.375rem;
  transition: all 0.2s;
}
.q-input-field:focus {
  outline: none;
  border-color: v-bind('primaryColor');
  box-shadow: 0 0 0 2px v-bind('primaryColor + "40"');
}
.dark .q-input-field {
  background-color: rgb(39, 39, 42);
  border-color: rgb(82, 82, 91);
  color: rgb(244, 244, 245);
}
.dark .q-input-field:focus {
  border-color: v-bind('primaryColor');
  box-shadow: 0 0 0 2px v-bind('primaryColor + "60"');
}
.q-input-error { border-color: rgb(239, 68, 68) !important; }
.error-msg {
  margin-top: 0.25rem;
  font-size: 0.75rem;
  color: rgb(239, 68, 68);
}

/* Peso da pergunta — um badge discreto no canto do formulário */
.score-badge {
  display: inline-flex; align-items: center; justify-content: center; gap: 0.3125rem;
  flex-shrink: 0;
  height: 2rem;
  padding: 0 0.875rem;
  border-radius: 9999px;
  background-color: rgb(244, 244, 245);
  cursor: text;
  transition: background-color 0.15s, box-shadow 0.15s;
}
.dark .score-badge { background-color: rgb(39, 39, 42); }
.score-badge:focus-within { box-shadow: 0 0 0 2px v-bind('primaryColor + "40"'); }
.score-badge-error { box-shadow: 0 0 0 1.5px rgb(239, 68, 68); }

.score-badge-input {
  width: 2.25rem;
  background: transparent; border: none; outline: none;
  font-size: 0.9375rem; font-weight: 600; line-height: 1;
  color: rgb(24, 24, 27);
  text-align: right;
}
.score-badge-input::-webkit-outer-spin-button,
.score-badge-input::-webkit-inner-spin-button { -webkit-appearance: none; margin: 0; }
.dark .score-badge-input { color: rgb(244, 244, 245); }

.score-badge-suffix {
  font-size: 0.75rem; font-weight: 500; line-height: 1;
  color: rgb(161, 161, 170);
}

/* Linha de alternativa: seletor de correta embutido como "prefixo" */
.option-row {
  display: flex; align-items: flex-start; gap: 0.625rem;
  padding: 0.5rem 0.625rem;
  border: 1px solid rgb(212, 212, 216);
  border-radius: 0.5rem;
  background-color: white;
  transition: all 0.15s;
}
.option-row:focus-within {
  border-color: v-bind('primaryColor');
  box-shadow: 0 0 0 2px v-bind('primaryColor + "20"');
}
.dark .option-row { background-color: rgb(39, 39, 42); border-color: rgb(82, 82, 91); }

.option-row-correct {
  border-color: v-bind('primaryColor');
  background-color: v-bind('primaryColor + "08"');
}
.dark .option-row-correct { background-color: v-bind('primaryColor + "14"'); }

.option-marker {
  flex-shrink: 0;
  display: flex; align-items: center; justify-content: center;
  width: 1.25rem; height: 1.25rem;
  margin-top: 0.0625rem;
  border: 1.5px solid rgb(180, 180, 186);
  color: white;
  transition: all 0.15s;
}
.option-marker:disabled { opacity: 0.4; cursor: not-allowed; }
.option-marker-radio { border-radius: 9999px; }
.option-marker-checkbox { border-radius: 0.375rem; }
.dark .option-marker { border-color: rgb(96, 96, 102); }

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
  border: none; outline: none;
  font-family: inherit;
  font-size: 0.875rem;
  line-height: 1.375rem;
  color: rgb(24, 24, 27);
}
.option-input::placeholder { color: rgb(161, 161, 170); }
.dark .option-input { color: rgb(244, 244, 245); }

.option-remove {
  flex-shrink: 0;
  margin-top: 0.1875rem;
  color: rgb(180, 180, 186);
  transition: color 0.15s;
}
.option-remove:hover { color: rgb(239, 68, 68); }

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
  border-radius: 0.5rem;
}
.question-save-button:hover:not(:disabled) { filter: brightness(0.9); }
</style>
