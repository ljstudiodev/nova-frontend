import { shallowMount, flushPromises } from '@vue/test-utils'
import { ref } from 'vue'
import NodeCard from '@/components/admin/NodeCard.vue'
import LessonCard from '@/components/admin/LessonCard.vue'
import LessonCreateWizard from '@/components/admin/LessonCreateWizard.vue'
import NodeContentChooser from '@/components/admin/NodeContentChooser.vue'
import NodeExamModal from '@/components/admin/NodeExamModal.vue'
import examService from '@/services/exam.service'

vi.mock('@/services/exam.service', () => ({
  default: { listByNode: vi.fn().mockResolvedValue([]), delete: vi.fn() },
}))

vi.mock('@/composables/useTenantColors', () => ({
  useTenantColors: vi.fn(() => ({ primaryColor: ref('#000000') })),
}))

vi.mock('@/composables/useNodeEditor', () => ({
  useNodeEditor: vi.fn(),
}))

vi.mock('@/composables/useNodeLessons', () => ({
  useNodeLessons: vi.fn(),
}))

import { useNodeEditor } from '@/composables/useNodeEditor'
import { useNodeLessons } from '@/composables/useNodeLessons'

const makeNode = (overrides = {}) => ({
  id: 1,
  name: 'Módulo 1',
  order: 1,
  lessons: [],
  ...overrides,
})

let mockEditor, mockLessons

beforeEach(() => {
  vi.clearAllMocks()

  mockEditor = {
    isEditing: ref(false),
    isSaving: ref(false),
    editForm: ref({ name: '' }),
    startEdit: vi.fn(),
    cancelEdit: vi.fn(),
    saveEdit: vi.fn(),
    confirmDelete: vi.fn(),
  }

  mockLessons = {
    isExpanded: ref(false),
    lessons: ref([]),
    showAddLessonModal: ref(false),
    toggleExpanded: vi.fn(),
    addLesson: vi.fn(),
    handleLessonUpdate: vi.fn(),
    handleLessonDelete: vi.fn(),
    onLessonDragEnd: vi.fn(),
    initLessons: vi.fn(),
  }

  useNodeEditor.mockReturnValue(mockEditor)
  useNodeLessons.mockReturnValue(mockLessons)
})

// Stub do draggable que renderiza o slot #item para cada elemento
const draggableStub = {
  name: 'draggable',
  props: { modelValue: { type: Array, default: () => [] } },
  emits: ['update:modelValue', 'start', 'end'],
  template:
    '<div><template v-for="(item, idx) in modelValue" :key="item.id || idx"><slot name="item" :element="item" :index="idx" /></template></div>',
}

const mountCard = (node = makeNode(), index = 0, courseId = 1) =>
  shallowMount(NodeCard, {
    props: { node, index, courseId },
    global: {
      stubs: {
        Teleport: { template: '<div><slot /></div>' },
        draggable: draggableStub,
      },
    },
  })

describe('NodeCard — renderização inicial', () => {
  it('exibe o nome do módulo', () => {
    const w = mountCard(makeNode({ name: 'Introdução' }))
    expect(w.text()).toContain('Introdução')
  })

  it('exibe o número de ordem', () => {
    const w = mountCard(makeNode({ order: 3 }))
    expect(w.text()).toContain('3')
  })

  it('usa index+1 como fallback quando order é undefined', () => {
    const w = mountCard(makeNode({ order: undefined }), 4)
    expect(w.text()).toContain('5')
  })

  it('não exibe contagem de aulas quando lista está vazia', () => {
    mockLessons.lessons.value = []
    const w = mountCard()
    expect(w.text()).not.toContain('aula')
  })

  it('exibe contagem de aulas quando há lições carregadas', () => {
    mockLessons.lessons.value = [
      { id: 1, name: 'Aula A', order: 1 },
      { id: 2, name: 'Aula B', order: 2 },
    ]
    const w = mountCard()
    expect(w.text()).toContain('2 aulas')
  })

  it('exibe texto no singular com 1 aula', () => {
    mockLessons.lessons.value = [{ id: 1, name: 'Aula A', order: 1 }]
    const w = mountCard()
    expect(w.text()).toContain('1 aula')
  })
})

describe('NodeCard — modo visualização (isEditing=false)', () => {
  it('exibe botões Expandir e Excluir', () => {
    const w = mountCard()
    expect(w.find('[title="Expandir"]').exists()).toBe(true)
    expect(w.find('[title="Excluir"]').exists()).toBe(true)
  })

  it('não exibe botões Salvar nem Cancelar', () => {
    const w = mountCard()
    expect(w.find('[title="Salvar"]').exists()).toBe(false)
    expect(w.find('[title="Cancelar"]').exists()).toBe(false)
  })

  it('clicar botão Expandir chama toggleExpanded', async () => {
    const w = mountCard()
    await w.find('[title="Expandir"]').trigger('click')
    expect(mockLessons.toggleExpanded).toHaveBeenCalledTimes(1)
  })

  it('clicar no título chama startEdit do composable', async () => {
    const w = mountCard()
    await w.find('[title="Clique para editar o nome"]').trigger('click')
    expect(mockEditor.startEdit).toHaveBeenCalledTimes(1)
  })

  it('clicar Excluir chama confirmDelete', async () => {
    const w = mountCard()
    await w.find('[title="Excluir"]').trigger('click')
    expect(mockEditor.confirmDelete).toHaveBeenCalledTimes(1)
  })

  it('botão Expandir muda título para "Recolher" quando expandido', () => {
    mockLessons.isExpanded.value = true
    const w = mountCard()
    expect(w.find('[title="Recolher"]').exists()).toBe(true)
  })
})

describe('NodeCard — modo edição (isEditing=true)', () => {
  beforeEach(() => {
    mockEditor.isEditing.value = true
    mockEditor.editForm.value = { name: 'Módulo Editado' }
  })

  it('exibe input de edição do nome', () => {
    const w = mountCard()
    expect(w.find('input[placeholder="Nome do módulo"]').exists()).toBe(true)
  })

  it('oculta botões Expandir e Excluir', () => {
    const w = mountCard()
    expect(w.find('[title="Expandir"]').exists()).toBe(false)
    expect(w.find('[title="Excluir"]').exists()).toBe(false)
  })

  it('exibe botões Salvar e Cancelar', () => {
    const w = mountCard()
    expect(w.find('[title="Salvar"]').exists()).toBe(true)
    expect(w.find('[title="Cancelar"]').exists()).toBe(true)
  })

  it('clicar Salvar chama saveEdit', async () => {
    const w = mountCard()
    await w.find('[title="Salvar"]').trigger('click')
    expect(mockEditor.saveEdit).toHaveBeenCalledTimes(1)
  })

  it('clicar Cancelar chama cancelEdit', async () => {
    const w = mountCard()
    await w.find('[title="Cancelar"]').trigger('click')
    expect(mockEditor.cancelEdit).toHaveBeenCalledTimes(1)
  })

  it('Enter no input chama saveEdit', async () => {
    const w = mountCard()
    await w.find('input[placeholder="Nome do módulo"]').trigger('keyup.enter')
    expect(mockEditor.saveEdit).toHaveBeenCalledTimes(1)
  })

  it('Esc no input chama cancelEdit', async () => {
    const w = mountCard()
    await w.find('input[placeholder="Nome do módulo"]').trigger('keyup.esc')
    expect(mockEditor.cancelEdit).toHaveBeenCalledTimes(1)
  })

  it('botão Salvar fica desabilitado quando isSaving=true', () => {
    mockEditor.isSaving.value = true
    const w = mountCard()
    expect(w.find('[title="Salvar"]').element.disabled).toBe(true)
  })
})

describe('NodeCard — seção de aulas (isExpanded=true)', () => {
  beforeEach(() => {
    mockLessons.isExpanded.value = true
  })

  it('exibe a seção de aulas quando expandido', () => {
    const w = mountCard()
    expect(w.find('h4').text()).toBe('Aulas')
  })

  it('não exibe seção de aulas quando recolhido', () => {
    mockLessons.isExpanded.value = false
    const w = mountCard()
    expect(w.findAll('h4').some((el) => el.text() === 'Aulas')).toBe(false)
  })

  it('sem aulas, não mostra lista nem texto de vazio, só o botão de nova aula', () => {
    mockLessons.lessons.value = []
    const w = mountCard()
    expect(w.text()).not.toContain('Nenhuma aula')
    expect(w.findComponent({ name: 'draggable' }).exists()).toBe(false)
    expect(w.find('button.add-lesson-button').exists()).toBe(true)
  })

  it('sem prova, o botão é "Adicionar aula/prova" e abre o passo de escolha (não o wizard direto)', async () => {
    const w = mountCard()
    await flushPromises()
    const btn = w.find('button.add-lesson-button')
    expect(btn.text()).toContain('Adicionar aula/prova')
    await btn.trigger('click')
    expect(w.findComponent(NodeContentChooser).exists()).toBe(true)
    expect(mockLessons.showAddLessonModal.value).toBe(false)
  })

  it('com prova, o botão é "Adicionar aula" e abre direto o wizard de aula', async () => {
    examService.listByNode.mockResolvedValueOnce([{ id: 9, name: 'Prova 1', passing_score: 70 }])
    const w = mountCard()
    await flushPromises()
    const btn = w.find('button.add-lesson-button')
    expect(btn.text()).toContain('Adicionar aula')
    expect(btn.text()).not.toContain('/prova')
    await btn.trigger('click')
    expect(w.findComponent(NodeContentChooser).exists()).toBe(false)
    expect(mockLessons.showAddLessonModal.value).toBe(true)
  })
})

describe('NodeCard — passo de escolha (aula ou prova)', () => {
  const openChooser = async () => {
    mockLessons.isExpanded.value = true
    const w = mountCard()
    await flushPromises()
    await w.find('button.add-lesson-button').trigger('click')
    return w
  }

  it('escolher "lesson" abre o wizard de aula com a contagem deslocada em 1', async () => {
    const w = await openChooser()
    await w.findComponent(NodeContentChooser).vm.$emit('select', 'lesson')
    expect(w.findComponent(NodeContentChooser).exists()).toBe(false)
    expect(mockLessons.showAddLessonModal.value).toBe(true)
    expect(w.findComponent(LessonCreateWizard).props('stepOffset')).toBe(1)
  })

  it('escolher "exam" abre o wizard de prova com a contagem deslocada em 1', async () => {
    const w = await openChooser()
    await w.findComponent(NodeContentChooser).vm.$emit('select', 'exam')
    expect(w.findComponent(NodeContentChooser).exists()).toBe(false)
    expect(w.findComponent(NodeExamModal).props('stepOffset')).toBe(1)
  })

  it('voltar na primeira etapa do wizard devolve ao passo de escolha', async () => {
    const w = await openChooser()
    await w.findComponent(NodeContentChooser).vm.$emit('select', 'lesson')
    await w.findComponent(LessonCreateWizard).vm.$emit('back')
    expect(mockLessons.showAddLessonModal.value).toBe(false)
    expect(w.findComponent(NodeContentChooser).exists()).toBe(true)
  })

  it('cancelar o passo de escolha fecha tudo', async () => {
    const w = await openChooser()
    await w.findComponent(NodeContentChooser).vm.$emit('close')
    expect(w.findComponent(NodeContentChooser).exists()).toBe(false)
  })
})

describe('NodeCard — assistente de nova aula (LessonCreateWizard)', () => {
  it('não renderiza o assistente enquanto showAddLessonModal=false', () => {
    expect(mountCard().findComponent(LessonCreateWizard).exists()).toBe(false)
  })

  it('renderiza o assistente com o id e o nome do módulo quando showAddLessonModal=true', () => {
    mockLessons.showAddLessonModal.value = true
    const wizard = mountCard(makeNode({ id: 7, name: 'Módulo Sete' })).findComponent(LessonCreateWizard)
    expect(wizard.exists()).toBe(true)
    expect(wizard.props()).toMatchObject({ nodeId: 7, moduleName: 'Módulo Sete' })
  })

  it('o evento close do assistente fecha showAddLessonModal', async () => {
    mockLessons.showAddLessonModal.value = true
    const w = mountCard()
    await w.findComponent(LessonCreateWizard).vm.$emit('close')
    expect(mockLessons.showAddLessonModal.value).toBe(false)
  })

  it('lesson-created entrega a aula nova para addLesson', async () => {
    mockLessons.showAddLessonModal.value = true
    const w = mountCard()
    const created = { id: 99, name: 'Nova', order: 3 }
    await w.findComponent(LessonCreateWizard).vm.$emit('lesson-created', created)
    expect(mockLessons.addLesson).toHaveBeenCalledWith(created)
  })
})

describe('NodeCard — onMounted', () => {
  it('chama initLessons quando node.lessons está definido', async () => {
    const node = makeNode({ lessons: [{ id: 1, name: 'A', order: 1 }] })
    mountCard(node)
    expect(mockLessons.initLessons).toHaveBeenCalledWith(node.lessons)
  })

  it('não chama initLessons quando node.lessons é undefined', () => {
    const node = makeNode({ lessons: undefined })
    mountCard(node)
    expect(mockLessons.initLessons).not.toHaveBeenCalled()
  })
})

describe('NodeCard — v-model no modo de edição', () => {
  beforeEach(() => {
    mockEditor.isEditing.value = true
    mockEditor.editForm.value = { name: 'Antigo' }
  })

  it('v-model atualiza editForm.name ao digitar', async () => {
    const w = mountCard()
    await w.find('input[placeholder="Nome do módulo"]').setValue('Novo Nome')
    expect(mockEditor.editForm.value.name).toBe('Novo Nome')
  })
})

describe('NodeCard — lista de aulas com draggable renderizando', () => {
  beforeEach(() => {
    mockLessons.isExpanded.value = true
    mockLessons.lessons.value = [
      { id: 1, name: 'Aula 1', order: 1 },
      { id: 2, name: 'Aula 2', order: 2 },
    ]
  })

  it('renderiza um LessonCard por aula quando expandido', () => {
    const w = mountCard()
    expect(w.findAllComponents(LessonCard)).toHaveLength(2)
  })

  it('chama handleLessonUpdate quando LessonCard emite "update"', async () => {
    const w = mountCard()
    const updated = { id: 1, name: 'Atualizada', order: 1 }
    await w.findComponent(LessonCard).vm.$emit('update', updated)
    expect(mockLessons.handleLessonUpdate).toHaveBeenCalledWith(updated)
  })

  it('chama handleLessonDelete quando LessonCard emite "delete"', async () => {
    const w = mountCard()
    await w.findComponent(LessonCard).vm.$emit('delete', 1)
    expect(mockLessons.handleLessonDelete).toHaveBeenCalledWith(1)
  })
})

describe('NodeCard — classes condicionais', () => {
  it('aplica rotate-180 no ícone de expansão quando módulo está expandido', () => {
    mockLessons.isExpanded.value = true
    const w = mountCard()
    expect(w.find('svg.transition-transform').classes()).toContain('rotate-180')
  })

  it('não aplica rotate-180 quando módulo está recolhido', () => {
    mockLessons.isExpanded.value = false
    const w = mountCard()
    expect(w.find('svg.transition-transform').classes()).not.toContain('rotate-180')
  })
})

describe('NodeCard — draggable v-model de aulas', () => {
  beforeEach(() => {
    mockLessons.isExpanded.value = true
    mockLessons.lessons.value = [
      { id: 1, name: 'Aula 1', order: 1 },
      { id: 2, name: 'Aula 2', order: 2 },
    ]
  })

  it('update:modelValue do draggable atualiza a lista de aulas', async () => {
    const w = mountCard()
    const reordenada = [
      { id: 2, name: 'Aula 2', order: 1 },
      { id: 1, name: 'Aula 1', order: 2 },
    ]
    await w.findComponent({ name: 'draggable' }).vm.$emit('update:modelValue', reordenada)
    expect(mockLessons.lessons.value).toEqual(reordenada)
  })

  it('evento start do draggable de aulas não causa erros (onLessonDragStart no-op)', () => {
    const w = mountCard()
    expect(() => w.findComponent({ name: 'draggable' }).vm.$emit('start')).not.toThrow()
  })
})
