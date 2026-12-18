<template>
  <div class="space-y-4">
    <!-- Título da seção (slot) -->
    <div class="flex items-end justify-between gap-4">
      <div class="min-w-0"><slot name="header" /></div>

      <div v-if="!courseId" class="text-sm text-zinc-500 dark:text-zinc-400 italic">
        Salve o curso primeiro para adicionar módulos
      </div>
    </div>

    <div v-if="localNodes.length > 0" class="space-y-4">
      <draggable
        v-model="localNodes"
        class="space-y-4"
        :animation="200"
        handle=".node-drag-handle"
        ghost-class="ghost-node"
        @start="onDragStart"
        @end="onDragEnd"
        item-key="id"
      >
        <template #item="{ element: node, index }">
          <NodeCard
            :key="node.id"
            :node="node"
            :index="index"
            :course-id="courseId"
            @update="handleNodeUpdate"
            @delete="handleNodeDelete"
            @open-lesson="(l) => emit('open-lesson', l)"
          />
        </template>
      </draggable>
    </div>

    <!-- Criação inline: mesmo cartão do módulo (número discreto + campo), com só dois ícones de ação. -->
    <form v-if="isAddingNode" class="new-node-card" @submit.prevent="createNode">
      <span class="new-node-index">{{ String(localNodes.length + 1).padStart(2, '0') }}</span>
      <div class="float-field">
        <input
          id="node-name"
          ref="newNodeInput"
          v-model="newNodeForm.name"
          type="text"
          placeholder="Nome do módulo"
          class="input-field float-input"
          @keyup.esc="cancelCreate"
        />
        <label for="node-name" class="float-label">Nome do módulo</label>
      </div>
      <div class="flex items-center gap-0.5 flex-shrink-0">
        <button
          type="submit"
          :disabled="!newNodeForm.name.trim() || isCreatingNode"
          class="action-button action-button-primary"
          title="Salvar módulo"
        >
          <svg v-if="isCreatingNode" class="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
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
          <svg v-else class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              d="M5 13l4 4L19 7"
            />
          </svg>
        </button>
        <button
          type="button"
          @click="cancelCreate"
          class="action-button action-button-neutral"
          title="Cancelar"
        >
          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              d="M6 18L18 6M6 6l12 12"
            />
          </svg>
        </button>
      </div>
    </form>

    <!-- Adicionar módulo: linha tracejada discreta no fim da lista (mesmo padrão do adicionar aula) -->
    <button
      v-if="courseId && !isAddingNode"
      type="button"
      class="add-node-button"
      @click="startCreate"
    >
      <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path
          stroke-linecap="round"
          stroke-linejoin="round"
          stroke-width="2"
          d="M12 6v6m0 0v6m0-6h6m-6 0H6"
        />
      </svg>
      Adicionar módulo
    </button>
  </div>
</template>

<script setup>
import { computed, nextTick, ref, watch, onMounted, onBeforeUnmount } from 'vue'
import draggable from 'vuedraggable'
import NodeCard from './NodeCard.vue'
import { useCourseNodes } from '@/composables/useCourseNodes'
import { useTenantColors } from '@/composables/useTenantColors'

const { primaryColor } = useTenantColors()

const props = defineProps({
  nodes: {
    type: Array,
    required: true,
  },
  courseId: {
    type: [String, Number],
    required: false,
  },
})

const emit = defineEmits(['update:nodes', 'node-saved', 'update:creating', 'open-lesson'])

const {
  localNodes,
  isAddingNode,
  isCreatingNode,
  newNodeForm,
  init,
  syncNodes,
  onDragEnd,
  createNode: _createNode,
  cancelCreate,
  handleNodeUpdate,
  handleNodeDelete,
} = useCourseNodes(
  computed(() => props.nodes),
  computed(() => props.courseId),
  emit,
)

onMounted(() => init())

watch(() => props.nodes, syncNodes, { deep: true })

// Avisa o pai enquanto há um módulo sendo criado (card aberto ou salvando),
// para ele não deixar o usuário sair da etapa e perder o nome digitado.
watch(
  () => isAddingNode.value || isCreatingNode.value,
  (creating) => emit('update:creating', creating),
)
onBeforeUnmount(() => emit('update:creating', false))

// no-op necessário pelo evento @start do vuedraggable
const onDragStart = () => {}

// Foca o input assim que o card de criação inline aparece
const newNodeInput = ref(null)
const startCreate = () => {
  isAddingNode.value = true
  nextTick(() => newNodeInput.value?.focus())
}

const createNode = () => {
  if (!newNodeForm.value.name.trim()) return
  _createNode()
}

// O pai (ex.: o assistente de criação) abre o cartão de novo módulo sem precisar de um clique extra.
defineExpose({ startCreate })
</script>

<style scoped>
.ghost-node {
  opacity: 0.4;
}

.add-node-button {
  display: flex;
  width: 100%;
  align-items: center;
  justify-content: center;
  gap: 0.375rem;
  padding: 0.625rem 0.75rem;
  font-size: 0.8125rem;
  font-weight: 500;
  color: rgb(113, 113, 122);
  border: 1px dashed rgb(212, 212, 216);
  border-radius: 0.75rem;
  opacity: 0.6;
  transition: all 0.15s;
}
.add-node-button:hover {
  opacity: 1;
  color: v-bind('primaryColor');
  border-color: v-bind('primaryColor + "66"');
  background-color: v-bind('primaryColor + "0D"');
}
.dark .add-node-button {
  color: rgb(161, 161, 170);
  border-color: rgb(82, 82, 91);
}

/* Cartão de criação: mesma base do cartão de módulo (branco, cantos grandes, sombra leve). */
.new-node-card {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 0.875rem 1rem;
  border-radius: 0.75rem;
  background-color: white;
  box-shadow:
    0 1px 2px 0 rgb(0 0 0 / 0.06),
    0 1px 3px 0 rgb(0 0 0 / 0.04);
}
.dark .new-node-card {
  background-color: rgb(55, 55, 60);
}

.new-node-index {
  flex-shrink: 0;
  min-width: 1.75rem;
  margin-left: 2rem;
  font-size: 0.875rem;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  color: rgb(161, 161, 170);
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
  opacity: 0.4;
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
