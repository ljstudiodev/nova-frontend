import { mount } from '@vue/test-utils'
import { ref, computed } from 'vue'
import { createI18n } from 'vue-i18n'
import TrailCoursesList from '@/components/admin/TrailCoursesList.vue'
import pt from '@/i18n/pt.json'

const i18n = createI18n({ legacy: false, locale: 'pt', messages: { pt } })

vi.mock('@/composables/useTenantColors', () => ({
  useTenantColors: vi.fn(() => ({ primaryColor: ref('#000000') })),
}))

vi.mock('@/composables/useTrailCourses', () => ({
  useTrailCourses: vi.fn(),
}))

import { useTrailCourses } from '@/composables/useTrailCourses'

const makeCourse = (overrides = {}) => ({
  id: 1,
  name: 'Curso A',
  duration: '2h',
  lessons_count: 10,
  ...overrides,
})

let mockState

beforeEach(() => {
  vi.clearAllMocks()

  mockState = {
    localSelectedCourses: ref([]),
    draggedIndex: ref(null),
    dragOverIndex: ref(null),
    availableCoursesFiltered: ref([]),
    addCourse: vi.fn(),
    removeCourse: vi.fn(),
    moveUp: vi.fn(),
    moveDown: vi.fn(),
    handleDragStart: vi.fn(),
    handleDragEnter: vi.fn(),
    handleDragLeave: vi.fn(),
    handleDrop: vi.fn(),
    syncFromProp: vi.fn(),
  }

  useTrailCourses.mockReturnValue(mockState)
})

const mountList = (selectedCourses = [], availableCourses = []) =>
  mount(TrailCoursesList, {
    props: { selectedCourses, availableCourses },
    global: { plugins: [i18n] },
  })

describe('TrailCoursesList — cursos disponíveis', () => {
  it('exibe mensagem quando não há cursos disponíveis', () => {
    mockState.availableCoursesFiltered.value = []
    const w = mountList()
    expect(w.text()).toContain('Todos os seus cursos já foram adicionados à trilha')
  })

  it('renderiza lista de cursos disponíveis', () => {
    mockState.availableCoursesFiltered.value = [
      makeCourse({ id: 1, name: 'Curso A' }),
      makeCourse({ id: 2, name: 'Curso B' }),
    ]
    const w = mountList()
    expect(w.text()).toContain('Curso A')
    expect(w.text()).toContain('Curso B')
  })

  it('exibe duração e contagem de aulas do curso disponível', () => {
    mockState.availableCoursesFiltered.value = [
      makeCourse({ id: 1, duration: '3h30min', lessons_count: 15 }),
    ]
    const w = mountList()
    expect(w.text()).toContain('3h30min')
    expect(w.text()).toContain('15 aulas')
  })

  it('clicar Adicionar chama addCourse com o curso correto', async () => {
    const course = makeCourse({ id: 5, name: 'Curso Exemplo' })
    mockState.availableCoursesFiltered.value = [course]
    const w = mountList()
    await w.find('button.add-course-button').trigger('click')
    expect(mockState.addCourse).toHaveBeenCalledWith(course)
  })
})

describe('TrailCoursesList — cursos na trilha', () => {
  it('exibe mensagem quando a trilha está vazia', () => {
    mockState.localSelectedCourses.value = []
    const w = mountList()
    expect(w.text()).toContain('Nenhum curso adicionado')
  })

  it('mostra contagem de 0 cursos quando vazia', () => {
    mockState.localSelectedCourses.value = []
    const w = mountList()
    expect(w.text()).toContain('0 cursos')
  })

  it('mostra contagem no singular com 1 curso', () => {
    mockState.localSelectedCourses.value = [makeCourse()]
    const w = mountList()
    expect(w.text()).toContain('1 curso')
  })

  it('mostra contagem no plural com múltiplos cursos', () => {
    mockState.localSelectedCourses.value = [makeCourse({ id: 1 }), makeCourse({ id: 2 })]
    const w = mountList()
    expect(w.text()).toContain('2 cursos')
  })

  it('renderiza os cursos selecionados', () => {
    mockState.localSelectedCourses.value = [
      makeCourse({ id: 1, name: 'Fundamentos' }),
      makeCourse({ id: 2, name: 'Avançado' }),
    ]
    const w = mountList()
    expect(w.text()).toContain('Fundamentos')
    expect(w.text()).toContain('Avançado')
  })

  it('exibe índice de ordem nos cursos selecionados', () => {
    mockState.localSelectedCourses.value = [makeCourse({ id: 1 }), makeCourse({ id: 2 })]
    const w = mountList()
    expect(w.text()).toContain('1')
    expect(w.text()).toContain('2')
  })

  it('clicar Remover chama removeCourse com o índice correto', async () => {
    mockState.localSelectedCourses.value = [makeCourse({ id: 1, name: 'A' })]
    const w = mountList()
    await w.find('[title="Remover"]').trigger('click')
    expect(mockState.removeCourse).toHaveBeenCalledWith(0)
  })

  it('clicar Mover para cima chama moveUp com o índice correto', async () => {
    mockState.localSelectedCourses.value = [
      makeCourse({ id: 1, name: 'A' }),
      makeCourse({ id: 2, name: 'B' }),
    ]
    const w = mountList()
    const moveUpBtns = w.findAll('[title="Mover para cima"]')
    await moveUpBtns[1].trigger('click') // segundo curso
    expect(mockState.moveUp).toHaveBeenCalledWith(1)
  })

  it('clicar Mover para baixo chama moveDown com o índice correto', async () => {
    mockState.localSelectedCourses.value = [
      makeCourse({ id: 1, name: 'A' }),
      makeCourse({ id: 2, name: 'B' }),
    ]
    const w = mountList()
    const moveDownBtns = w.findAll('[title="Mover para baixo"]')
    await moveDownBtns[0].trigger('click') // primeiro curso
    expect(mockState.moveDown).toHaveBeenCalledWith(0)
  })

  it('botão "Mover para cima" do primeiro item está desabilitado', () => {
    mockState.localSelectedCourses.value = [makeCourse({ id: 1 }), makeCourse({ id: 2 })]
    const w = mountList()
    const firstMoveUp = w.findAll('[title="Mover para cima"]')[0]
    expect(firstMoveUp.element.disabled).toBe(true)
  })

  it('botão "Mover para baixo" do último item está desabilitado', () => {
    mockState.localSelectedCourses.value = [makeCourse({ id: 1 }), makeCourse({ id: 2 })]
    const w = mountList()
    const moveDownBtns = w.findAll('[title="Mover para baixo"]')
    expect(moveDownBtns[moveDownBtns.length - 1].element.disabled).toBe(true)
  })

  it('botão "Mover para cima" de itens intermediários está habilitado', () => {
    mockState.localSelectedCourses.value = [
      makeCourse({ id: 1 }),
      makeCourse({ id: 2 }),
      makeCourse({ id: 3 }),
    ]
    const w = mountList()
    const moveUpBtns = w.findAll('[title="Mover para cima"]')
    expect(moveUpBtns[1].element.disabled).toBe(false)
  })
})

describe('TrailCoursesList — drag-and-drop', () => {
  it('dragstart chama handleDragStart com o índice', async () => {
    mockState.localSelectedCourses.value = [makeCourse({ id: 1 })]
    const w = mountList()
    await w.find('.selected-course-card').trigger('dragstart')
    expect(mockState.handleDragStart).toHaveBeenCalledWith(0)
  })

  it('drop chama handleDrop com o índice', async () => {
    mockState.localSelectedCourses.value = [makeCourse({ id: 1 })]
    const w = mountList()
    await w.find('.selected-course-card').trigger('drop')
    expect(mockState.handleDrop).toHaveBeenCalledWith(0)
  })

  it('dragenter chama handleDragEnter com o índice', async () => {
    mockState.localSelectedCourses.value = [makeCourse({ id: 1 })]
    const w = mountList()
    await w.find('.selected-course-card').trigger('dragenter')
    expect(mockState.handleDragEnter).toHaveBeenCalledWith(0)
  })

  it('dragleave chama handleDragLeave', async () => {
    mockState.localSelectedCourses.value = [makeCourse({ id: 1 })]
    const w = mountList()
    await w.find('.selected-course-card').trigger('dragleave')
    expect(mockState.handleDragLeave).toHaveBeenCalled()
  })
})

describe('TrailCoursesList — watch em selectedCourses', () => {
  it('chama syncFromProp quando props.selectedCourses muda', async () => {
    const w = mountList([])
    const newSelected = [makeCourse({ id: 99 })]
    await w.setProps({ selectedCourses: newSelected })
    // Vue chama o watcher com (newValue, oldValue, onCleanup)
    expect(mockState.syncFromProp.mock.calls[0][0]).toEqual(newSelected)
  })
})

describe('TrailCoursesList — classes condicionais de drag', () => {
  beforeEach(() => {
    mockState.localSelectedCourses.value = [
      makeCourse({ id: 1, name: 'A' }),
      makeCourse({ id: 2, name: 'B' }),
    ]
  })

  it('aplica opacity-50 apenas no item sendo arrastado', () => {
    mockState.draggedIndex.value = 0
    const w = mountList()
    const cards = w.findAll('.selected-course-card')
    expect(cards[0].classes()).toContain('opacity-50')
    expect(cards[1].classes()).not.toContain('opacity-50')
  })

  it('não aplica opacity-50 quando nenhum item está sendo arrastado', () => {
    mockState.draggedIndex.value = null
    const w = mountList()
    w.findAll('.selected-course-card').forEach((card) => {
      expect(card.classes()).not.toContain('opacity-50')
    })
  })

  it('aplica course-drag-over apenas no item alvo do drag', () => {
    mockState.dragOverIndex.value = 1
    const w = mountList()
    const cards = w.findAll('.selected-course-card')
    expect(cards[1].classes()).toContain('course-drag-over')
    expect(cards[0].classes()).not.toContain('course-drag-over')
  })

  it('não aplica course-drag-over quando não há drag ativo', () => {
    mockState.dragOverIndex.value = null
    const w = mountList()
    w.findAll('.selected-course-card').forEach((card) => {
      expect(card.classes()).not.toContain('course-drag-over')
    })
  })
})

describe('TrailCoursesList — busca entre os disponíveis', () => {
  const many = (n) => Array.from({ length: n }, (_, i) => makeCourse({ id: i + 1, name: i === 0 ? 'Vue Avançado' : `Curso ${i + 1}` }))

  it('não mostra a caixa de busca com poucos cursos', () => {
    mockState.availableCoursesFiltered.value = many(5)
    expect(mountList().find('[data-testid="course-search"]').exists()).toBe(false)
  })

  it('mostra a caixa de busca quando a lista é grande', () => {
    mockState.availableCoursesFiltered.value = many(6)
    expect(mountList().find('[data-testid="course-search"]').exists()).toBe(true)
  })

  it('filtra por nome, sem diferenciar maiúsculas', async () => {
    mockState.availableCoursesFiltered.value = many(8)
    const w = mountList()
    await w.find('[data-testid="course-search"]').setValue('vue')
    expect(w.text()).toContain('Vue Avançado')
    expect(w.text()).not.toContain('Curso 3')
  })

  it('sem resultado mostra a mensagem de busca vazia, não a de "todos adicionados"', async () => {
    mockState.availableCoursesFiltered.value = many(8)
    const w = mountList()
    await w.find('[data-testid="course-search"]').setValue('zzz')
    expect(w.text()).toContain('Nenhum curso encontrado para essa busca')
    expect(w.text()).not.toContain('Todos os seus cursos já foram adicionados')
  })
})

describe('TrailCoursesList — detalhes dos cursos', () => {
  it('curso sem duração mostra só a quantidade de aulas', () => {
    mockState.availableCoursesFiltered.value = [makeCourse({ duration: null, lessons_count: 7 })]
    const w = mountList()
    expect(w.text()).toContain('7 aulas')
    expect(w.text()).not.toContain('null')
  })

  it('com duas ou mais seleções mostra a dica de reordenar; com uma, não', () => {
    mockState.localSelectedCourses.value = [makeCourse({ id: 1 })]
    expect(mountList().text()).not.toContain('Arraste os cursos')
    mockState.localSelectedCourses.value = [makeCourse({ id: 1 }), makeCourse({ id: 2, name: 'B' })]
    expect(mountList().text()).toContain('Arraste os cursos ou use as setas')
  })

  it('os botões de ação têm título traduzido', () => {
    mockState.localSelectedCourses.value = [makeCourse({ id: 1 }), makeCourse({ id: 2, name: 'B' })]
    const w = mountList()
    expect(w.find('[title="Mover para cima"]').exists()).toBe(true)
    expect(w.find('[title="Mover para baixo"]').exists()).toBe(true)
    expect(w.find('[title="Remover"]').exists()).toBe(true)
  })
})

describe('TrailCoursesList — capa do curso', () => {
  it('curso disponível com capa mostra a miniatura no lugar do ícone', () => {
    mockState.availableCoursesFiltered.value = [
      makeCourse({ id: 1, name: 'Com capa', thumbnail_path: 'https://pub/c.png' }),
      makeCourse({ id: 2, name: 'Sem capa' }),
    ]
    const w = mountList()
    const imgs = w.findAll('[data-testid="course-cover-img"]')
    expect(imgs).toHaveLength(1)
    expect(imgs[0].attributes('src')).toBe('https://pub/c.png')
  })
})
