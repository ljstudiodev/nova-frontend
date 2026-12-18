import { ref } from 'vue'
import { useTrailCourses } from '@/composables/useTrailCourses'

const courseA = { id: 1, name: 'Curso A' }
const courseB = { id: 2, name: 'Curso B' }
const courseC = { id: 3, name: 'Curso C' }

describe('useTrailCourses — availableCoursesFiltered', () => {
  it('retorna todos os cursos quando nenhum está selecionado', () => {
    const { availableCoursesFiltered } = useTrailCourses(ref([]), ref([courseA, courseB]), vi.fn())
    expect(availableCoursesFiltered.value).toHaveLength(2)
  })

  it('filtra cursos já selecionados da lista disponível', () => {
    const { availableCoursesFiltered } = useTrailCourses(
      ref([courseA]),
      ref([courseA, courseB, courseC]),
      vi.fn(),
    )
    expect(availableCoursesFiltered.value).toHaveLength(2)
    expect(availableCoursesFiltered.value.map((c) => c.id)).not.toContain(1)
  })

  it('retorna lista vazia quando todos os cursos estão selecionados', () => {
    const { availableCoursesFiltered } = useTrailCourses(
      ref([courseA, courseB]),
      ref([courseA, courseB]),
      vi.fn(),
    )
    expect(availableCoursesFiltered.value).toHaveLength(0)
  })

  it('recomputa quando localSelectedCourses muda', () => {
    const { availableCoursesFiltered, addCourse } = useTrailCourses(
      ref([]),
      ref([courseA, courseB]),
      vi.fn(),
    )
    expect(availableCoursesFiltered.value).toHaveLength(2)
    addCourse(courseA)
    expect(availableCoursesFiltered.value).toHaveLength(1)
  })
})

describe('useTrailCourses — addCourse', () => {
  it('adiciona o curso ao final da lista', () => {
    const { localSelectedCourses, addCourse } = useTrailCourses(ref([courseA]), ref([courseB]), vi.fn())
    addCourse(courseB)
    expect(localSelectedCourses.value).toHaveLength(2)
    expect(localSelectedCourses.value[1]).toEqual(courseB)
  })

  it('emite update:selectedCourses com a lista atualizada', () => {
    const emit = vi.fn()
    const { addCourse } = useTrailCourses(ref([]), ref([courseA]), emit)
    addCourse(courseA)
    expect(emit).toHaveBeenCalledWith('update:selectedCourses', [courseA])
  })
})

describe('useTrailCourses — removeCourse', () => {
  it('remove o curso pelo índice', () => {
    const emit = vi.fn()
    const { localSelectedCourses, removeCourse } = useTrailCourses(
      ref([courseA, courseB]),
      ref([]),
      emit,
    )
    removeCourse(0)
    expect(localSelectedCourses.value).toHaveLength(1)
    expect(localSelectedCourses.value[0].id).toBe(2)
  })

  it('emite update:selectedCourses após remoção', () => {
    const emit = vi.fn()
    const { removeCourse } = useTrailCourses(ref([courseA]), ref([]), emit)
    removeCourse(0)
    expect(emit).toHaveBeenCalledWith('update:selectedCourses', [])
  })
})

describe('useTrailCourses — moveUp', () => {
  it('troca o item com o anterior', () => {
    const emit = vi.fn()
    const { localSelectedCourses, moveUp } = useTrailCourses(
      ref([courseA, courseB, courseC]),
      ref([]),
      emit,
    )
    moveUp(1) // move courseB para cima
    expect(localSelectedCourses.value.map((c) => c.id)).toEqual([2, 1, 3])
    expect(emit).toHaveBeenCalled()
  })

  it('não faz nada quando o índice já é 0', () => {
    const emit = vi.fn()
    const { localSelectedCourses, moveUp } = useTrailCourses(
      ref([courseA, courseB]),
      ref([]),
      emit,
    )
    moveUp(0)
    expect(localSelectedCourses.value.map((c) => c.id)).toEqual([1, 2])
    expect(emit).not.toHaveBeenCalled()
  })
})

describe('useTrailCourses — moveDown', () => {
  it('troca o item com o seguinte', () => {
    const emit = vi.fn()
    const { localSelectedCourses, moveDown } = useTrailCourses(
      ref([courseA, courseB, courseC]),
      ref([]),
      emit,
    )
    moveDown(1) // move courseB para baixo
    expect(localSelectedCourses.value.map((c) => c.id)).toEqual([1, 3, 2])
    expect(emit).toHaveBeenCalled()
  })

  it('não faz nada quando já é o último item', () => {
    const emit = vi.fn()
    const { localSelectedCourses, moveDown } = useTrailCourses(
      ref([courseA, courseB]),
      ref([]),
      emit,
    )
    moveDown(1)
    expect(localSelectedCourses.value.map((c) => c.id)).toEqual([1, 2])
    expect(emit).not.toHaveBeenCalled()
  })
})

describe('useTrailCourses — drag-and-drop', () => {
  it('handleDrop reordena a lista corretamente', () => {
    const emit = vi.fn()
    const { localSelectedCourses, handleDragStart, handleDrop } = useTrailCourses(
      ref([courseA, courseB, courseC]),
      ref([]),
      emit,
    )
    handleDragStart(0) // arrasta courseA (índice 0)
    handleDrop(2)      // solta na posição 2
    // [B, C, A]
    expect(localSelectedCourses.value.map((c) => c.id)).toEqual([2, 3, 1])
    expect(emit).toHaveBeenCalledWith('update:selectedCourses', expect.any(Array))
  })

  it('handleDrop não faz nada quando draggedIndex é null', () => {
    const emit = vi.fn()
    const { localSelectedCourses, handleDrop } = useTrailCourses(
      ref([courseA, courseB]),
      ref([]),
      emit,
    )
    handleDrop(0) // sem chamar handleDragStart antes
    expect(localSelectedCourses.value.map((c) => c.id)).toEqual([1, 2])
    expect(emit).not.toHaveBeenCalled()
  })

  it('handleDragEnter define dragOverIndex e handleDragLeave limpa', () => {
    const { dragOverIndex, handleDragEnter, handleDragLeave } = useTrailCourses(
      ref([courseA]),
      ref([]),
      vi.fn(),
    )
    handleDragEnter(0)
    expect(dragOverIndex.value).toBe(0)
    handleDragLeave()
    expect(dragOverIndex.value).toBeNull()
  })

  it('handleDrop limpa draggedIndex e dragOverIndex', () => {
    const { draggedIndex, dragOverIndex, handleDragStart, handleDragEnter, handleDrop } =
      useTrailCourses(ref([courseA, courseB]), ref([]), vi.fn())
    handleDragStart(0)
    handleDragEnter(1)
    handleDrop(1)
    expect(draggedIndex.value).toBeNull()
    expect(dragOverIndex.value).toBeNull()
  })
})

describe('useTrailCourses — syncFromProp', () => {
  it('atualiza localSelectedCourses com os novos valores', () => {
    const { localSelectedCourses, syncFromProp } = useTrailCourses(
      ref([courseA]),
      ref([]),
      vi.fn(),
    )
    syncFromProp([courseB, courseC])
    expect(localSelectedCourses.value.map((c) => c.id)).toEqual([2, 3])
  })
})
