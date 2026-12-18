<template>
  <Teleport to="body">
    <div
      class="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-6"
    >
      <div class="modal-card w-full max-w-2xl max-h-[90vh] flex flex-col">
        <!-- ── Header ──────────────────────────────────────────────────── -->
        <div class="px-8 pt-8 pb-0 flex-shrink-0">
          <p
            class="text-xs font-medium text-zinc-400 dark:text-zinc-500 uppercase tracking-widest mb-1"
          >
            {{ lesson.name }}
          </p>
          <h3 class="text-xl font-bold text-zinc-900 dark:text-white leading-none">
            Thumbnail da aula
          </h3>
        </div>

        <div class="overflow-y-auto flex-1 px-8 pb-6 pt-6 space-y-6">
          <!-- ── Prévia + recomendações ───────────────────────────────── -->
          <div class="grid grid-cols-1 sm:grid-cols-[minmax(0,1fr)_14rem] gap-5 items-start">
            <div>
              <div class="preview-frame" data-testid="thumb-preview">
                <img
                  v-if="thumbnailPreviewUrl"
                  :src="thumbnailPreviewUrl"
                  alt="Nova thumbnail"
                  class="w-full h-full object-cover"
                  data-testid="thumb-preview-new"
                />
                <BlobImg
                  v-else-if="lesson.thumbnail_path && !currentBroken"
                  :stored="lesson.thumbnail_path"
                  :origin-id="lesson.id"
                  origin="lessons"
                  input-alias="thumbnail"
                  :alt="lesson.name"
                  class="w-full h-full object-cover"
                  @error="currentBroken = true"
                />
                <ImageIcon v-else class="w-10 h-10 text-zinc-400" />
                <span v-if="thumbnailPreviewUrl" class="preview-badge">Nova thumbnail</span>
              </div>
              <p
                v-if="errors.thumbnail"
                class="mt-2 text-sm text-red-600 dark:text-red-400"
                data-testid="thumb-error"
              >
                {{ errors.thumbnail }}
              </p>
              <p
                v-else-if="thumbnailWarning"
                class="mt-2 text-sm text-amber-600 dark:text-amber-400"
                data-testid="thumb-warning"
              >
                {{
                  thumbnailWarning === 'ratio'
                    ? 'A imagem não está em 16:9 e será cortada nas bordas. Use 1280×720.'
                    : 'A imagem é pequena e pode ficar sem nitidez. Use pelo menos 1280×720.'
                }}
              </p>
            </div>

            <div class="tips" data-testid="thumb-tips">
              <p class="tips-title">Recomendações</p>
              <ul class="space-y-2">
                <li v-for="tip in tips" :key="tip">
                  <Check class="w-4 h-4 flex-shrink-0 mt-0.5 tip-check" :stroke-width="2.5" />
                  <span>{{ tip }}</span>
                </li>
              </ul>
            </div>
          </div>

          <!-- ── Origem da imagem ─────────────────────────────────────── -->
          <div>
            <div class="segmented" role="tablist">
              <button
                v-for="option in sources"
                :key="option.key"
                type="button"
                role="tab"
                class="segmented__item"
                :class="{ 'segmented__item--active': source === option.key }"
                :aria-selected="source === option.key"
                :data-testid="`source-${option.key}`"
                @click="setSource(option.key)"
              >
                <component :is="option.icon" class="w-4 h-4" />
                {{ option.label }}
              </button>
            </div>

            <!-- Capa do curso -->
            <div v-if="source === 'course'" class="panel" data-testid="panel-course">
              <template v-if="hasCourseCover">
                <div class="flex items-center gap-4">
                  <div class="course-thumb">
                    <img
                      :src="courseCoverUrl"
                      alt="Capa do curso"
                      class="w-full h-full object-cover"
                    />
                  </div>
                  <div class="min-w-0">
                    <p class="text-sm text-zinc-600 dark:text-zinc-300 mb-3">
                      Usa a mesma imagem de capa do curso nesta aula.
                    </p>
                    <button
                      type="button"
                      class="btn-soft"
                      :disabled="courseLoading"
                      data-testid="use-course-cover"
                      @click="pickCourseCover"
                    >
                      <Check v-if="selectedKey === 'course'" class="w-4 h-4" :stroke-width="2.5" />
                      {{
                        courseLoading
                          ? 'Carregando…'
                          : selectedKey === 'course'
                            ? 'Capa selecionada'
                            : 'Usar a capa do curso'
                      }}
                    </button>
                  </div>
                </div>
                <p v-if="courseError" class="panel-error" data-testid="course-error">
                  {{ courseError }}
                </p>
              </template>
              <p v-else class="panel-empty" data-testid="course-empty">
                O curso ainda não tem uma imagem de capa.
              </p>
            </div>

            <!-- Frames do vídeo -->
            <div v-else-if="source === 'frames'" class="panel" data-testid="panel-frames">
              <p v-if="!hasVideo" class="panel-empty" data-testid="frames-empty">
                Esta aula ainda não tem um vídeo.
              </p>
              <p v-else-if="framesLoading" class="panel-empty" data-testid="frames-loading">
                Gerando os frames do vídeo…
              </p>
              <template v-else>
                <div v-if="frames.length" class="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <button
                    v-for="(frame, index) in frames"
                    :key="frame.time"
                    type="button"
                    class="frame"
                    :class="{ 'frame--selected': selectedKey === `frame-${index}` }"
                    :data-testid="`frame-${index}`"
                    @click="pickFrame(index)"
                  >
                    <img :src="frame.dataUrl" :alt="`Frame em ${formatTime(frame.time)}`" />
                    <span class="frame__time">{{ formatTime(frame.time) }}</span>
                  </button>
                </div>
                <p v-if="framesError" class="panel-error" data-testid="frames-error">
                  {{ framesError }}
                </p>
              </template>
            </div>

            <!-- Upload -->
            <div v-else class="panel" data-testid="panel-upload">
              <div
                class="dropzone"
                :class="{ 'dropzone--active': dragging }"
                data-testid="upload-drop"
                @click="fileInput?.click()"
                @dragover.prevent="dragging = true"
                @dragleave.prevent="dragging = false"
                @drop.prevent="onDrop"
              >
                <input
                  ref="fileInput"
                  type="file"
                  accept="image/jpeg,image/png,image/svg+xml"
                  class="hidden"
                  data-testid="upload-input"
                  @change="onPick"
                />
                <UploadCloud class="w-7 h-7 text-zinc-400" />
                <p class="text-sm font-medium text-zinc-700 dark:text-zinc-300">
                  {{ dragging ? 'Solte aqui' : 'Arraste ou clique para escolher uma imagem' }}
                </p>
                <p class="text-xs text-zinc-400">JPEG, PNG ou SVG · até 2 MB</p>
              </div>
            </div>
          </div>
        </div>

        <!-- ── Footer ─────────────────────────────────────────────────── -->
        <div
          class="flex items-center justify-between px-8 py-5 border-t border-zinc-100 dark:border-zinc-700 flex-shrink-0"
        >
          <button type="button" class="footer-cancel" @click="$emit('close')">Cancelar</button>
          <button
            type="button"
            class="footer-primary"
            :disabled="!canSave"
            data-testid="thumb-save"
            @click="onSave"
          >
            Salvar thumbnail
          </button>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script setup>
/**
 * LessonThumbnailModal — escolhe a thumbnail de uma aula: capa do curso, frame do vídeo ou imagem
 * enviada. Toda a regra mora em `useLessonThumbnailPicker`; aqui só apresentação.
 */
import { ref, toRef } from 'vue'
import { Check, Film, GraduationCap, Image as ImageIcon, UploadCloud } from 'lucide-vue-next'
import BlobImg from '@/components/common/BlobImg.vue'
import { useTenantColors } from '@/composables/useTenantColors'
import { useLessonThumbnailPicker } from '@/composables/useLessonThumbnailPicker'
import { formatTime } from '@/lib/videoFrames'

const { primaryColor } = useTenantColors()

const props = defineProps({
  lesson: { type: Object, required: true },
  /** URL (ou data URL) da capa do curso; vazio quando o curso não tem capa. */
  courseCoverUrl: { type: String, default: '' },
})

const emit = defineEmits(['close', 'saved'])

const {
  source,
  selectedKey,
  hasCourseCover,
  hasVideo,
  courseLoading,
  courseError,
  pickCourseCover,
  frames,
  framesLoading,
  framesError,
  pickFrame,
  pickUpload,
  setSource,
  thumbnailPreviewUrl,
  thumbnailWarning,
  errors,
  canSave,
  save,
} = useLessonThumbnailPicker(toRef(props, 'lesson'), toRef(props, 'courseCoverUrl'))

const sources = [
  { key: 'course', label: 'Capa do curso', icon: GraduationCap },
  { key: 'frames', label: 'Frames do vídeo', icon: Film },
  { key: 'upload', label: 'Enviar imagem', icon: UploadCloud },
]

const tips = [
  'Proporção 16:9 — ideal 1280×720 px.',
  'JPEG, PNG ou SVG, até 2 MB.',
  'Imagem nítida, com o assunto no centro e sem textos pequenos nas bordas.',
]

const currentBroken = ref(false)

// ── Upload ────────────────────────────────────────────────────────────────
const fileInput = ref(null)
const dragging = ref(false)

const onPick = (event) => {
  pickUpload(event.target.files?.[0])
  event.target.value = '' // permite escolher o mesmo arquivo de novo
}

const onDrop = (event) => {
  dragging.value = false
  pickUpload(event.dataTransfer?.files?.[0])
}

const onSave = () => {
  if (!save()) return
  emit('saved')
  emit('close')
}
</script>

<style scoped>
.modal-card {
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

.preview-frame {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  aspect-ratio: 16 / 9;
  overflow: hidden;
  border-radius: 0.75rem;
  background-color: rgb(244, 244, 245);
}
.dark .preview-frame {
  background-color: rgb(39, 39, 42);
}
.preview-badge {
  position: absolute;
  left: 0.625rem;
  top: 0.625rem;
  padding: 0.125rem 0.5rem;
  font-size: 0.6875rem;
  font-weight: 600;
  color: white;
  border-radius: 9999px;
  background-color: v-bind('primaryColor');
}

.tips {
  padding: 0.875rem 1rem;
  border-radius: 0.75rem;
  background-color: rgb(250, 250, 250);
  font-size: 0.8125rem;
  color: rgb(82, 82, 91);
}
.dark .tips {
  background-color: rgb(39, 39, 42);
  color: rgb(212, 212, 216);
}
.tips-title {
  margin-bottom: 0.625rem;
  font-size: 0.6875rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: rgb(161, 161, 170);
}
.tips li {
  display: flex;
  gap: 0.5rem;
}
.tip-check {
  color: v-bind('primaryColor');
}

.segmented {
  display: flex;
  gap: 0.25rem;
  padding: 0.25rem;
  border-radius: 0.75rem;
  background-color: rgb(244, 244, 245);
}
.dark .segmented {
  background-color: rgb(39, 39, 42);
}
.segmented__item {
  flex: 1;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  padding: 0.5rem 0.75rem;
  font-size: 0.875rem;
  font-weight: 500;
  color: rgb(113, 113, 122);
  border-radius: 0.5rem;
  transition: all 0.15s;
}
.segmented__item:hover {
  color: rgb(24, 24, 27);
}
.dark .segmented__item:hover {
  color: rgb(244, 244, 245);
}
.segmented__item--active,
.segmented__item--active:hover {
  color: rgb(24, 24, 27);
  background-color: white;
  box-shadow: 0 1px 3px 0 rgb(0 0 0 / 0.1);
}
.dark .segmented__item--active,
.dark .segmented__item--active:hover {
  color: white;
  background-color: rgb(63, 63, 70);
}

.panel {
  margin-top: 1rem;
  min-height: 7rem;
}
.panel-empty {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 7rem;
  font-size: 0.875rem;
  color: rgb(161, 161, 170);
}
.panel-error {
  margin-top: 0.75rem;
  font-size: 0.8125rem;
  color: rgb(220, 38, 38);
}
.dark .panel-error {
  color: rgb(252, 165, 165);
}

.course-thumb {
  flex-shrink: 0;
  width: 9rem;
  aspect-ratio: 16 / 9;
  overflow: hidden;
  border-radius: 0.5rem;
  background-color: rgb(228, 228, 231);
}

.btn-soft {
  display: inline-flex;
  align-items: center;
  gap: 0.375rem;
  padding: 0.5rem 0.875rem;
  font-size: 0.875rem;
  font-weight: 600;
  color: v-bind('primaryColor');
  border-radius: 0.5rem;
  background-color: v-bind('primaryColor + "14"');
  transition: background-color 0.15s;
}
.btn-soft:hover:not(:disabled) {
  background-color: v-bind('primaryColor + "26"');
}
.btn-soft:disabled {
  opacity: 0.6;
  cursor: wait;
}

.frame {
  position: relative;
  overflow: hidden;
  aspect-ratio: 16 / 9;
  border-radius: 0.5rem;
  background-color: rgb(24, 24, 27);
  transition:
    transform 0.15s,
    box-shadow 0.15s;
}
.frame img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.frame:hover {
  transform: translateY(-1px);
}
.frame--selected,
.frame--selected:hover {
  box-shadow: 0 0 0 3px v-bind('primaryColor');
}
.frame__time {
  position: absolute;
  right: 0.375rem;
  bottom: 0.375rem;
  padding: 0 0.375rem;
  font-size: 0.6875rem;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  color: white;
  border-radius: 0.25rem;
  background-color: rgb(0 0 0 / 0.65);
}

.dropzone {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 0.375rem;
  min-height: 9rem;
  padding: 1.5rem;
  text-align: center;
  cursor: pointer;
  border: 2px dashed rgb(212, 212, 216);
  border-radius: 0.75rem;
  background-color: rgb(250, 250, 250);
  transition: all 0.15s;
}
.dropzone:hover,
.dropzone--active {
  border-color: v-bind('primaryColor');
  background-color: v-bind('primaryColor + "0D"');
}
.dark .dropzone {
  border-color: rgb(82, 82, 91);
  background-color: rgb(39, 39, 42);
}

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
}
.footer-primary:disabled {
  opacity: 0.45;
  cursor: not-allowed;
  transform: none;
}
</style>
