import { ref, watch } from 'vue'
import lessonService from '@/services/lesson.service'
import { useUploadStore } from '@/stores/upload.store'

/**
 * Gerencia a lista de aulas dentro de um módulo (NodeCard).
 * A criação de novas aulas é delegada ao LessonCreateWizard / useLessonCreateWizard.
 *
 * @param {import('vue').Ref<Object>} nodeRef - ref reativa para o objeto node
 *   (precisa de .id; opcionalmente .lessons para pré-carga)
 */
export function useNodeLessons(nodeRef) {
  const isExpanded = ref(false)
  const lessons = ref([])
  const showAddLessonModal = ref(false)
  /** Aula cuja thumbnail/vídeo está sendo trocada (abre o LessonMediaModal). */
  const mediaLesson = ref(null)
  const uploadStore = useUploadStore()
  /** As aulas já vieram com o módulo (mesmo vazias): expandir não busca de novo. */
  const preloaded = ref(false)

  const sortLessons = (lessonsArray) => {
    return [...lessonsArray].sort((a, b) => (a.order || 0) - (b.order || 0))
  }

  /** Pré-carrega aulas já embutidas no objeto node (evita request desnecessário). */
  const initLessons = (initialLessons) => {
    if (!Array.isArray(initialLessons)) return
    preloaded.value = true
    if (initialLessons.length > 0) {
      lessons.value = sortLessons(initialLessons)
    }
  }

  const loadLessons = async () => {
    try {
      const response = await lessonService.listByNode(nodeRef.value.id)
      lessons.value = sortLessons(response.data || response || [])
    } catch {
      // lessons remain empty — node stays collapsed
    }
  }

  const toggleExpanded = () => {
    isExpanded.value = !isExpanded.value
    if (isExpanded.value && !preloaded.value && lessons.value.length === 0) {
      loadLessons()
    }
  }

  /** Adiciona a lesson recém-criada à lista ordenada. Chamado após o wizard concluir. */
  const addLesson = (lesson) => {
    lessons.value = sortLessons([...lessons.value, lesson])
  }

  const handleLessonUpdate = (updatedLesson) => {
    const index = lessons.value.findIndex((l) => l.id === updatedLesson.id)
    if (index !== -1) {
      lessons.value[index] = updatedLesson
      lessons.value = sortLessons(lessons.value)
    }
  }

  // Quando a fila de uploads confirma que o backend registrou o arquivo de uma
  // aula desta lista (video_path / anexo), troca pela versão atualizada.
  watch(
    () => uploadStore.lastReadyLesson,
    (readyLesson) => {
      if (readyLesson && lessons.value.some((l) => l.id === readyLesson.id)) {
        handleLessonUpdate(readyLesson)
      }
    },
  )

  const openMediaModal = (lesson) => {
    mediaLesson.value = lesson
  }

  const closeMediaModal = () => {
    mediaLesson.value = null
  }

  const handleLessonDelete = (lessonId) => {
    lessons.value = lessons.value.filter((l) => l.id !== lessonId)
  }

  const onLessonDragEnd = async (event) => {
    const { oldIndex, newIndex } = event
    if (oldIndex === newIndex) return

    const updates = []
    lessons.value.forEach((lesson, index) => {
      const newOrder = index + 1
      if (lesson.order !== newOrder) {
        updates.push({ id: lesson.id, oldOrder: lesson.order, newOrder })
        lesson.order = newOrder
      }
    })

    try {
      for (const update of updates) {
        await lessonService.update(update.id, {
          node_id: nodeRef.value.id,
          order: update.newOrder,
        })
      }
    } catch {
      // lesson order update failed — order may be inconsistent until reload
    }
  }

  return {
    isExpanded,
    lessons,
    showAddLessonModal,
    mediaLesson,
    sortLessons,
    initLessons,
    loadLessons,
    toggleExpanded,
    addLesson,
    handleLessonUpdate,
    handleLessonDelete,
    openMediaModal,
    closeMediaModal,
    onLessonDragEnd,
  }
}
