import { ref } from 'vue'
import nodeService from '@/services/node.service'

/**
 * Gerencia a lista de módulos de um curso (CourseNodesTab).
 *
 * @param {import('vue').Ref<Array>} nodesRef - ref reativa da lista de nodes
 * @param {import('vue').Ref<string|number>} courseIdRef - ref reativa para o id do curso
 * @param {Function} emit - função emit do componente pai
 */
export function useCourseNodes(nodesRef, courseIdRef, emit) {
  const localNodes = ref([])
  const isAddingNode = ref(false)
  const isCreatingNode = ref(false)
  const newNodeForm = ref({ name: '' })

  const sortNodes = (nodes) => {
    return [...nodes].sort((a, b) => (a.order || 0) - (b.order || 0))
  }

  /** Inicializa localNodes a partir da prop (chamar em onMounted). */
  const init = () => {
    localNodes.value = sortNodes(nodesRef.value)
  }

  /**
   * Sincroniza quando a lista de nodes da prop muda,
   * sem sobrescrever se os ids forem iguais (evita loop infinito).
   */
  const syncNodes = (newNodes) => {
    const currentIds = localNodes.value.map((n) => n.id).join(',')
    const newIds = newNodes.map((n) => n.id).join(',')
    if (currentIds !== newIds) {
      localNodes.value = sortNodes(newNodes)
    }
  }

  const onDragEnd = async (event) => {
    const { oldIndex, newIndex } = event
    if (oldIndex === newIndex) return

    const updates = []
    localNodes.value.forEach((node, index) => {
      const newOrder = index + 1
      if (node.order !== newOrder) {
        updates.push({ id: node.id, oldOrder: node.order, newOrder })
        node.order = newOrder
      }
    })

    if (updates.length === 0) return

    try {
      for (const update of updates) {
        await nodeService.update(update.id, {
          course_id: parseInt(courseIdRef.value),
          order: update.newOrder,
        })
      }
      emit('update:nodes', [...localNodes.value])
      emit('node-saved')
    } catch {
      alert('Erro ao reordenar módulos. Tente novamente.')
    }
  }

  const createNode = async () => {
    if (!courseIdRef.value) return

    isCreatingNode.value = true
    try {
      const response = await nodeService.create({
        name: newNodeForm.value.name,
        course_id: parseInt(courseIdRef.value),
        order: 0,
      })
      const newNode = response.data || response
      localNodes.value = sortNodes([...localNodes.value, newNode])
      emit('update:nodes', [...localNodes.value])
      newNodeForm.value.name = ''
      isAddingNode.value = false
      emit('node-saved')
    } catch {
      alert('Erro ao criar módulo. Tente novamente.')
    } finally {
      isCreatingNode.value = false
    }
  }

  const cancelCreate = () => {
    newNodeForm.value.name = ''
    isAddingNode.value = false
  }

  const handleNodeUpdate = (updatedNode) => {
    const index = localNodes.value.findIndex((n) => n.id === updatedNode.id)
    if (index !== -1) {
      localNodes.value[index] = updatedNode
      localNodes.value = sortNodes(localNodes.value)
      emit('update:nodes', [...localNodes.value])
    }
  }

  const handleNodeDelete = (nodeId) => {
    localNodes.value = localNodes.value.filter((n) => n.id !== nodeId)
    emit('update:nodes', [...localNodes.value])
    emit('node-saved')
  }

  return {
    localNodes,
    isAddingNode,
    isCreatingNode,
    newNodeForm,
    sortNodes,
    init,
    syncNodes,
    onDragEnd,
    createNode,
    cancelCreate,
    handleNodeUpdate,
    handleNodeDelete,
  }
}
