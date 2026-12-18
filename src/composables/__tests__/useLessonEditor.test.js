import { ref } from 'vue'
import { useLessonEditor } from '@/composables/useLessonEditor'

vi.mock('@/services/lesson.service', () => ({
  default: {
    update: vi.fn(),
    delete: vi.fn(),
  },
}))

import lessonService from '@/services/lesson.service'

const makeLesson = (overrides = {}) => ({
  id: 1,
  name: 'Aula A',
  node_id: 10,
  video_path: null,
  order: 1,
  ...overrides,
})

beforeEach(() => {
  vi.clearAllMocks()
})

describe('useLessonEditor — estado inicial', () => {
  it('começa sem modo de edição ativo', () => {
    const { isEditing, isSaving, editForm } = useLessonEditor(ref(makeLesson()), vi.fn())
    expect(isEditing.value).toBe(false)
    expect(isSaving.value).toBe(false)
    expect(editForm.value).toEqual({ name: '' })
  })
})

describe('useLessonEditor — startEdit', () => {
  it('ativa isEditing e preenche editForm com o nome da aula', () => {
    const lesson = ref(makeLesson({ name: 'Aula X' }))
    const { isEditing, editForm, startEdit } = useLessonEditor(lesson, vi.fn())
    startEdit()
    expect(isEditing.value).toBe(true)
    expect(editForm.value.name).toBe('Aula X')
  })
})

describe('useLessonEditor — cancelEdit', () => {
  it('desativa isEditing e limpa o formulário', () => {
    const lesson = ref(makeLesson())
    const { isEditing, editForm, startEdit, cancelEdit } = useLessonEditor(lesson, vi.fn())
    startEdit()
    editForm.value.name = 'Mudou'
    cancelEdit()
    expect(isEditing.value).toBe(false)
    expect(editForm.value).toEqual({ name: '' })
  })
})

describe('useLessonEditor — saveEdit', () => {
  it('não chama o serviço quando o nome está em branco', async () => {
    const lesson = ref(makeLesson())
    const emit = vi.fn()
    const { editForm, saveEdit } = useLessonEditor(lesson, emit)
    editForm.value.name = '   '
    await saveEdit()
    expect(lessonService.update).not.toHaveBeenCalled()
    expect(emit).not.toHaveBeenCalled()
  })

  it('chama lessonService.update com name, node_id e order (sem video_path)', async () => {
    const updated = makeLesson({ name: 'Atualizada' })
    lessonService.update.mockResolvedValue({ data: updated })
    const lesson = ref(makeLesson({ id: 1, node_id: 10, order: 2 }))
    const emit = vi.fn()
    const { editForm, startEdit, saveEdit } = useLessonEditor(lesson, emit)
    startEdit()
    editForm.value.name = 'Atualizada'
    await saveEdit()
    expect(lessonService.update).toHaveBeenCalledWith(1, {
      name: 'Atualizada',
      node_id: 10,
      order: 2,
    })
    expect(emit).toHaveBeenCalledWith('update', updated)
  })

  it('não inclui video_path no payload (vídeo gerido pelo Azure Blob SAS)', async () => {
    lessonService.update.mockResolvedValue({ data: makeLesson() })
    const lesson = ref(makeLesson({ id: 1, node_id: 5 }))
    const { editForm, startEdit, saveEdit } = useLessonEditor(lesson, vi.fn())
    startEdit()
    editForm.value.name = 'OK'
    await saveEdit()
    const [, body] = lessonService.update.mock.calls[0]
    expect(body).not.toHaveProperty('video_path')
  })

  it('fecha a edição após salvar com sucesso', async () => {
    lessonService.update.mockResolvedValue({ data: makeLesson() })
    const lesson = ref(makeLesson())
    const { isEditing, editForm, startEdit, saveEdit } = useLessonEditor(lesson, vi.fn())
    startEdit()
    editForm.value.name = 'OK'
    await saveEdit()
    expect(isEditing.value).toBe(false)
  })

  it('exibe alert e mantém isEditing=true quando o serviço falha', async () => {
    lessonService.update.mockRejectedValue(new Error('fail'))
    vi.stubGlobal('alert', vi.fn())
    const lesson = ref(makeLesson())
    const emit = vi.fn()
    const { isEditing, editForm, startEdit, saveEdit } = useLessonEditor(lesson, emit)
    startEdit()
    editForm.value.name = 'Vai falhar'
    await saveEdit()
    expect(alert).toHaveBeenCalled()
    expect(isEditing.value).toBe(true)
    expect(emit).not.toHaveBeenCalled()
    vi.unstubAllGlobals()
  })

  it('sempre restaura isSaving=false mesmo com erro', async () => {
    lessonService.update.mockRejectedValue(new Error('fail'))
    vi.stubGlobal('alert', vi.fn())
    const lesson = ref(makeLesson())
    const { isSaving, editForm, startEdit, saveEdit } = useLessonEditor(lesson, vi.fn())
    startEdit()
    editForm.value.name = 'Teste'
    await saveEdit()
    expect(isSaving.value).toBe(false)
    vi.unstubAllGlobals()
  })
})

describe('useLessonEditor — confirmDelete', () => {
  it('chama lessonService.delete e emite delete quando o usuário confirma', async () => {
    vi.stubGlobal('confirm', vi.fn(() => true))
    lessonService.delete.mockResolvedValue()
    const lesson = ref(makeLesson({ id: 5 }))
    const emit = vi.fn()
    const { confirmDelete } = useLessonEditor(lesson, emit)
    await confirmDelete()
    expect(lessonService.delete).toHaveBeenCalledWith(5)
    expect(emit).toHaveBeenCalledWith('delete', 5)
    vi.unstubAllGlobals()
  })

  it('não chama o serviço quando o usuário cancela', async () => {
    vi.stubGlobal('confirm', vi.fn(() => false))
    const lesson = ref(makeLesson())
    const emit = vi.fn()
    const { confirmDelete } = useLessonEditor(lesson, emit)
    await confirmDelete()
    expect(lessonService.delete).not.toHaveBeenCalled()
    expect(emit).not.toHaveBeenCalled()
    vi.unstubAllGlobals()
  })

  it('exibe alert quando o serviço de exclusão falha', async () => {
    vi.stubGlobal('confirm', vi.fn(() => true))
    vi.stubGlobal('alert', vi.fn())
    lessonService.delete.mockRejectedValue(new Error('fail'))
    const lesson = ref(makeLesson())
    const emit = vi.fn()
    const { confirmDelete } = useLessonEditor(lesson, emit)
    await confirmDelete()
    expect(alert).toHaveBeenCalled()
    expect(emit).not.toHaveBeenCalled()
    vi.unstubAllGlobals()
  })
})
