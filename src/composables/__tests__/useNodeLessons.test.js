import { ref, nextTick } from 'vue'
import { setActivePinia, createPinia } from 'pinia'
import { useNodeLessons } from '@/composables/useNodeLessons'
import { useUploadStore } from '@/stores/upload.store'

vi.mock('@/services/lesson.service', () => ({
  default: {
    listByNode: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
  },
}))

import lessonService from '@/services/lesson.service'

const makeLesson = (overrides = {}) => ({ id: 1, name: 'Aula A', order: 1, ...overrides })
const makeNode = (overrides = {}) => ({ id: 5, name: 'Módulo 1', ...overrides })

beforeEach(() => {
  setActivePinia(createPinia())
  vi.clearAllMocks()
})

describe('useNodeLessons — estado inicial', () => {
  it('começa com lista vazia, recolhido e modal fechado', () => {
    const { isExpanded, lessons, showAddLessonModal } = useNodeLessons(ref(makeNode()))
    expect(isExpanded.value).toBe(false)
    expect(lessons.value).toEqual([])
    expect(showAddLessonModal.value).toBe(false)
  })

  it('não expõe estado de formulário de criação (delegado ao wizard)', () => {
    const result = useNodeLessons(ref(makeNode()))
    expect(result).not.toHaveProperty('newLessonForm')
    expect(result).not.toHaveProperty('newLessonFiles')
    expect(result).not.toHaveProperty('isCreatingLesson')
  })
})

describe('useNodeLessons — sortLessons', () => {
  it('ordena pelo campo order crescente', () => {
    const { sortLessons } = useNodeLessons(ref(makeNode()))
    const list = [
      makeLesson({ id: 3, order: 3 }),
      makeLesson({ id: 1, order: 1 }),
      makeLesson({ id: 2, order: 2 }),
    ]
    expect(sortLessons(list).map((l) => l.id)).toEqual([1, 2, 3])
  })

  it('trata order undefined como 0', () => {
    const { sortLessons } = useNodeLessons(ref(makeNode()))
    const list = [makeLesson({ id: 2, order: 2 }), makeLesson({ id: 1, order: undefined })]
    expect(sortLessons(list)[0].id).toBe(1)
  })

  it('não muta o array original', () => {
    const { sortLessons } = useNodeLessons(ref(makeNode()))
    const list = [makeLesson({ id: 2, order: 2 }), makeLesson({ id: 1, order: 1 })]
    const sorted = sortLessons(list)
    expect(sorted).not.toBe(list)
  })
})

describe('useNodeLessons — initLessons', () => {
  it('popula e ordena a lista com as aulas fornecidas', () => {
    const { lessons, initLessons } = useNodeLessons(ref(makeNode()))
    initLessons([makeLesson({ id: 2, order: 2 }), makeLesson({ id: 1, order: 1 })])
    expect(lessons.value.map((l) => l.id)).toEqual([1, 2])
  })

  it('não modifica a lista quando chamado com array vazio', () => {
    const { lessons, initLessons } = useNodeLessons(ref(makeNode()))
    initLessons([])
    expect(lessons.value).toHaveLength(0)
  })
})

describe('useNodeLessons — aulas já carregadas com o módulo', () => {
  it('lista pré-carregada vazia também conta como carregada: expandir não busca de novo', async () => {
    const { toggleExpanded, initLessons, lessons } = useNodeLessons(ref(makeNode()))
    initLessons([])
    await toggleExpanded()
    expect(lessonService.listByNode).not.toHaveBeenCalled()
    expect(lessons.value).toEqual([])
  })

  it('lista pré-carregada com aulas aparece sem expandir e sem requisição', () => {
    const { initLessons, lessons } = useNodeLessons(ref(makeNode()))
    initLessons([makeLesson({ id: 3 }), makeLesson({ id: 4, order: 2 })])
    expect(lessons.value).toHaveLength(2)
    expect(lessonService.listByNode).not.toHaveBeenCalled()
  })

  it('sem lista pré-carregada (undefined), expandir ainda busca', async () => {
    lessonService.listByNode.mockResolvedValue({ data: [makeLesson()] })
    const { initLessons, toggleExpanded } = useNodeLessons(ref(makeNode()))
    initLessons(undefined)
    await toggleExpanded()
    expect(lessonService.listByNode).toHaveBeenCalledTimes(1)
  })
})

describe('useNodeLessons — toggleExpanded', () => {
  it('expande e carrega aulas via API quando a lista está vazia', async () => {
    lessonService.listByNode.mockResolvedValue({ data: [makeLesson()] })
    const { isExpanded, lessons, toggleExpanded } = useNodeLessons(ref(makeNode({ id: 5 })))
    await toggleExpanded()
    expect(isExpanded.value).toBe(true)
    expect(lessons.value).toHaveLength(1)
    expect(lessonService.listByNode).toHaveBeenCalledWith(5)
  })

  it('recolhe sem chamar o serviço novamente', async () => {
    lessonService.listByNode.mockResolvedValue({ data: [makeLesson()] })
    const { isExpanded, toggleExpanded } = useNodeLessons(ref(makeNode()))
    await toggleExpanded() // expande + carrega
    await toggleExpanded() // recolhe
    expect(isExpanded.value).toBe(false)
    expect(lessonService.listByNode).toHaveBeenCalledTimes(1)
  })

  it('não recarrega quando a lista já tem aulas', async () => {
    const { lessons, toggleExpanded } = useNodeLessons(ref(makeNode()))
    lessons.value = [makeLesson()]
    await toggleExpanded()
    expect(lessonService.listByNode).not.toHaveBeenCalled()
  })

  it('ordena as aulas retornadas pela API', async () => {
    lessonService.listByNode.mockResolvedValue({
      data: [makeLesson({ id: 2, order: 2 }), makeLesson({ id: 1, order: 1 })],
    })
    const { lessons, toggleExpanded } = useNodeLessons(ref(makeNode()))
    await toggleExpanded()
    expect(lessons.value[0].id).toBe(1)
  })
})

describe('useNodeLessons — addLesson', () => {
  it('insere a lesson e reordena a lista', () => {
    const { lessons, addLesson } = useNodeLessons(ref(makeNode()))
    lessons.value = [makeLesson({ id: 1, order: 1 })]
    addLesson(makeLesson({ id: 2, order: 2 }))
    expect(lessons.value).toHaveLength(2)
    expect(lessons.value[1].id).toBe(2)
  })

  it('insere uma lesson com order menor no início da lista', () => {
    const { lessons, addLesson } = useNodeLessons(ref(makeNode()))
    lessons.value = [makeLesson({ id: 2, order: 2 })]
    addLesson(makeLesson({ id: 1, order: 1 }))
    expect(lessons.value[0].id).toBe(1)
  })
})

describe('useNodeLessons — handleLessonUpdate', () => {
  it('substitui a aula pelo id e reordena', () => {
    const { lessons, handleLessonUpdate } = useNodeLessons(ref(makeNode()))
    lessons.value = [makeLesson({ id: 1, order: 1 }), makeLesson({ id: 2, order: 2 })]
    handleLessonUpdate({ id: 1, name: 'Atualizada', order: 1 })
    expect(lessons.value.find((l) => l.id === 1).name).toBe('Atualizada')
  })

  it('não faz nada quando o id não existe', () => {
    const { lessons, handleLessonUpdate } = useNodeLessons(ref(makeNode()))
    lessons.value = [makeLesson({ id: 1 })]
    handleLessonUpdate({ id: 99, name: 'Fantasma' })
    expect(lessons.value).toHaveLength(1)
    expect(lessons.value[0].id).toBe(1)
  })
})

describe('useNodeLessons — handleLessonDelete', () => {
  it('remove a aula pelo id', () => {
    const { lessons, handleLessonDelete } = useNodeLessons(ref(makeNode()))
    lessons.value = [makeLesson({ id: 1 }), makeLesson({ id: 2 })]
    handleLessonDelete(1)
    expect(lessons.value).toHaveLength(1)
    expect(lessons.value[0].id).toBe(2)
  })
})

describe('useNodeLessons — onLessonDragEnd', () => {
  it('não chama o serviço quando oldIndex === newIndex', async () => {
    const { onLessonDragEnd } = useNodeLessons(ref(makeNode()))
    await onLessonDragEnd({ oldIndex: 1, newIndex: 1 })
    expect(lessonService.update).not.toHaveBeenCalled()
  })

  it('chama o serviço para cada aula com order diferente do esperado', async () => {
    lessonService.update.mockResolvedValue({})
    const node = ref(makeNode({ id: 5 }))
    const { lessons, onLessonDragEnd } = useNodeLessons(node)
    lessons.value = [makeLesson({ id: 1, order: 2 }), makeLesson({ id: 2, order: 1 })]
    await onLessonDragEnd({ oldIndex: 1, newIndex: 0 })
    expect(lessonService.update).toHaveBeenCalledTimes(2)
    expect(lessonService.update).toHaveBeenCalledWith(1, { node_id: 5, order: 1 })
    expect(lessonService.update).toHaveBeenCalledWith(2, { node_id: 5, order: 2 })
  })

  it('atualiza o campo order na lista local', async () => {
    lessonService.update.mockResolvedValue({})
    const { lessons, onLessonDragEnd } = useNodeLessons(ref(makeNode()))
    lessons.value = [makeLesson({ id: 1, order: 2 }), makeLesson({ id: 2, order: 1 })]
    await onLessonDragEnd({ oldIndex: 1, newIndex: 0 })
    expect(lessons.value[0].order).toBe(1)
    expect(lessons.value[1].order).toBe(2)
  })
})

describe('useNodeLessons — aula pronta na fila de uploads', () => {
  it('troca a aula da lista pela versão atualizada quando o backend registra o arquivo', async () => {
    const { lessons, initLessons } = useNodeLessons(ref(makeNode()))
    initLessons([makeLesson({ id: 1, video_path: null }), makeLesson({ id: 2, order: 2 })])

    useUploadStore().setReadyLesson(makeLesson({ id: 1, video_path: 'subject/video.mp4' }))
    await nextTick()

    expect(lessons.value.find((l) => l.id === 1).video_path).toBe('subject/video.mp4')
    expect(lessons.value).toHaveLength(2)
  })

  it('ignora aula que não pertence a este módulo', async () => {
    const { lessons, initLessons } = useNodeLessons(ref(makeNode()))
    initLessons([makeLesson({ id: 1 })])

    useUploadStore().setReadyLesson(makeLesson({ id: 99, video_path: 'x' }))
    await nextTick()

    expect(lessons.value.map((l) => l.id)).toEqual([1])
  })
})

describe('useNodeLessons — mídia da aula (thumbnail e vídeo)', () => {
  it('começa sem aula selecionada para troca de mídia', () => {
    expect(useNodeLessons(ref(makeNode())).mediaLesson.value).toBeNull()
  })

  it('openMediaModal seleciona a aula e closeMediaModal limpa', () => {
    const { mediaLesson, openMediaModal, closeMediaModal } = useNodeLessons(ref(makeNode()))
    const lesson = makeLesson({ id: 4 })

    openMediaModal(lesson)
    expect(mediaLesson.value).toEqual(lesson)

    closeMediaModal()
    expect(mediaLesson.value).toBeNull()
  })
})
