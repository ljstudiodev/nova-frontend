import { ref } from 'vue'
import lessonService from '@/services/lesson.service'

/**
 * Gerencia edição inline e exclusão de uma aula (LessonCard).
 *
 * @param {import('vue').Ref<Object>} lessonRef - ref reativa para o objeto lesson
 * @param {Function} emit - função emit do componente pai
 */
export function useLessonEditor(lessonRef, emit) {
  const isEditing = ref(false)
  const isSaving = ref(false)
  const editForm = ref({ name: '' })

  const startEdit = () => {
    editForm.value = { name: lessonRef.value.name }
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
      const response = await lessonService.update(lessonRef.value.id, {
        name: editForm.value.name,
        node_id: lessonRef.value.node_id,
        order: lessonRef.value.order ?? 0,
      })
      emit('update', response.data || response)
      isEditing.value = false
    } catch {
      alert('Erro ao atualizar aula. Tente novamente.')
    } finally {
      isSaving.value = false
    }
  }

  const confirmDelete = () => {
    if (confirm(`Tem certeza que deseja excluir a aula "${lessonRef.value.name}"?`)) {
      deleteLesson()
    }
  }

  const deleteLesson = async () => {
    try {
      await lessonService.delete(lessonRef.value.id)
      emit('delete', lessonRef.value.id)
    } catch {
      alert('Erro ao excluir aula. Tente novamente.')
    }
  }

  return { isEditing, isSaving, editForm, startEdit, cancelEdit, saveEdit, confirmDelete }
}
