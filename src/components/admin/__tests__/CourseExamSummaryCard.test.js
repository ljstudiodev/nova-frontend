import { mount, flushPromises } from '@vue/test-utils'
import { ref } from 'vue'
import CourseExamSummaryCard from '@/components/admin/CourseExamSummaryCard.vue'
import examService from '@/services/exam.service'

vi.mock('@/composables/useTenantColors', () => ({
  useTenantColors: vi.fn(() => ({ primaryColor: ref('#000000') })),
}))

vi.mock('@/services/exam.service', () => ({
  default: { listByCourse: vi.fn(), delete: vi.fn() },
}))

const RouterLinkStub = {
  props: ['to'],
  template: '<a :data-to="JSON.stringify(to)"><slot /></a>',
}

const exam = (overrides = {}) => ({
  id: 9,
  name: 'Prova Final do Curso',
  description: 'Avalia o conteúdo todo.',
  duration_minutes: 60,
  passing_score: 70,
  max_attempts: 3,
  is_active: true,
  ...overrides,
})

const mountCard = async (courseId = 5) => {
  const w = mount(CourseExamSummaryCard, {
    props: { courseId },
    global: { stubs: { 'router-link': RouterLinkStub } },
  })
  await flushPromises()
  return w
}

beforeEach(() => {
  vi.clearAllMocks()
  examService.listByCourse.mockResolvedValue([])
})

describe('CourseExamSummaryCard — sem prova', () => {
  it('mostra só o botão de adicionar, sem texto de vazio', async () => {
    const w = await mountCard()
    expect(w.find('[data-testid="final-exam-add"]').text()).toContain('Adicionar prova final')
    expect(w.text()).not.toContain('Nenhuma prova')
    expect(w.find('[data-testid="final-exam-card"]').exists()).toBe(false)
  })

  it('o botão aponta para a criação da prova do curso', async () => {
    const w = await mountCard(5)
    const to = JSON.parse(w.find('[data-testid="final-exam-add"]').attributes('data-to'))
    expect(to).toEqual({ name: 'exam-create', params: { courseId: 5 } })
  })

  it('busca a prova do curso ao montar', async () => {
    await mountCard(5)
    expect(examService.listByCourse).toHaveBeenCalledWith(5)
  })

  it('falha ao buscar mantém o estado sem prova', async () => {
    examService.listByCourse.mockRejectedValue(new Error('x'))
    const w = await mountCard()
    expect(w.find('[data-testid="final-exam-add"]').exists()).toBe(true)
  })
})

describe('CourseExamSummaryCard — com prova', () => {
  it('mostra nome, descrição e os números, e o título "Prova Final" só uma vez', async () => {
    examService.listByCourse.mockResolvedValue([exam()])
    const w = await mountCard()
    expect(w.text()).toContain('Prova Final do Curso')
    expect(w.text()).toContain('Avalia o conteúdo todo.')
    expect(w.text()).toContain('60 min')
    expect(w.text()).toContain('70%')
    expect(w.text()).toContain('3 tentativas')
    expect(w.findAll('h2')).toHaveLength(1)
    expect(w.text()).not.toContain('Nenhuma')
  })

  it('aceita a resposta em { data: [...] }', async () => {
    examService.listByCourse.mockResolvedValue({ data: [exam({ name: 'Dentro de data' })] })
    const w = await mountCard()
    expect(w.text()).toContain('Dentro de data')
  })

  it('uma tentativa fica no singular', async () => {
    examService.listByCourse.mockResolvedValue([exam({ max_attempts: 1 })])
    const w = await mountCard()
    expect(w.text()).toContain('1 tentativa')
    expect(w.text()).not.toContain('1 tentativas')
  })

  it('sem descrição, não mostra a linha de descrição', async () => {
    examService.listByCourse.mockResolvedValue([exam({ description: '' })])
    const w = await mountCard()
    expect(w.find('.exam-description').exists()).toBe(false)
  })

  it('só marca "Inativa" quando a prova está inativa', async () => {
    examService.listByCourse.mockResolvedValue([exam({ is_active: false })])
    const inactive = await mountCard()
    expect(inactive.find('[data-testid="final-exam-inactive"]').exists()).toBe(true)

    examService.listByCourse.mockResolvedValue([exam({ is_active: true })])
    const active = await mountCard()
    expect(active.find('[data-testid="final-exam-inactive"]').exists()).toBe(false)
  })
})

describe('CourseExamSummaryCard — menu de três pontos', () => {
  const openMenu = async () => {
    examService.listByCourse.mockResolvedValue([exam()])
    const w = await mountCard()
    await w.find('[data-testid="final-exam-menu-btn"]').trigger('click')
    return w
  }

  it('o menu começa fechado e abre ao clicar nos pontinhos', async () => {
    examService.listByCourse.mockResolvedValue([exam()])
    const w = await mountCard()
    expect(w.find('[data-testid="final-exam-menu"]').exists()).toBe(false)
    await w.find('[data-testid="final-exam-menu-btn"]').trigger('click')
    expect(w.find('[data-testid="final-exam-menu"]').exists()).toBe(true)
  })

  it('"Editar" aponta para a edição da prova', async () => {
    const w = await openMenu()
    const to = JSON.parse(w.find('[data-testid="final-exam-edit"]').attributes('data-to'))
    expect(to).toEqual({ name: 'exam-edit', params: { courseId: 5, examId: 9 } })
  })

  it('fecha com Esc', async () => {
    const w = await openMenu()
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    await w.vm.$nextTick()
    expect(w.find('[data-testid="final-exam-menu"]').exists()).toBe(false)
  })

  it('fecha ao clicar fora', async () => {
    const w = await openMenu()
    document.body.click()
    await w.vm.$nextTick()
    expect(w.find('[data-testid="final-exam-menu"]').exists()).toBe(false)
  })

  it('"Excluir" confirma, exclui e volta ao estado sem prova', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    examService.delete.mockResolvedValue({})
    const w = await openMenu()
    await w.find('[data-testid="final-exam-delete"]').trigger('click')
    await flushPromises()
    expect(examService.delete).toHaveBeenCalledWith(9)
    expect(w.find('[data-testid="final-exam-add"]').exists()).toBe(true)
  })

  it('recusar a confirmação não exclui', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(false)
    const w = await openMenu()
    await w.find('[data-testid="final-exam-delete"]').trigger('click')
    await flushPromises()
    expect(examService.delete).not.toHaveBeenCalled()
    expect(w.find('[data-testid="final-exam-card"]').exists()).toBe(true)
  })

  it('erro ao excluir avisa e mantém a prova', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    const alertSpy = vi.spyOn(window, 'alert').mockImplementation(() => {})
    examService.delete.mockRejectedValue(new Error('x'))
    const w = await openMenu()
    await w.find('[data-testid="final-exam-delete"]').trigger('click')
    await flushPromises()
    expect(alertSpy).toHaveBeenCalled()
    expect(w.find('[data-testid="final-exam-card"]').exists()).toBe(true)
  })
})

describe('CourseExamSummaryCard — marcador de opcional', () => {
  it('não mostra o marcador por padrão', async () => {
    const w = await mountCard()
    expect(w.find('[data-testid="final-exam-optional"]').exists()).toBe(false)
  })

  it('com optional, mostra "Opcional" ao lado do título', async () => {
    const w = mount(CourseExamSummaryCard, {
      props: { courseId: 5, optional: true },
      global: { stubs: { 'router-link': RouterLinkStub } },
    })
    await flushPromises()
    expect(w.find('[data-testid="final-exam-optional"]').text()).toBe('Opcional')
    expect(w.find('h2').text()).toContain('Prova Final')
  })

  it('o texto do marcador pode ser traduzido', async () => {
    const w = mount(CourseExamSummaryCard, {
      props: { courseId: 5, optional: true, optionalLabel: 'Optional' },
      global: { stubs: { 'router-link': RouterLinkStub } },
    })
    await flushPromises()
    expect(w.find('[data-testid="final-exam-optional"]').text()).toBe('Optional')
  })
})
