<template>
  <div class="node-card dark:bg-zinc-750" :class="{ 'node-card--open': isExpanded }">
    <!-- Cabeçalho: toda a faixa expande/recolhe; nome e botões têm ação própria. -->
    <div
      class="node-header"
      :class="{ 'node-header--clickable': !isEditing }"
      @click="!isEditing && toggleExpanded()"
    >
      <div class="node-drag-handle node-handle" title="Arraste para reordenar" @click.stop>
        <GripVertical class="w-5 h-5" />
      </div>

      <span class="node-index">{{ String(node.order ?? index + 1).padStart(2, '0') }}</span>

      <div v-if="!isEditing" class="flex-1 min-w-0">
        <div class="flex items-center gap-2 min-w-0">
          <h3 class="node-title" title="Clique para editar o nome" @click.stop="startEdit">
            {{ node.name }}
          </h3>
          <ClipboardCheck
            v-if="nodeExam"
            class="node-exam-flag w-4 h-4 flex-shrink-0"
            title="Este módulo tem prova"
            aria-label="Este módulo tem prova"
          />
        </div>
        <p v-if="lessons.length > 0" class="node-meta">
          {{ lessons.length }} {{ lessons.length === 1 ? 'aula' : 'aulas' }}
        </p>
      </div>

      <div v-else class="float-field" @click.stop>
        <input
          :id="`node-name-${node.id}`"
          ref="editInput"
          v-model="editForm.name"
          type="text"
          placeholder="Nome do módulo"
          class="input-field float-input"
          @keyup.enter="saveEdit"
          @keyup.esc="cancelEdit"
        />
        <label :for="`node-name-${node.id}`" class="float-label">Nome do módulo</label>
      </div>

      <div class="flex items-center gap-0.5 flex-shrink-0" @click.stop>
        <button
          v-if="isEditing"
          @click="saveEdit"
          :disabled="isSaving"
          class="action-button action-button-primary"
          title="Salvar"
        >
          <Check class="w-4 h-4" />
        </button>

        <button
          v-if="isEditing"
          @click="cancelEdit"
          class="action-button action-button-neutral"
          title="Cancelar"
        >
          <X class="w-4 h-4" />
        </button>

        <button
          v-if="!isEditing"
          @click="confirmDelete"
          class="action-button action-button-danger"
          title="Excluir"
        >
          <Trash2 class="w-4 h-4" />
        </button>

        <button
          v-if="!isEditing"
          @click="toggleExpanded"
          class="action-button action-button-neutral"
          :title="isExpanded ? 'Recolher' : 'Expandir'"
        >
          <svg
            class="w-5 h-5 transition-transform duration-200"
            :class="{ 'rotate-180': isExpanded }"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              d="M19 9l-7 7-7-7"
            />
          </svg>
        </button>
      </div>
    </div>

    <!-- Conteúdo: recuado até alinhar com o nome do módulo (hierarquia pelo espaço, sem divisórias). -->
    <div v-if="isExpanded" class="node-body">
      <section class="space-y-2">
        <h4 class="section-label">Aulas</h4>

        <draggable
          v-if="lessons.length > 0"
          v-model="lessons"
          :animation="200"
          handle=".lesson-drag-handle"
          ghost-class="ghost-lesson"
          @start="onLessonDragStart"
          @end="onLessonDragEnd"
          item-key="id"
          class="space-y-1.5"
        >
          <template #item="{ element: lesson, index: lessonIndex }">
            <LessonCard
              :key="lesson.id"
              :lesson="lesson"
              :index="lessonIndex"
              @update="handleLessonUpdate"
              @delete="handleLessonDelete"
              @open="(l) => emit('open-lesson', l)"
            />
          </template>
        </draggable>

        <button @click="openLessonModal()" class="add-lesson-button">
          <Plus class="w-4 h-4" />
          {{ nodeExam ? 'Adicionar aula' : 'Adicionar aula/prova' }}
        </button>
      </section>

      <!-- Seção de Prova do Módulo -->
      <section v-if="nodeExam" class="space-y-2">
        <div class="exam-card">
          <ClipboardCheck class="w-5 h-5 exam-card-icon" />
          <p class="exam-card-name flex-1 min-w-0 text-left">{{ nodeExam.name }}</p>
          <div class="exam-card-stats">
            <span v-if="nodeExam.duration_minutes" class="exam-card-stat" title="Duração">
              <Clock class="w-3.5 h-3.5" />
              {{ nodeExam.duration_minutes }}
            </span>
            <span class="exam-card-stat" title="Nota mínima para aprovação">
              <BadgeCheck class="w-3.5 h-3.5" />
              {{ nodeExam.passing_score }}%
            </span>
          </div>

          <!-- Menu de três pontos: editar e excluir a prova -->
          <div ref="examMenuRoot" class="relative flex-shrink-0">
            <button
              type="button"
              class="exam-card-action"
              title="Ações da prova"
              aria-label="Ações da prova"
              aria-haspopup="menu"
              :aria-expanded="examMenuOpen"
              @click="examMenuOpen = !examMenuOpen"
            >
              <EllipsisVertical class="w-4 h-4" />
            </button>
            <div v-if="examMenuOpen" class="exam-menu" role="menu">
              <button type="button" role="menuitem" class="exam-menu__item" @click="editExam">
                <Pencil class="w-4 h-4" />
                Editar
              </button>
              <button
                type="button"
                role="menuitem"
                class="exam-menu__item exam-menu__item--danger"
                @click="removeExam"
              >
                <Trash2 class="w-4 h-4" />
                Excluir
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>

    <!-- Módulo sem prova: o wizard começa perguntando se é aula ou prova. -->
    <NodeContentChooser
      v-if="showChooser"
      :module-name="node.name"
      @close="showChooser = false"
      @select="onChooseContent"
    />

    <NodeExamModal
      v-if="showExamModal"
      :node-id="node.id"
      :existing-exam="nodeExam"
      :step-offset="fromChooser ? 1 : 0"
      @close="closeWizard(() => (showExamModal = false))"
      @back="backToChooser(() => (showExamModal = false))"
      @exam-saved="handleExamSaved"
    />

    <LessonCreateWizard
      v-if="showAddLessonModal"
      :node-id="node.id"
      :module-name="node.name"
      :step-offset="fromChooser ? 1 : 0"
      @close="closeWizard(() => (showAddLessonModal = false))"
      @back="backToChooser(() => (showAddLessonModal = false))"
      @lesson-created="addLesson"
    />
  </div>
</template>

<script setup>
import { ref, computed, nextTick, onMounted, onBeforeUnmount, watch } from 'vue'
import draggable from 'vuedraggable'
import {
  Check,
  ClipboardCheck,
  BadgeCheck,
  Clock,
  EllipsisVertical,
  GripVertical,
  Pencil,
  Plus,
  Trash2,
  X,
} from 'lucide-vue-next'
import { useTenantColors } from '@/composables/useTenantColors'
import { useNodeEditor } from '@/composables/useNodeEditor'
import { useNodeLessons } from '@/composables/useNodeLessons'
import examService from '@/services/exam.service'
import LessonCard from './LessonCard.vue'
import NodeExamModal from './NodeExamModal.vue'
import LessonCreateWizard from './LessonCreateWizard.vue'
import NodeContentChooser from './NodeContentChooser.vue'

const { primaryColor } = useTenantColors()

const props = defineProps({
  node: {
    type: Object,
    required: true,
  },
  index: {
    type: Number,
    required: true,
  },
  courseId: {
    type: [String, Number],
    required: true,
  },
})

const emit = defineEmits(['update', 'delete', 'open-lesson'])

// DOM ref — permanece no componente pois é puramente UI
const editInput = ref(null)

// Edição e exclusão do módulo
const {
  isEditing,
  isSaving,
  editForm,
  startEdit: _startEdit,
  cancelEdit,
  saveEdit,
  confirmDelete,
} = useNodeEditor(
  computed(() => props.node),
  computed(() => props.courseId),
  emit,
)

// Envolve startEdit para focar o input após o DOM atualizar
const startEdit = () => {
  _startEdit()
  nextTick(() => editInput.value?.focus())
}

// Gerenciamento de aulas — criação delegada ao LessonCreateWizard
const {
  isExpanded,
  lessons,
  showAddLessonModal,
  toggleExpanded,
  addLesson,
  handleLessonUpdate,
  handleLessonDelete,
  onLessonDragEnd,
  initLessons,
} = useNodeLessons(computed(() => props.node))

// Botão de adicionar: sem prova, abre o passo de escolha (aula ou prova); com prova, vai direto
// ao wizard de aula.
const showChooser = ref(false)
const fromChooser = ref(false)
const openLessonModal = () => {
  if (nodeExam.value) {
    fromChooser.value = false
    showAddLessonModal.value = true
  } else {
    showChooser.value = true
  }
}

const onChooseContent = (type) => {
  showChooser.value = false
  fromChooser.value = true
  if (type === 'exam') showExamModal.value = true
  else showAddLessonModal.value = true
}

// Fechar um wizard encerra o fluxo; voltar na primeira etapa devolve ao passo de escolha.
const closeWizard = (hide) => {
  hide()
  fromChooser.value = false
}
const backToChooser = (hide) => {
  hide()
  showChooser.value = true
}

// no-op necessário pelo evento @start do vuedraggable
const onLessonDragStart = () => {}

// ─── Prova do módulo ──────────────────────────────────────────────────────────
const nodeExam = ref(null)
const showExamModal = ref(false)

const loadNodeExam = async () => {
  try {
    const response = await examService.listByNode(props.node.id)
    const exams = response.data || response || []
    nodeExam.value = exams[0] ?? null
  } catch {
    // falha silenciosa — seção de prova continua visível sem dados
  }
}

const handleExamSaved = (savedExam) => {
  nodeExam.value = savedExam
}

const deleteExam = async () => {
  if (!nodeExam.value) return
  if (
    !confirm(
      `Excluir a prova "${nodeExam.value.name}"? Todas as perguntas cadastradas também serão perdidas.`,
    )
  )
    return
  try {
    await examService.delete(nodeExam.value.id)
    nodeExam.value = null
  } catch {
    alert('Erro ao excluir prova. Tente novamente.')
  }
}

// Menu de três pontos da prova: clique fora e Esc fecham; os ouvintes só existem com o menu aberto.
const examMenuOpen = ref(false)
const examMenuRoot = ref(null)
const editExam = () => {
  examMenuOpen.value = false
  fromChooser.value = false
  showExamModal.value = true
}
const removeExam = () => {
  examMenuOpen.value = false
  deleteExam()
}
const onDocumentClick = (event) => {
  if (examMenuRoot.value && !examMenuRoot.value.contains(event.target)) examMenuOpen.value = false
}
const onDocumentKeydown = (event) => {
  if (event.key === 'Escape') examMenuOpen.value = false
}
watch(examMenuOpen, (open) => {
  if (open) {
    document.addEventListener('click', onDocumentClick)
    document.addEventListener('keydown', onDocumentKeydown)
  } else {
    document.removeEventListener('click', onDocumentClick)
    document.removeEventListener('keydown', onDocumentKeydown)
  }
})
onBeforeUnmount(() => {
  document.removeEventListener('click', onDocumentClick)
  document.removeEventListener('keydown', onDocumentKeydown)
})

onMounted(() => {
  if (props.node.lessons) {
    initLessons(props.node.lessons)
  }
  loadNodeExam()
})
</script>

<style scoped>
/* Cartão: sombra em duas camadas (luz direta + ambiente) em vez de borda; ao abrir a sombra
   fica mais elevada e o número ganha a cor do tenant. */
.node-card {
  border-radius: 0.75rem;
  background-color: white;
  box-shadow:
    0 1px 2px 0 rgb(0 0 0 / 0.06),
    0 1px 3px 0 rgb(0 0 0 / 0.04);
  transition: box-shadow 0.2s;
}
.node-card:hover {
  box-shadow:
    0 1px 2px 0 rgb(0 0 0 / 0.06),
    0 6px 16px -4px rgb(0 0 0 / 0.1);
}
.node-card--open,
.node-card--open:hover {
  box-shadow:
    0 1px 2px 0 rgb(0 0 0 / 0.06),
    0 6px 16px -4px rgb(0 0 0 / 0.1);
}

.node-header {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 0.875rem 1rem;
  border-radius: 0.75rem;
}
.node-header--clickable {
  cursor: pointer;
}

.node-handle {
  flex-shrink: 0;
  cursor: grab;
  color: rgb(212, 212, 216);
  transition: color 0.15s;
}
.node-handle:active {
  cursor: grabbing;
}
.node-card:hover .node-handle {
  color: rgb(113, 113, 122);
}
.dark .node-handle {
  color: rgb(82, 82, 91);
}
.dark .node-card:hover .node-handle {
  color: rgb(161, 161, 170);
}

/* Número: discreto (hierarquia) — quem manda é o nome do módulo. */
.node-index {
  flex-shrink: 0;
  min-width: 1.75rem;
  font-size: 0.875rem;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  color: rgb(161, 161, 170);
}
.node-card--open .node-index {
  color: v-bind('primaryColor');
}

.node-exam-flag {
  color: v-bind('primaryColor');
}
.dark .node-exam-flag {
  filter: brightness(1.3);
}

.node-title {
  font-weight: 600;
  color: rgb(24, 24, 27);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  cursor: text;
  transition: color 0.15s;
}
.node-title:hover {
  color: rgb(82, 82, 91);
}
.dark .node-title {
  color: white;
}
.dark .node-title:hover {
  color: rgb(212, 212, 216);
}

.node-meta {
  margin-top: 0.125rem;
  display: flex;
  align-items: center;
  gap: 0.375rem;
  font-size: 0.75rem;
  color: rgb(113, 113, 122);
}
.dark .node-meta {
  color: rgb(161, 161, 170);
}

/* Alinha o conteúdo com o número do módulo: padding (16) + alça (20) + gap (12). */
.node-body {
  padding: 0.25rem 1rem 1.75rem 1rem;
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
}
@media (min-width: 768px) {
  .node-body {
    padding-left: 3rem;
  }
}

.section-label {
  font-size: 0.6875rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: rgb(161, 161, 170);
}

/* Ação de adicionar: linha tracejada discreta no fim da lista (ganha tinta ao passar o mouse). */
.add-lesson-button {
  display: flex;
  width: 100%;
  align-items: center;
  justify-content: center;
  gap: 0.375rem;
  padding: 0.5rem 0.75rem;
  font-size: 0.8125rem;
  font-weight: 500;
  color: rgb(113, 113, 122);
  border: 1px dashed rgb(212, 212, 216);
  border-radius: 0.5rem;
  transition: all 0.15s;
}
.add-lesson-button:hover {
  color: v-bind('primaryColor');
  border-color: v-bind('primaryColor + "66"');
  background-color: v-bind('primaryColor + "0D"');
}
.dark .add-lesson-button {
  color: rgb(161, 161, 170);
  border-color: rgb(82, 82, 91);
}

.input-field {
  width: 100%;
  padding: 0.5rem 0.875rem;
  font-size: 0.875rem;
  background-color: rgb(244, 244, 245);
  border: 1px solid transparent;
  border-radius: 0.5rem;
  color: rgb(24, 24, 27);
  transition: all 0.2s;
}
.input-field::placeholder {
  color: rgb(161, 161, 170);
}
.input-field:focus {
  outline: none;
}
.dark .input-field {
  background-color: rgb(39, 39, 42);
  color: rgb(244, 244, 245);
}

.action-button {
  padding: 0.5rem;
  border-radius: 0.5rem;
  transition: all 0.15s;
}
.action-button:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.action-button-neutral {
  color: rgb(161, 161, 170);
}
.action-button-neutral:hover:not(:disabled) {
  color: rgb(24, 24, 27);
  background-color: rgb(244, 244, 245);
}
.dark .action-button-neutral:hover:not(:disabled) {
  color: rgb(244, 244, 245);
  background-color: rgb(63, 63, 70);
}

.action-button-primary {
  color: v-bind('primaryColor');
}
.action-button-primary:hover:not(:disabled) {
  background-color: v-bind('primaryColor + "14"');
}

.action-button-danger {
  color: rgb(212, 212, 216);
}
.action-button-danger:hover:not(:disabled) {
  color: rgb(239, 68, 68);
  background-color: rgb(254, 242, 242);
}
.dark .action-button-danger {
  color: rgb(113, 113, 122);
}
.dark .action-button-danger:hover:not(:disabled) {
  background-color: rgba(239, 68, 68, 0.12);
}

/* Resumo da prova: faixa tingida com a cor do tenant, sem borda nem sombra. */
.exam-card {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  flex: 1;
  min-width: 0;
  padding: 0.625rem 0.5rem 0.625rem 1.125rem;
  border-radius: 0.5rem;
  background-color: v-bind('primaryColor + "0F"');
}
.dark .exam-card {
  background-color: v-bind('primaryColor + "1F"');
}
.exam-card-icon {
  flex-shrink: 0;
  color: v-bind('primaryColor');
}
.exam-card-name {
  font-size: 0.875rem;
  font-weight: 600;
  color: rgb(24, 24, 27);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.dark .exam-card-name {
  color: rgb(244, 244, 245);
}
.exam-card-stats {
  display: flex;
  align-items: center;
  gap: 0.875rem;
  flex-shrink: 0;
}
.exam-card-stat {
  display: flex;
  align-items: center;
  gap: 0.25rem;
  font-size: 0.75rem;
  font-weight: 600;
  color: v-bind('primaryColor');
}
.dark .exam-card-stat {
  filter: brightness(1.35);
}
.exam-card-action {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 2.25rem;
  height: 2.25rem;
  border-radius: 0.5rem;
  color: v-bind('primaryColor');
  transition: all 0.15s;
}
.dark .exam-card-action {
  filter: brightness(1.35);
}
.exam-card-action:hover {
  background-color: v-bind('primaryColor + "14"');
}
.exam-menu {
  position: absolute;
  top: calc(100% + 0.25rem);
  right: 0;
  z-index: 20;
  min-width: 9.5rem;
  padding: 0.25rem;
  border-radius: 0.5rem;
  background-color: #ffffff;
  box-shadow:
    0 10px 20px -4px rgb(24 24 27 / 0.16),
    0 3px 6px rgb(24 24 27 / 0.08);
}
.dark .exam-menu {
  background-color: #38383d;
  box-shadow:
    0 10px 20px -4px rgb(0 0 0 / 0.5),
    0 3px 6px rgb(0 0 0 / 0.3);
}
.exam-menu__item {
  display: flex;
  width: 100%;
  align-items: center;
  gap: 0.5rem;
  padding: 0.5rem 0.75rem;
  border-radius: 0.375rem;
  font-size: 0.875rem;
  text-align: left;
  color: rgb(63, 63, 70);
  transition: background-color 0.15s;
}
.exam-menu__item:hover {
  background-color: rgb(244, 244, 245);
}
.exam-menu__item--danger {
  color: rgb(220, 38, 38);
}
.exam-menu__item--danger:hover {
  background-color: rgb(254, 242, 242);
}
.dark .exam-menu__item {
  color: rgb(228, 228, 231);
}
.dark .exam-menu__item:hover {
  background-color: rgb(63, 63, 70);
}
.dark .exam-menu__item--danger {
  color: rgb(248, 113, 113);
}
.dark .exam-menu__item--danger:hover {
  background-color: rgba(127, 29, 29, 0.35);
}

.ghost-lesson {
  opacity: 0.5;
}

/* Rótulo flutuante: fica no centro do campo vazio e sobe quando há foco ou texto. */
.float-field {
  position: relative;
  flex: 1;
  min-width: 0;
}
.float-input {
  height: 3.375rem;
  padding: 1.5rem 0.875rem 0.25rem;
}
.float-input::placeholder {
  color: transparent;
}
.float-label {
  position: absolute;
  left: 0.875rem;
  top: 50%;
  transform: translateY(-50%);
  font-size: 0.875rem;
  color: rgb(113, 113, 122);
  pointer-events: none;
  transition: all 0.15s;
}
.float-input:focus + .float-label,
.float-input:not(:placeholder-shown) + .float-label {
  top: 0.5rem;
  transform: none;
  font-size: 0.6875rem;
  font-weight: 500;
  color: rgb(113, 113, 122);
}
.dark .float-label,
.dark .float-input:focus + .float-label,
.dark .float-input:not(:placeholder-shown) + .float-label {
  color: rgb(161, 161, 170);
}
</style>
