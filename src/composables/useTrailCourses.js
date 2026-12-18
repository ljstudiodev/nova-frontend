import { ref, computed } from 'vue'

/**
 * Gerencia a lista de cursos selecionados em uma trilha.
 * Cobre: filtro de disponíveis, add/remove, reordenação por botões e drag-and-drop.
 *
 * @param {import('vue').Ref<Array>} selectedCoursesRef - ref reativa da lista de cursos selecionados
 * @param {import('vue').Ref<Array>} availableCoursesRef - ref reativa de todos os cursos disponíveis
 * @param {Function} emit - função emit do componente pai
 */
export function useTrailCourses(selectedCoursesRef, availableCoursesRef, emit) {
  const localSelectedCourses = ref([...selectedCoursesRef.value])
  const draggedIndex = ref(null)
  const dragOverIndex = ref(null)

  const availableCoursesFiltered = computed(() => {
    const selectedIds = localSelectedCourses.value.map((c) => c.id)
    return availableCoursesRef.value.filter((course) => !selectedIds.includes(course.id))
  })

  const addCourse = (course) => {
    localSelectedCourses.value.push(course)
    emit('update:selectedCourses', [...localSelectedCourses.value])
  }

  const removeCourse = (index) => {
    localSelectedCourses.value.splice(index, 1)
    emit('update:selectedCourses', [...localSelectedCourses.value])
  }

  const moveUp = (index) => {
    if (index === 0) return
    const arr = localSelectedCourses.value
    const temp = arr[index]
    arr[index] = arr[index - 1]
    arr[index - 1] = temp
    emit('update:selectedCourses', [...localSelectedCourses.value])
  }

  const moveDown = (index) => {
    const arr = localSelectedCourses.value
    if (index >= arr.length - 1) return
    const temp = arr[index]
    arr[index] = arr[index + 1]
    arr[index + 1] = temp
    emit('update:selectedCourses', [...localSelectedCourses.value])
  }

  const handleDragStart = (index) => {
    draggedIndex.value = index
  }

  const handleDragEnter = (index) => {
    dragOverIndex.value = index
  }

  const handleDragLeave = () => {
    dragOverIndex.value = null
  }

  const handleDrop = (dropIndex) => {
    if (draggedIndex.value === null) return

    const draggedItem = localSelectedCourses.value[draggedIndex.value]
    localSelectedCourses.value.splice(draggedIndex.value, 1)
    localSelectedCourses.value.splice(dropIndex, 0, draggedItem)

    emit('update:selectedCourses', [...localSelectedCourses.value])

    draggedIndex.value = null
    dragOverIndex.value = null
  }

  /** Sincroniza o estado local quando a prop muda externamente. */
  const syncFromProp = (newVal) => {
    localSelectedCourses.value = [...newVal]
  }

  return {
    localSelectedCourses,
    draggedIndex,
    dragOverIndex,
    availableCoursesFiltered,
    addCourse,
    removeCourse,
    moveUp,
    moveDown,
    handleDragStart,
    handleDragEnter,
    handleDragLeave,
    handleDrop,
    syncFromProp,
  }
}
