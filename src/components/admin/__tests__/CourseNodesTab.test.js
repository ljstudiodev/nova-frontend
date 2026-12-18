import { shallowMount } from '@vue/test-utils'
import { ref } from 'vue'
import CourseNodesTab from '@/components/admin/CourseNodesTab.vue'
import NodeCard from '@/components/admin/NodeCard.vue'

vi.mock('@/composables/useCourseNodes', () => ({
  useCourseNodes: vi.fn(),
}))

import { useCourseNodes } from '@/composables/useCourseNodes'

let mockState

beforeEach(() => {
  vi.clearAllMocks()

  mockState = {
    localNodes: ref([]),
    isAddingNode: ref(false),
    isCreatingNode: ref(false),
    newNodeForm: ref({ name: '' }),
    init: vi.fn(),
    syncNodes: vi.fn(),
    onDragEnd: vi.fn(),
    createNode: vi.fn(),
    cancelCreate: vi.fn(() => {
      mockState.isAddingNode.value = false
      mockState.newNodeForm.value.name = ''
    }),
    handleNodeUpdate: vi.fn(),
    handleNodeDelete: vi.fn(),
  }

  useCourseNodes.mockReturnValue(mockState)
})

// Stub do draggable que renderiza o slot #item para cada elemento
const draggableStub = {
  name: 'draggable',
  props: { modelValue: { type: Array, default: () => [] } },
  emits: ['update:modelValue', 'start', 'end'],
  template:
    '<div><template v-for="(item, idx) in modelValue" :key="item.id || idx"><slot name="item" :element="item" :index="idx" /></template></div>',
}

const mountTab = (nodes = [], courseId = 1) =>
  shallowMount(CourseNodesTab, {
    props: { nodes, courseId },
    global: {
      stubs: {
        draggable: draggableStub,
      },
    },
  })

describe('CourseNodesTab — renderização inicial', () => {
  it('sem módulos, não mostra cartão nem texto de vazio — só o botão de adicionar', () => {
    const w = mountTab()
    expect(w.text()).not.toContain('Nenhum módulo')
    expect(w.find('.add-node-button').exists()).toBe(true)
  })

  it('exibe o botão "Adicionar módulo" no fim da lista quando já há módulos', () => {
    mockState.localNodes.value = [{ id: 1, name: 'Módulo A', order: 1 }]
    const w = mountTab([], 1)
    expect(w.find('.add-node-button').text()).toContain('Adicionar módulo')
  })

  it('não exibe o botão de adicionar quando courseId é null', () => {
    const w = mountTab([], null)
    expect(w.find('.add-node-button').exists()).toBe(false)
  })

  it('exibe mensagem "Salve o curso primeiro" quando courseId é null', () => {
    const w = mountTab([], null)
    expect(w.text()).toContain('Salve o curso primeiro')
  })

})

describe('CourseNodesTab — lista de módulos', () => {
  it('o botão de adicionar fica depois da lista, com os módulos existentes', () => {
    mockState.localNodes.value = [{ id: 1, name: 'Módulo A', order: 1 }]
    const w = mountTab([])
    expect(w.findAllComponents(NodeCard)).toHaveLength(1)
    expect(w.find('.add-node-button').exists()).toBe(true)
  })

  it('renderiza um NodeCard por módulo em localNodes', () => {
    mockState.localNodes.value = [
      { id: 1, name: 'Módulo A', order: 1 },
      { id: 2, name: 'Módulo B', order: 2 },
    ]
    const w = mountTab([])
    expect(w.findAllComponents(NodeCard)).toHaveLength(2)
  })

  it('chama handleNodeUpdate quando NodeCard emite "update"', async () => {
    mockState.localNodes.value = [{ id: 1, name: 'Módulo A', order: 1 }]
    const w = mountTab([])
    const updated = { id: 1, name: 'Módulo Atualizado', order: 1 }
    await w.findComponent(NodeCard).vm.$emit('update', updated)
    expect(mockState.handleNodeUpdate).toHaveBeenCalledWith(updated)
  })

  it('chama handleNodeDelete quando NodeCard emite "delete"', async () => {
    mockState.localNodes.value = [{ id: 1, name: 'Módulo A', order: 1 }]
    const w = mountTab([])
    await w.findComponent(NodeCard).vm.$emit('delete', 1)
    expect(mockState.handleNodeDelete).toHaveBeenCalledWith(1)
  })
})

describe('CourseNodesTab — criação inline', () => {
  it('clicar "Adicionar módulo" (sem módulos) abre a criação inline', async () => {
    const w = mountTab()
    await w.find('.add-node-button').trigger('click')
    expect(mockState.isAddingNode.value).toBe(true)
  })

  it('clicar "Adicionar módulo" (com módulos existentes) abre a criação inline', async () => {
    mockState.localNodes.value = [{ id: 1, name: 'Módulo A', order: 1 }]
    const w = mountTab([], 1)
    await w.find('.add-node-button').trigger('click')
    expect(mockState.isAddingNode.value).toBe(true)
  })

  it('exibe o card de criação inline quando isAddingNode=true', () => {
    mockState.isAddingNode.value = true
    const w = mountTab()
    expect(w.find('input#node-name').exists()).toBe(true)
  })

  it('clicar Cancelar chama cancelCreate', async () => {
    mockState.isAddingNode.value = true
    const w = mountTab()
    const cancelBtn = w.find('button[title="Cancelar"]')
    await cancelBtn.trigger('click')
    expect(mockState.cancelCreate).toHaveBeenCalledTimes(1)
  })

  it('submeter formulário chama createNode', async () => {
    mockState.isAddingNode.value = true
    mockState.newNodeForm.value.name = 'Módulo Novo'
    const w = mountTab()
    await w.find('form').trigger('submit')
    expect(mockState.createNode).toHaveBeenCalledTimes(1)
  })

  it('botão de salvar fica desabilitado quando o nome está vazio', () => {
    mockState.isAddingNode.value = true
    const w = mountTab()
    expect(w.find('button[type="submit"]').element.disabled).toBe(true)
  })

  it('botão de salvar fica desabilitado quando isCreatingNode=true', () => {
    mockState.isAddingNode.value = true
    mockState.newNodeForm.value.name = 'Módulo Novo'
    mockState.isCreatingNode.value = true
    const w = mountTab()
    expect(w.find('button[type="submit"]').element.disabled).toBe(true)
  })
})

describe('CourseNodesTab — ciclo de vida', () => {
  it('chama init no onMounted', () => {
    mountTab()
    expect(mockState.init).toHaveBeenCalledTimes(1)
  })

  it('chama syncNodes quando props.nodes muda', async () => {
    const w = mountTab([])
    const newNodes = [{ id: 1, name: 'Novo', order: 1 }]
    await w.setProps({ nodes: newNodes })
    // Vue chama o watcher com (newValue, oldValue, onCleanup)
    expect(mockState.syncNodes.mock.calls[0][0]).toEqual(newNodes)
  })
})

describe('CourseNodesTab — botão de adicionar com a criação inline aberta', () => {
  it('esconde o botão de adicionar enquanto o cartão de criação está aberto', () => {
    mockState.isAddingNode.value = true
    const w = mountTab()
    expect(w.find('.add-node-button').exists()).toBe(false)
  })
})

describe('CourseNodesTab — v-model no formulário de novo módulo', () => {
  beforeEach(() => {
    mockState.isAddingNode.value = true
  })

  it('v-model atualiza newNodeForm.name ao digitar', async () => {
    const w = mountTab()
    await w.find('input#node-name').setValue('Módulo Digitado')
    expect(mockState.newNodeForm.value.name).toBe('Módulo Digitado')
  })
})

describe('CourseNodesTab — draggable v-model de módulos', () => {
  it('update:modelValue do draggable atualiza localNodes', async () => {
    mockState.localNodes.value = [{ id: 1, name: 'A', order: 1 }]
    const w = mountTab([])
    const novaLista = [
      { id: 2, name: 'B', order: 1 },
      { id: 1, name: 'A', order: 2 },
    ]
    await w.findComponent({ name: 'draggable' }).vm.$emit('update:modelValue', novaLista)
    expect(mockState.localNodes.value).toEqual(novaLista)
  })

  it('evento start do draggable não causa erros (onDragStart no-op)', async () => {
    mockState.localNodes.value = [{ id: 1, name: 'A', order: 1 }]
    const w = mountTab([])
    // onDragStart é um no-op; emitir "start" não deve lançar exceção
    expect(() => w.findComponent({ name: 'draggable' }).vm.$emit('start')).not.toThrow()
  })
})

describe('CourseNodesTab — criação pedida pelo pai', () => {
  it('expõe startCreate, que abre o cartão de novo módulo', async () => {
    const w = mountTab()
    expect(mockState.isAddingNode.value).toBe(false)
    w.vm.startCreate()
    expect(mockState.isAddingNode.value).toBe(true)
  })
})
