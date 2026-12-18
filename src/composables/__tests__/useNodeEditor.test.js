import { ref } from 'vue'
import { useNodeEditor } from '@/composables/useNodeEditor'

vi.mock('@/services/node.service', () => ({
  default: {
    update: vi.fn(),
    delete: vi.fn(),
  },
}))

import nodeService from '@/services/node.service'

const makeNode = (overrides = {}) => ({ id: 1, name: 'Módulo A', order: 1, ...overrides })

beforeEach(() => {
  vi.clearAllMocks()
})

describe('useNodeEditor — estado inicial', () => {
  it('começa sem modo de edição ativo', () => {
    const { isEditing, isSaving, editForm } = useNodeEditor(ref(makeNode()), ref(10), vi.fn())
    expect(isEditing.value).toBe(false)
    expect(isSaving.value).toBe(false)
    expect(editForm.value).toEqual({ name: '' })
  })
})

describe('useNodeEditor — startEdit', () => {
  it('ativa isEditing e preenche editForm com o nome do módulo', () => {
    const { isEditing, editForm, startEdit } = useNodeEditor(
      ref(makeNode({ name: 'Introdução' })),
      ref(10),
      vi.fn(),
    )
    startEdit()
    expect(isEditing.value).toBe(true)
    expect(editForm.value.name).toBe('Introdução')
  })
})

describe('useNodeEditor — cancelEdit', () => {
  it('desativa isEditing e limpa o formulário', () => {
    const { isEditing, editForm, startEdit, cancelEdit } = useNodeEditor(
      ref(makeNode()),
      ref(10),
      vi.fn(),
    )
    startEdit()
    editForm.value.name = 'Mudou'
    cancelEdit()
    expect(isEditing.value).toBe(false)
    expect(editForm.value.name).toBe('')
  })
})

describe('useNodeEditor — saveEdit', () => {
  it('não chama o serviço quando o nome está em branco', async () => {
    const emit = vi.fn()
    const { editForm, saveEdit } = useNodeEditor(ref(makeNode()), ref(10), emit)
    editForm.value.name = ''
    await saveEdit()
    expect(nodeService.update).not.toHaveBeenCalled()
    expect(emit).not.toHaveBeenCalled()
  })

  it('chama nodeService.update com course_id convertido para inteiro', async () => {
    const updated = makeNode({ name: 'Novo' })
    nodeService.update.mockResolvedValue({ data: updated })
    const emit = vi.fn()
    const { editForm, startEdit, saveEdit } = useNodeEditor(
      ref(makeNode({ id: 3, order: 2 })),
      ref('7'), // courseId como string
      emit,
    )
    startEdit()
    editForm.value.name = 'Novo'
    await saveEdit()
    expect(nodeService.update).toHaveBeenCalledWith(3, {
      name: 'Novo',
      course_id: 7,
      order: 2,
    })
    expect(emit).toHaveBeenCalledWith('update', updated)
  })

  it('usa order=0 como fallback quando node.order é undefined', async () => {
    nodeService.update.mockResolvedValue({ data: makeNode() })
    const node = ref(makeNode({ order: undefined }))
    const { editForm, startEdit, saveEdit } = useNodeEditor(node, ref(1), vi.fn())
    startEdit()
    editForm.value.name = 'OK'
    await saveEdit()
    expect(nodeService.update).toHaveBeenCalledWith(
      expect.any(Number),
      expect.objectContaining({ order: 0 }),
    )
  })

  it('fecha a edição após salvar com sucesso', async () => {
    nodeService.update.mockResolvedValue({ data: makeNode() })
    const { isEditing, editForm, startEdit, saveEdit } = useNodeEditor(
      ref(makeNode()),
      ref(1),
      vi.fn(),
    )
    startEdit()
    editForm.value.name = 'OK'
    await saveEdit()
    expect(isEditing.value).toBe(false)
  })

  it('exibe alert e mantém isSaving=false quando o serviço falha', async () => {
    nodeService.update.mockRejectedValue(new Error('fail'))
    vi.stubGlobal('alert', vi.fn())
    const { isSaving, editForm, startEdit, saveEdit } = useNodeEditor(
      ref(makeNode()),
      ref(1),
      vi.fn(),
    )
    startEdit()
    editForm.value.name = 'Vai falhar'
    await saveEdit()
    expect(alert).toHaveBeenCalled()
    expect(isSaving.value).toBe(false)
    vi.unstubAllGlobals()
  })
})

describe('useNodeEditor — confirmDelete', () => {
  it('chama nodeService.delete e emite delete quando confirmado', async () => {
    vi.stubGlobal('confirm', vi.fn(() => true))
    nodeService.delete.mockResolvedValue()
    const emit = vi.fn()
    const { confirmDelete } = useNodeEditor(ref(makeNode({ id: 9 })), ref(1), emit)
    await confirmDelete()
    expect(nodeService.delete).toHaveBeenCalledWith(9)
    expect(emit).toHaveBeenCalledWith('delete', 9)
    vi.unstubAllGlobals()
  })

  it('não faz nada quando o usuário cancela', async () => {
    vi.stubGlobal('confirm', vi.fn(() => false))
    const emit = vi.fn()
    const { confirmDelete } = useNodeEditor(ref(makeNode()), ref(1), emit)
    await confirmDelete()
    expect(nodeService.delete).not.toHaveBeenCalled()
    expect(emit).not.toHaveBeenCalled()
    vi.unstubAllGlobals()
  })

  it('exibe alert quando o serviço de exclusão falha', async () => {
    vi.stubGlobal('confirm', vi.fn(() => true))
    vi.stubGlobal('alert', vi.fn())
    nodeService.delete.mockRejectedValue(new Error('fail'))
    const emit = vi.fn()
    const { confirmDelete } = useNodeEditor(ref(makeNode()), ref(1), emit)
    await confirmDelete()
    expect(alert).toHaveBeenCalled()
    expect(emit).not.toHaveBeenCalled()
    vi.unstubAllGlobals()
  })
})
