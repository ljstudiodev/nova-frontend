<template>
  <Teleport to="body">
    <div
      class="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-6"
    >
      <div class="modal-card" :class="step === 3 ? 'max-w-2xl' : 'max-w-xl'">
        <!-- ── Header ──────────────────────────────────────────────────── -->
        <div class="flex items-center justify-between px-8 pt-8 pb-0">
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
                Etapa {{ step + stepOffset }} de {{ 3 + stepOffset }}
              </p>
              <h3 class="text-xl font-bold text-zinc-900 dark:text-white leading-none">
                {{ stepTitle }}
              </h3>
            </div>
          </div>
          <!-- Dots de progresso -->
          <div class="flex items-center gap-2">
            <span
              v-for="n in 3 + stepOffset"
              :key="n"
              class="step-dot"
              :class="n === step + stepOffset ? 'step-dot-active' : ''"
            />
          </div>
        </div>

        <!-- ── Corpo com transição ────────────────────────────────────── -->
        <div class="px-8 pb-8 pt-7">
          <Transition name="step" mode="out-in">
            <!-- Etapa 1: Tipo de aula ───────────────────────────────── -->
            <div v-if="step === 1" key="step-1">
              <p class="text-base text-zinc-500 dark:text-zinc-400 mb-7">
                Qual o tipo de conteúdo desta aula?
              </p>
              <div class="grid grid-cols-2 gap-5">
                <button
                  @click="selectType('video')"
                  class="type-card"
                  :class="{ 'type-card-selected': lessonType === 'video' }"
                >
                  <span v-if="lessonType === 'video'" class="type-check"
                    ><Check class="w-3.5 h-3.5" :stroke-width="3"
                  /></span>
                  <div class="type-icon-wrap type-icon-video">
                    <svg class="w-12 h-12" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path
                        stroke-linecap="round"
                        stroke-linejoin="round"
                        stroke-width="1.5"
                        d="M15 10l4.553-2.069A1 1 0 0121 8.845v6.31a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z"
                      />
                    </svg>
                  </div>
                  <span class="type-label">Vídeo</span>
                  <span class="type-desc"
                    >Videoaula gravada em formato MP4, com até 1,5 GB de tamanho.</span
                  >
                </button>

                <button
                  @click="selectType('file')"
                  class="type-card"
                  :class="{ 'type-card-selected': lessonType === 'file' }"
                >
                  <span v-if="lessonType === 'file'" class="type-check"
                    ><Check class="w-3.5 h-3.5" :stroke-width="3"
                  /></span>
                  <div class="type-icon-wrap type-icon-file">
                    <svg class="w-12 h-12" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path
                        stroke-linecap="round"
                        stroke-linejoin="round"
                        stroke-width="1.5"
                        d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                      />
                    </svg>
                  </div>
                  <span class="type-label">Arquivo</span>
                  <span class="type-desc"
                    >Materiais de apoio em PDF ou ZIP, com até 2 MB por arquivo.</span
                  >
                </button>
              </div>
            </div>

            <!-- Etapa 2: Upload (vídeo ou arquivo) ─────────────────── -->
            <div v-else-if="step === 2" key="step-2">
              <p class="text-base text-zinc-500 dark:text-zinc-400 mb-5">
                <template v-if="lessonType === 'video'"
                  >Selecione o arquivo de vídeo da aula.</template
                >
                <template v-else>Selecione o(s) arquivo(s) de apoio da aula.</template>
              </p>

              <input
                ref="fileInputRef"
                type="file"
                :accept="lessonType === 'video' ? '.mp4' : '.pdf,.zip'"
                :multiple="lessonType === 'file'"
                class="hidden"
                @change="handleFileChange"
              />

              <!-- Drop zone: com um vídeo escolhido ela some (a aula tem um só vídeo); troca pelo botão do cartão. -->
              <div
                v-if="!hasVideo"
                class="dropzone"
                :class="{ 'dropzone-active': isDragging }"
                @dragover.prevent="isDragging = true"
                @dragleave.prevent="isDragging = false"
                @drop.prevent="handleDrop"
                @click="fileInputRef?.click()"
              >
                <div class="flex flex-col items-center gap-4 pointer-events-none">
                  <div class="dropzone-icon" :class="isDragging ? 'scale-110' : ''">
                    <svg
                      v-if="lessonType === 'video'"
                      class="w-10 h-10 text-zinc-400 dark:text-zinc-500"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        stroke-linecap="round"
                        stroke-linejoin="round"
                        stroke-width="1.5"
                        d="M15 10l4.553-2.069A1 1 0 0121 8.845v6.31a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z"
                      />
                    </svg>
                    <svg
                      v-else
                      class="w-10 h-10 text-zinc-400 dark:text-zinc-500"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        stroke-linecap="round"
                        stroke-linejoin="round"
                        stroke-width="1.5"
                        d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"
                      />
                    </svg>
                  </div>
                  <div class="text-center">
                    <p class="text-base font-medium text-zinc-700 dark:text-zinc-300">
                      {{ isDragging ? 'Solte aqui' : 'Arraste ou clique para selecionar' }}
                    </p>
                    <p class="text-sm text-zinc-400 dark:text-zinc-500 mt-1">
                      <template v-if="lessonType === 'video'">MP4 · máx. 1,5 GB</template>
                      <template v-else>PDF ou ZIP · máx. 2 MB por arquivo</template>
                    </p>
                  </div>
                </div>
              </div>

              <!-- Lista de arquivos selecionados -->
              <ul v-if="selectedFiles.length" class="mt-4 space-y-2.5">
                <li v-for="file in selectedFiles" :key="file.name" class="selected-file-item">
                  <div class="flex items-center gap-3 flex-1 min-w-0">
                    <!-- Thumbnail de vídeo inline se existir -->
                    <video
                      v-if="lessonType === 'video' && mediaObjectUrl"
                      :src="mediaObjectUrl"
                      class="w-14 h-9 object-cover rounded flex-shrink-0 bg-zinc-800"
                      preload="metadata"
                      muted
                    />
                    <svg
                      v-else
                      class="w-5 h-5 flex-shrink-0 text-zinc-400"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        stroke-linecap="round"
                        stroke-linejoin="round"
                        stroke-width="2"
                        d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                      />
                    </svg>
                    <span class="text-sm text-zinc-700 dark:text-zinc-300 truncate">{{
                      file.name
                    }}</span>
                  </div>
                  <span class="text-sm text-zinc-400 flex-shrink-0">{{
                    formatBytes(file.size)
                  }}</span>
                  <button
                    v-if="lessonType === 'video'"
                    type="button"
                    class="file-replace-btn"
                    data-testid="replace-video"
                    @click.stop="fileInputRef?.click()"
                  >
                    Trocar vídeo
                  </button>
                  <button @click.stop="removeFile(file)" class="file-remove-btn" title="Remover">
                    <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path
                        stroke-linecap="round"
                        stroke-linejoin="round"
                        stroke-width="2"
                        d="M6 18L18 6M6 6l12 12"
                      />
                    </svg>
                  </button>
                </li>
              </ul>

              <p
                v-if="dropNotice"
                class="mt-3 text-sm text-amber-600 dark:text-amber-400"
                data-testid="drop-notice"
              >
                {{ dropNotice }}
              </p>

              <ul v-if="stepErrors.length" class="mt-4 space-y-1.5">
                <li v-for="err in stepErrors" :key="err" class="error-line">{{ err }}</li>
              </ul>
            </div>

            <!-- Etapa 3: Preview + Nome ─────────────────────────────── -->
            <div v-else-if="step === 3" key="step-3">
              <!-- Preview de vídeo -->
              <div v-if="lessonType === 'video'" class="preview-video-card">
                <div class="aspect-video relative bg-zinc-900 rounded-t-xl overflow-hidden">
                  <video
                    v-if="mediaObjectUrl"
                    :src="mediaObjectUrl"
                    controls
                    preload="metadata"
                    class="absolute inset-0 w-full h-full object-contain"
                  />
                  <div v-else class="absolute inset-0 flex items-center justify-center">
                    <div
                      class="w-20 h-20 rounded-full bg-white/10 border border-white/15 flex items-center justify-center"
                    >
                      <svg
                        class="w-10 h-10 text-white ml-1"
                        fill="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path d="M8 5v14l11-7z" />
                      </svg>
                    </div>
                  </div>
                </div>
                <div class="px-6 pt-4 pb-5 bg-zinc-900 rounded-b-xl">
                  <h4 class="text-white font-semibold text-lg leading-tight">
                    {{ lessonName || 'Título da aula' }}
                  </h4>
                  <div class="flex items-center gap-2.5 mt-4">
                    <div
                      class="w-9 h-9 rounded-full bg-zinc-700 flex items-center justify-center text-white text-sm font-bold flex-shrink-0"
                    >
                      {{ professorInitial }}
                    </div>
                    <div>
                      <p class="text-white text-sm font-medium leading-none">{{ professorName }}</p>
                      <p class="text-zinc-500 text-xs mt-0.5 leading-none">Instrutor</p>
                    </div>
                  </div>
                </div>
              </div>

              <!-- Preview de arquivo -->
              <div v-else class="preview-file-card">
                <!-- PDF embed -->
                <div
                  v-if="isPdf && mediaObjectUrl"
                  class="rounded-xl overflow-hidden border border-zinc-200 dark:border-zinc-700"
                  style="height: 300px"
                >
                  <iframe :src="mediaObjectUrl" class="w-full h-full" title="Preview do PDF" />
                </div>
                <!-- ZIP ou PDF sem blob URL -->
                <div v-else class="file-preview-icon-card">
                  <div
                    v-if="isPdf"
                    class="file-type-icon bg-red-50 dark:bg-red-900/20 text-red-500"
                  >
                    <svg class="w-14 h-14" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path
                        stroke-linecap="round"
                        stroke-linejoin="round"
                        stroke-width="1.5"
                        d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                      />
                    </svg>
                  </div>
                  <div
                    v-else
                    class="file-type-icon bg-amber-50 dark:bg-amber-900/20 text-amber-500"
                  >
                    <svg class="w-14 h-14" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path
                        stroke-linecap="round"
                        stroke-linejoin="round"
                        stroke-width="1.5"
                        d="M5 8h14M5 8a2 2 0 110-4h14a2 2 0 110 4M5 8v10a2 2 0 002 2h10a2 2 0 002-2V8m-9 4h4"
                      />
                    </svg>
                  </div>
                  <div class="text-center">
                    <p class="font-semibold text-zinc-800 dark:text-zinc-200 text-base">
                      {{ selectedFile?.name }}
                    </p>
                    <p class="text-sm text-zinc-500 mt-1">
                      {{ formatBytes(selectedFile?.size) }}
                      <span v-if="selectedFiles.length > 1">
                        · +{{ selectedFiles.length - 1 }} arquivo(s)</span
                      >
                    </p>
                  </div>
                </div>
              </div>

              <!-- Input do nome -->
              <div class="mt-6">
                <FormInput
                  id="wizard-lesson-name"
                  v-model="lessonName"
                  :icon="formIcons.pencil"
                  label="Nome da aula"
                  placeholder="Ex: Introdução ao Módulo"
                  required
                  autofocus
                  @keyup.enter="handleCreate"
                />
              </div>
            </div>
          </Transition>
        </div>

        <!-- ── Footer ─────────────────────────────────────────────────── -->
        <div
          class="flex items-center justify-between px-8 py-5 border-t border-zinc-100 dark:border-zinc-700"
        >
          <button @click="handleClose" class="footer-cancel">Cancelar</button>

          <div class="flex items-center gap-3">
            <button
              v-if="step === 1"
              :disabled="!lessonType"
              @click="goToUpload"
              class="footer-primary"
            >
              Continuar
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="2"
                  d="M9 5l7 7-7 7"
                />
              </svg>
            </button>

            <button v-else-if="step === 2" @click="goToPreview" class="footer-primary">
              Continuar
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="2"
                  d="M9 5l7 7-7 7"
                />
              </svg>
            </button>

            <button
              v-else-if="step === 3"
              :disabled="!lessonName.trim() || isCreating"
              @click="handleCreate"
              class="footer-primary"
            >
              <svg v-if="isCreating" class="animate-spin w-4 h-4" fill="none" viewBox="0 0 24 24">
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
              {{ isCreating ? 'Criando...' : 'Criar Aula' }}
            </button>
          </div>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script setup>
import { ref, computed, watch, onUnmounted } from 'vue'
import { Check } from 'lucide-vue-next'
import { FormInput } from '@/components/forms'
import { formIcons } from '@/config/formIcons'
import { provideFormFieldStyle } from '@/composables/useFormFieldStyle'
import { useTenantColors } from '@/composables/useTenantColors'
import { useLessonCreateWizard } from '@/composables/useLessonCreateWizard'

// White dialog: fields keep their border, with the label sitting on it.
provideFormFieldStyle({ floating: true, flat: false })

const { primaryColor } = useTenantColors()

const props = defineProps({
  nodeId: { type: [String, Number], required: true },
  moduleName: { type: String, default: '' },
  /** 1 quando o wizard vem depois do passo de escolha (aula ou prova): desloca a contagem de etapas. */
  stepOffset: { type: Number, default: 0 },
})

const emit = defineEmits(['close', 'lesson-created', 'back'])

// ── Composable ────────────────────────────────────────────────────────────────
const nodeIdRef = computed(() => props.nodeId)

const {
  step,
  lessonType,
  selectedFiles,
  lessonName,
  stepErrors,
  isCreating,
  professorName,
  professorInitial,
  selectedFile,
  isPdf,
  selectType,
  goToUpload,
  goBack,
  goToPreview,
  createLesson,
  reset,
} = useLessonCreateWizard(nodeIdRef)

// ── Títulos por etapa ─────────────────────────────────────────────────────────
const stepTitle = computed(() => {
  if (step.value === 1) return 'Nova Aula'
  if (step.value === 2)
    return lessonType.value === 'video' ? 'Upload do Vídeo' : 'Upload do Arquivo'
  return 'Detalhes da Aula'
})

// ── File picker — drag & drop ─────────────────────────────────────────────────
const fileInputRef = ref(null)
const isDragging = ref(false)

// A aula tem um só vídeo; já os arquivos de apoio podem ser vários.
const hasVideo = computed(() => lessonType.value === 'video' && selectedFiles.value.length > 0)
const dropNotice = ref('')

const setFiles = (files) => {
  dropNotice.value = ''
  if (!files.length) return
  if (lessonType.value === 'video') {
    if (files.length > 1) dropNotice.value = 'Uma aula tem um só vídeo: usamos o primeiro arquivo.'
    selectedFiles.value = files.slice(0, 1)
  } else {
    selectedFiles.value = files
  }
}

const handleFileChange = (event) => {
  setFiles(Array.from(event.target.files))
  event.target.value = '' // permite escolher o mesmo arquivo de novo
}

const handleDrop = (event) => {
  isDragging.value = false
  setFiles(Array.from(event.dataTransfer.files))
}

const removeFile = (file) => {
  dropNotice.value = ''
  selectedFiles.value = selectedFiles.value.filter((f) => f !== file)
}

// ── Blob URL para preview (vídeo MP4 ou PDF) ──────────────────────────────────
const mediaObjectUrl = ref(null)

const _revokeMediaUrl = () => {
  if (mediaObjectUrl.value) {
    URL.revokeObjectURL(mediaObjectUrl.value)
    mediaObjectUrl.value = null
  }
}

watch(selectedFile, (file) => {
  _revokeMediaUrl()
  if (!file) return
  // Cria blob URL para vídeo MP4 e para PDF
  const name = file.name.toLowerCase()
  if (name.endsWith('.mp4') || name.endsWith('.pdf')) {
    mediaObjectUrl.value = URL.createObjectURL(file)
  }
})

onUnmounted(_revokeMediaUrl)

// ── Ações ─────────────────────────────────────────────────────────────────────
// Na primeira etapa, com o passo de escolha antes, voltar devolve ao passo de escolha.
const onBack = () => {
  if (step.value === 1 && props.stepOffset) {
    _revokeMediaUrl()
    reset()
    emit('back')
    return
  }
  goBack()
}

const handleClose = () => {
  _revokeMediaUrl()
  reset()
  emit('close')
}

const handleCreate = async () => {
  if (!lessonName.value.trim() || isCreating.value) return
  try {
    const newLesson = await createLesson()
    emit('lesson-created', newLesson)
    _revokeMediaUrl()
    reset()
    emit('close')
  } catch {
    // createLesson lança quando o POST /lessons falha — não fecha o modal
  }
}

// ── Utils ─────────────────────────────────────────────────────────────────────
const formatBytes = (bytes) => {
  if (!bytes) return ''
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}
</script>

<style scoped>
.modal-card {
  background-color: white;
  border-radius: 1.25rem;
  box-shadow: 0 25px 60px -12px rgb(0 0 0 / 0.45);
  border: 1px solid rgb(228, 228, 231);
  width: 100%;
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
  border-radius: 9999px;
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
  border-radius: 0.5rem;
  color: rgb(113, 113, 122);
  transition: all 0.15s;
}
.btn-back:hover {
  background-color: rgb(244, 244, 245);
  color: rgb(24, 24, 27);
}
.dark .btn-back:hover {
  background-color: rgb(39, 39, 42);
  color: rgb(244, 244, 245);
}

/* Type cards (Etapa 1) */
.type-card {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1rem;
  padding: 2rem 1.5rem;
  border: 1.5px solid rgb(228, 228, 231);
  border-radius: 1rem;
  transition: all 0.18s;
  cursor: pointer;
}
.type-card:hover {
  border-color: v-bind('primaryColor');
  box-shadow: 0 0 0 3px v-bind('primaryColor + "20"');
  transform: translateY(-2px);
}
.dark .type-card {
  border-color: rgb(63, 63, 70);
}
.dark .type-card:hover {
  border-color: v-bind('primaryColor');
  box-shadow: 0 0 0 3px v-bind('primaryColor + "30"');
}

/* Selecionado: cartão cheio na cor do tenant, ícone e texto brancos (igual ao passo de escolha). */
.type-card-selected,
.type-card-selected:hover,
.dark .type-card-selected {
  border-color: transparent;
  background-image: linear-gradient(160deg, rgb(255 255 255 / 0.16), rgb(255 255 255 / 0) 55%);
  background-color: v-bind('primaryColor');
  box-shadow: none;
  transform: translateY(-2px);
}
.type-card-selected .type-icon-wrap,
.dark .type-card-selected .type-icon-wrap {
  background-color: rgb(255 255 255 / 0.2);
  color: white;
}
.type-card-selected .type-label,
.dark .type-card-selected .type-label {
  color: white;
}
.type-card-selected .type-desc,
.dark .type-card-selected .type-desc {
  color: rgb(255 255 255 / 0.85);
}

.type-check {
  position: absolute;
  top: 0.75rem;
  right: 0.75rem;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 1.375rem;
  height: 1.375rem;
  border-radius: 9999px;
  background-color: white;
  color: v-bind('primaryColor');
  box-shadow: 0 2px 6px rgb(0 0 0 / 0.18);
}

.type-icon-wrap {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 5.5rem;
  height: 5.5rem;
  border-radius: 1.25rem;
}
.type-icon-video {
  background-color: rgb(219, 234, 254);
  color: rgb(29, 78, 216);
}
.dark .type-icon-video {
  background-color: rgba(30, 58, 138, 0.3);
  color: rgb(147, 197, 253);
}
.type-icon-file {
  background-color: rgb(209, 250, 229);
  color: rgb(5, 150, 105);
}
.dark .type-icon-file {
  background-color: rgba(6, 78, 59, 0.3);
  color: rgb(110, 231, 183);
}

.type-label {
  font-size: 1.0625rem;
  font-weight: 600;
  color: rgb(24, 24, 27);
}
.dark .type-label {
  color: rgb(244, 244, 245);
}
.type-desc {
  font-size: 0.8125rem;
  color: rgb(161, 161, 170);
  text-align: center;
  line-height: 1.4;
}

/* Dropzone (Etapa 2) */
.dropzone {
  border: 2px dashed rgb(212, 212, 216);
  border-radius: 1rem;
  padding: 3rem 2rem;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all 0.18s;
  background: rgb(250, 250, 250);
}
.dropzone:hover {
  border-color: v-bind('primaryColor');
  background: v-bind('primaryColor + "08"');
}
.dropzone-active {
  border-color: v-bind('primaryColor');
  background: v-bind('primaryColor + "10"');
  transform: scale(1.01);
}
.dark .dropzone {
  border-color: rgb(82, 82, 91);
  background: rgb(39, 39, 42);
}
.dark .dropzone:hover {
  border-color: v-bind('primaryColor');
  background: v-bind('primaryColor + "12"');
}

.dropzone-icon {
  width: 5rem;
  height: 5rem;
  border-radius: 1rem;
  background: white;
  border: 1px solid rgb(228, 228, 231);
  display: flex;
  align-items: center;
  justify-content: center;
  transition: transform 0.18s;
}
.dark .dropzone-icon {
  background: rgb(24, 24, 27);
  border-color: rgb(63, 63, 70);
}

/* File list */
.selected-file-item {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 0.5rem 0.875rem;
  background: rgb(244, 244, 245);
  border-radius: 0.625rem;
  border: 1px solid rgb(228, 228, 231);
}
.dark .selected-file-item {
  background: rgb(39, 39, 42);
  border-color: rgb(63, 63, 70);
}

.file-replace-btn {
  flex-shrink: 0;
  padding: 0.25rem 0.625rem;
  font-size: 0.8125rem;
  font-weight: 600;
  border-radius: 0.375rem;
  color: v-bind('primaryColor');
  transition: background-color 0.15s;
}
.file-replace-btn:hover {
  background-color: v-bind('primaryColor + "14"');
}

.file-remove-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 1.5rem;
  height: 1.5rem;
  border-radius: 0.375rem;
  color: rgb(161, 161, 170);
  flex-shrink: 0;
  transition: all 0.15s;
}
.file-remove-btn:hover {
  background: rgb(228, 228, 231);
  color: rgb(63, 63, 70);
}
.dark .file-remove-btn:hover {
  background: rgb(63, 63, 70);
  color: rgb(212, 212, 216);
}

/* Preview vídeo (Etapa 3) */
.preview-video-card {
  border-radius: 0.875rem;
  overflow: hidden;
  border: 1px solid rgb(228, 228, 231);
}
.dark .preview-video-card {
  border-color: rgb(63, 63, 70);
}

/* Preview arquivo (Etapa 3) */
.preview-file-card {
  border-radius: 0.875rem;
  overflow: hidden;
}
.file-preview-icon-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1.25rem;
  padding: 3rem 2rem;
  background: rgb(250, 250, 250);
  border-radius: 0.875rem;
  border: 1px solid rgb(228, 228, 231);
}
.dark .file-preview-icon-card {
  background: rgb(39, 39, 42);
  border-color: rgb(63, 63, 70);
}
.file-type-icon {
  width: 6rem;
  height: 6rem;
  border-radius: 1.25rem;
  display: flex;
  align-items: center;
  justify-content: center;
}

.text-required {
  color: v-bind('primaryColor');
}

/* Footer */
.footer-cancel {
  font-size: 0.9375rem;
  font-weight: 500;
  color: rgb(113, 113, 122);
  padding: 0.5rem 0.875rem;
  border-radius: 0.5rem;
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
  border-radius: 0.75rem;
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

/* Erros */
.error-line {
  font-size: 0.8125rem;
  color: rgb(220, 38, 38);
  display: flex;
  align-items: flex-start;
  gap: 0.375rem;
}
.dark .error-line {
  color: rgb(252, 165, 165);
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
