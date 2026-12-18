import { ref } from 'vue'
import { useCourseNodes } from '@/composables/useCourseNodes'

vi.mock('@/services/node.service', () => ({
  default: {
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
  },
}))

import nodeService from '@/services/node.service'

const makeNode = (overrides = {}) => ({ id: 1, name: 'Módulo A', order: 1, ...overrides })

beforeEach(() => {
  vi.clearAllMocks()
})

describe('useCourseNodes — estado inicial', () => {
  it('começa com lista vazia e criação inline fechada', () => {
    const { localNodes, isAddingNode, isCreatingNode } = useCourseNodes(
      ref([]),
      ref(1),
      vi.fn(),
    )
    expect(localNodes.value).toEqual([])
    expect(isAddingNode.value).toBe(false)
    expect(isCreatingNode.value).toBe(false)
  })
})

describe('useCourseNodes — sortNodes', () => {
  it('ordena pelo campo order crescente', () => {
    const { sortNodes } = useCourseNodes(ref([]), ref(1), vi.fn())
    const nodes = [
      makeNode({ id: 3, order: 3 }),
      makeNode({ id: 1, order: 1 }),
      makeNode({ id: 2, order: 2 }),
    ]
    expect(sortNodes(nodes).map((n) => n.id)).toEqual([1, 2, 3])
  })

  it('não muta o array original', () => {
    const { sortNodes } = useCourseNodes(ref([]), ref(1), vi.fn())
    const nodes = [makeNode({ id: 2, order: 2 }), makeNode({ id: 1, order: 1 })]
    const sorted = sortNodes(nodes)
    expect(sorted).not.toBe(nodes)
  })
})

describe('useCourseNodes — init', () => {
  it('popula localNodes com os nodes ordenados', () => {
    const nodes = [makeNode({ id: 2, order: 2 }), makeNode({ id: 1, order: 1 })]
    const { localNodes, init } = useCourseNodes(ref(nodes), ref(1), vi.fn())
    init()
    expect(localNodes.value.map((n) => n.id)).toEqual([1, 2])
  })
})

describe('useCourseNodes — syncNodes', () => {
  it('atualiza localNodes quando os ids mudam', () => {
    const { localNodes, syncNodes } = useCourseNodes(ref([]), ref(1), vi.fn())
    syncNodes([makeNode({ id: 5, order: 1 })])
    expect(localNodes.value[0].id).toBe(5)
  })

  it('não atualiza quando os ids são idênticos', () => {
    const nodes = [makeNode({ id: 1, order: 1 })]
    const { localNodes, init, syncNodes } = useCourseNodes(ref(nodes), ref(1), vi.fn())
    init()
    const nameAntes = localNodes.value[0].name
    syncNodes([makeNode({ id: 1, name: 'Nome diferente', order: 1 })])
    expect(localNodes.value[0].name).toBe(nameAntes)
  })
})

describe('useCourseNodes — createNode', () => {
  it('não faz nada quando courseId é null/undefined', async () => {
    const emit = vi.fn()
    const { newNodeForm, createNode } = useCourseNodes(ref([]), ref(null), emit)
    newNodeForm.value.name = 'Módulo X'
    await createNode()
    expect(nodeService.create).not.toHaveBeenCalled()
    expect(emit).not.toHaveBeenCalled()
  })

  it('chama o serviço com course_id inteiro e adiciona à lista', async () => {
    nodeService.create.mockResolvedValue({ data: makeNode({ id: 10, name: 'Novo', order: 0 }) })
    const emit = vi.fn()
    const { localNodes, newNodeForm, createNode } = useCourseNodes(ref([]), ref('3'), emit)
    newNodeForm.value.name = 'Novo'
    await createNode()
    expect(nodeService.create).toHaveBeenCalledWith({ name: 'Novo', course_id: 3, order: 0 })
    expect(localNodes.value).toHaveLength(1)
  })

  it('emite update:nodes e node-saved após criar', async () => {
    nodeService.create.mockResolvedValue({ data: makeNode({ id: 10, order: 0 }) })
    const emit = vi.fn()
    const { newNodeForm, isAddingNode, createNode } = useCourseNodes(ref([]), ref(1), emit)
    isAddingNode.value = true
    newNodeForm.value.name = 'Módulo'
    await createNode()
    expect(emit).toHaveBeenCalledWith('update:nodes', expect.any(Array))
    expect(emit).toHaveBeenCalledWith('node-saved')
    expect(isAddingNode.value).toBe(false)
    expect(newNodeForm.value.name).toBe('')
  })

  it('cancelCreate limpa o nome e fecha a criação inline', () => {
    const { newNodeForm, isAddingNode, cancelCreate } = useCourseNodes(ref([]), ref(1), vi.fn())
    isAddingNode.value = true
    newNodeForm.value.name = 'Rascunho'
    cancelCreate()
    expect(isAddingNode.value).toBe(false)
    expect(newNodeForm.value.name).toBe('')
  })

  it('exibe alert e restaura isCreatingNode=false quando falha', async () => {
    nodeService.create.mockRejectedValue(new Error('fail'))
    vi.stubGlobal('alert', vi.fn())
    const { isCreatingNode, newNodeForm, createNode } = useCourseNodes(ref([]), ref(1), vi.fn())
    newNodeForm.value.name = 'Vai falhar'
    await createNode()
    expect(alert).toHaveBeenCalled()
    expect(isCreatingNode.value).toBe(false)
    vi.unstubAllGlobals()
  })
})

describe('useCourseNodes — handleNodeUpdate', () => {
  it('substitui o node pelo id, reordena e emite update:nodes', () => {
    const emit = vi.fn()
    const { localNodes, init, handleNodeUpdate } = useCourseNodes(
      ref([makeNode({ id: 1, name: 'Antigo', order: 1 })]),
      ref(1),
      emit,
    )
    init()
    handleNodeUpdate({ id: 1, name: 'Novo', order: 1 })
    expect(localNodes.value[0].name).toBe('Novo')
    expect(emit).toHaveBeenCalledWith('update:nodes', expect.any(Array))
  })

  it('não faz nada quando o id não existe', () => {
    const emit = vi.fn()
    const { localNodes, init, handleNodeUpdate } = useCourseNodes(
      ref([makeNode({ id: 1 })]),
      ref(1),
      emit,
    )
    init()
    handleNodeUpdate({ id: 99, name: 'Fantasma' })
    expect(localNodes.value).toHaveLength(1)
    expect(emit).not.toHaveBeenCalled()
  })
})

describe('useCourseNodes — handleNodeDelete', () => {
  it('remove o node e emite update:nodes e node-saved', () => {
    const emit = vi.fn()
    const { localNodes, init, handleNodeDelete } = useCourseNodes(
      ref([makeNode({ id: 1 }), makeNode({ id: 2 })]),
      ref(1),
      emit,
    )
    init()
    handleNodeDelete(1)
    expect(localNodes.value).toHaveLength(1)
    expect(localNodes.value[0].id).toBe(2)
    expect(emit).toHaveBeenCalledWith('update:nodes', expect.any(Array))
    expect(emit).toHaveBeenCalledWith('node-saved')
  })
})

describe('useCourseNodes — onDragEnd', () => {
  it('não chama o serviço quando oldIndex === newIndex', async () => {
    const { onDragEnd } = useCourseNodes(ref([]), ref(1), vi.fn())
    await onDragEnd({ oldIndex: 0, newIndex: 0 })
    expect(nodeService.update).not.toHaveBeenCalled()
  })

  it('atualiza os orders e emite eventos quando os índices diferem', async () => {
    nodeService.update.mockResolvedValue({})
    const emit = vi.fn()
    const { localNodes, onDragEnd } = useCourseNodes(ref([]), ref('5'), emit)
    // Posição 0 tem order=2, posição 1 tem order=1 (trocados)
    localNodes.value = [makeNode({ id: 1, order: 2 }), makeNode({ id: 2, order: 1 })]
    await onDragEnd({ oldIndex: 1, newIndex: 0 })
    expect(nodeService.update).toHaveBeenCalled()
    expect(emit).toHaveBeenCalledWith('update:nodes', expect.any(Array))
    expect(emit).toHaveBeenCalledWith('node-saved')
  })

  it('exibe alert quando o serviço falha ao reordenar', async () => {
    nodeService.update.mockRejectedValue(new Error('fail'))
    vi.stubGlobal('alert', vi.fn())
    const { localNodes, onDragEnd } = useCourseNodes(ref([]), ref(1), vi.fn())
    localNodes.value = [makeNode({ id: 1, order: 2 }), makeNode({ id: 2, order: 1 })]
    await onDragEnd({ oldIndex: 1, newIndex: 0 })
    expect(alert).toHaveBeenCalled()
    vi.unstubAllGlobals()
  })
})
