import { ref } from 'vue'
import nodeService from '@/services/node.service'

/**
 * Gerencia edição inline e exclusão de um módulo (NodeCard).
 *
 * @param {import('vue').Ref<Object>} nodeRef - ref reativa para o objeto node
 * @param {import('vue').Ref<string|number>} courseIdRef - ref reativa para o id do curso
 * @param {Function} emit - função emit do componente pai
 */
export function useNodeEditor(nodeRef, courseIdRef, emit) {
  const isEditing = ref(false)
  const isSaving = ref(false)
  const editForm = ref({ name: '' })

  const startEdit = () => {
    editForm.value = { name: nodeRef.value.name }
    isEditing.value = true
  }

  const cancelEdit = () => {
    isEditing.value = false
    editForm.value = { name: '' }
  }

  const saveEdit = async () => {
    if (!editForm.value.name.trim()) return

    isSaving.value = true
    try {
      const response = await nodeService.update(nodeRef.value.id, {
        name: editForm.value.name,
        course_id: parseInt(courseIdRef.value),
        order: nodeRef.value.order ?? 0,
      })
      emit('update', response.data || response)
      isEditing.value = false
    } catch {
      alert('Erro ao atualizar módulo. Tente novamente.')
    } finally {
      isSaving.value = false
    }
  }

  const confirmDelete = () => {
    if (
      confirm(
        `Tem certeza que deseja excluir o módulo "${nodeRef.value.name}"? Todas as aulas serão perdidas.`,
      )
    ) {
      deleteNode()
    }
  }

  const deleteNode = async () => {
    try {
      await nodeService.delete(nodeRef.value.id)
      emit('delete', nodeRef.value.id)
    } catch {
      alert('Erro ao excluir módulo. Tente novamente.')
    }
  }

  return { isEditing, isSaving, editForm, startEdit, cancelEdit, saveEdit, confirmDelete }
}
