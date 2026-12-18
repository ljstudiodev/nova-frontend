import { mount } from '@vue/test-utils'
import { ref } from 'vue'
import FilterSidebar from '@/components/forms/FilterSidebar.vue'

vi.mock('@/composables/useDarkMode', () => ({
  useDarkMode: vi.fn(() => ({ isDark: ref(false) })),
}))

vi.mock('@vuepic/vue-datepicker', () => ({
  default: {
    name: 'VueDatePicker',
    props: ['modelValue', 'placeholder'],
    emits: ['update:modelValue'],
    template: '<button data-testid="date-picker" :data-placeholder="placeholder" @click="$emit(\'update:modelValue\', [1, 2])"></button>',
  },
}))
vi.mock('@vuepic/vue-datepicker/dist/main.css', () => ({}))

const mountSidebar = (props = {}, slots = {}) =>
  mount(FilterSidebar, {
    props,
    slots: { default: '<input data-testid="field" />', ...slots },
    attachTo: document.body,
  })

const panel = (w) => w.get('[data-testid="filter-sidebar"]')
const clearBtn = (w) => w.get('[data-testid="filter-sidebar-clear"]')

describe('FilterSidebar — conteúdo', () => {
  it('renderiza os campos do slot padrão e o slot actions', () => {
    const w = mountSidebar({}, { actions: '<button data-testid="extra">+</button>' })
    expect(w.find('[data-testid="field"]').exists()).toBe(true)
    expect(w.find('[data-testid="extra"]').exists()).toBe(true)
  })

  it('no desktop não há título nem fundo: só a gaveta tem cabeçalho e fundo', () => {
    const w = mountSidebar({ title: 'Filtros' })
    const header = panel(w).get('h2').element.parentElement
    expect(header.className).toContain('lg:hidden')
    const classes = panel(w).classes()
    expect(classes).toEqual(expect.arrayContaining(['lg:bg-transparent', 'lg:shadow-none']))
    expect(classes).toEqual(expect.arrayContaining(['bg-white']))
    expect(classes).not.toContain('lg:rounded-lg')
  })

  it('mostra o título e usa-o como rótulo do painel', () => {
    const w = mountSidebar({ title: 'Filtros' })
    expect(panel(w).text()).toContain('Filtros')
    expect(panel(w).attributes('aria-label')).toBe('Filtros')
  })

  it('a coluna tem largura e posição próprias no desktop, sem wrapper (sticky)', () => {
    const root = mountSidebar().get('.filter-sidebar-root')
    expect(root.classes()).toEqual(expect.arrayContaining(['lg:w-64', 'lg:shrink-0', 'lg:sticky']))
  })

  it('o painel é uma coluna fixa no desktop e gaveta nas telas menores', () => {
    const classes = panel(mountSidebar()).classes()
    expect(classes).toEqual(expect.arrayContaining(['fixed', 'lg:static', 'lg:translate-x-0']))
  })
})

describe('FilterSidebar — botão de limpar', () => {
  it('fica escondido sem filtro aplicado', () => {
    expect(clearBtn(mountSidebar()).element.parentElement.style.display).toBe('none')
  })

  it('aparece com filtro aplicado e emite clear', async () => {
    const w = mountSidebar({ hasFilters: true, clearButtonText: 'Limpar tudo' })
    expect(clearBtn(w).element.parentElement.style.display).not.toBe('none')
    expect(clearBtn(w).text()).toContain('Limpar tudo')
    await clearBtn(w).trigger('click')
    expect(w.emitted('clear')).toHaveLength(1)
  })

  it('showClearButton=false esconde o botão mesmo com filtro', () => {
    const w = mountSidebar({ hasFilters: true, showClearButton: false })
    expect(clearBtn(w).element.parentElement.style.display).toBe('none')
  })

  it('mostra o contador de filtros aplicados', () => {
    const w = mountSidebar({ hasFilters: true, activeCount: 3 })
    expect(w.get('[data-testid="filter-sidebar-clear-count"]').text()).toBe('3')
    expect(w.get('[data-testid="filter-sidebar-toggle-badge"]').text()).toBe('3')
  })

  it('sem contador, o botão de filtros mostra só um ponto quando há filtro', () => {
    const w = mountSidebar({ hasFilters: true })
    expect(w.get('[data-testid="filter-sidebar-toggle-badge"]').text()).toBe('•')
    expect(w.find('[data-testid="filter-sidebar-clear-count"]').exists()).toBe(false)
  })

  it('sem filtro aplicado não há selo no botão de filtros', () => {
    expect(mountSidebar().find('[data-testid="filter-sidebar-toggle-badge"]').exists()).toBe(false)
  })
})

describe('FilterSidebar — botão de resultado da gaveta', () => {
  it('sem resultsLabel não há botão', () => {
    expect(mountSidebar().find('[data-testid="filter-sidebar-apply"]').exists()).toBe(false)
  })

  it('com resultsLabel mostra o texto e fecha a gaveta ao clicar', async () => {
    const w = mountSidebar({ resultsLabel: 'Ver 12 cursos' })
    const btn = w.get('[data-testid="filter-sidebar-apply"]')
    expect(btn.text()).toBe('Ver 12 cursos')
    await btn.trigger('click')
    expect(w.find('[data-testid="filter-sidebar-backdrop"]').exists()).toBe(false)
  })
})

describe('FilterSidebar — gaveta nas telas menores', () => {
  it('começa fechada, sem fundo escuro', () => {
    const w = mountSidebar()
    expect(panel(w).classes()).toContain('-translate-x-full')
    expect(w.find('[data-testid="filter-sidebar-backdrop"]').exists()).toBe(false)
    expect(w.get('[data-testid="filter-sidebar-toggle"]').attributes('aria-expanded')).toBe('false')
  })

  it('o botão de filtros abre a gaveta', async () => {
    const w = mountSidebar()
    await w.get('[data-testid="filter-sidebar-toggle"]').trigger('click')
    expect(panel(w).classes()).toContain('translate-x-0')
    expect(panel(w).classes()).not.toContain('-translate-x-full')
    expect(w.find('[data-testid="filter-sidebar-backdrop"]').exists()).toBe(true)
    expect(w.get('[data-testid="filter-sidebar-toggle"]').attributes('aria-expanded')).toBe('true')
  })

  it('o X fecha a gaveta', async () => {
    const w = mountSidebar()
    await w.get('[data-testid="filter-sidebar-toggle"]').trigger('click')
    await w.get('[data-testid="filter-sidebar-close"]').trigger('click')
    expect(panel(w).classes()).toContain('-translate-x-full')
  })

  it('clicar no fundo escuro fecha a gaveta', async () => {
    const w = mountSidebar()
    await w.get('[data-testid="filter-sidebar-toggle"]').trigger('click')
    await w.get('[data-testid="filter-sidebar-backdrop"]').trigger('click')
    expect(panel(w).classes()).toContain('-translate-x-full')
    expect(w.find('[data-testid="filter-sidebar-backdrop"]').exists()).toBe(false)
  })

  it('Esc fecha a gaveta e só escuta enquanto ela está aberta', async () => {
    const w = mountSidebar()
    await w.get('[data-testid="filter-sidebar-toggle"]').trigger('click')
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    await w.vm.$nextTick()
    expect(panel(w).classes()).toContain('-translate-x-full')

    // outra tecla não abre nem fecha nada
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'a' }))
    await w.vm.$nextTick()
    expect(panel(w).classes()).toContain('-translate-x-full')
  })

  it('outra tecla não fecha a gaveta aberta', async () => {
    const w = mountSidebar()
    await w.get('[data-testid="filter-sidebar-toggle"]').trigger('click')
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }))
    await w.vm.$nextTick()
    expect(panel(w).classes()).toContain('translate-x-0')
  })

  it('desmontar com a gaveta aberta remove o ouvinte de teclado', async () => {
    const remove = vi.spyOn(window, 'removeEventListener')
    const w = mountSidebar()
    await w.get('[data-testid="filter-sidebar-toggle"]').trigger('click')
    w.unmount()
    expect(remove).toHaveBeenCalledWith('keydown', expect.any(Function))
    remove.mockRestore()
  })
})

describe('FilterSidebar — período', () => {
  it('não mostra o seletor de período por padrão', () => {
    expect(mountSidebar().find('[data-testid="date-picker"]').exists()).toBe(false)
  })

  it('mostra o seletor com rótulo e placeholder e emite a mudança', async () => {
    const w = mountSidebar({
      showDateRange: true,
      dateRangeLabel: 'Criado em',
      dateRangePlaceholder: 'Escolha',
    })
    expect(w.text()).toContain('Criado em')
    expect(w.get('[data-testid="date-picker"]').attributes('data-placeholder')).toBe('Escolha')
    await w.get('[data-testid="date-picker"]').trigger('click')
    expect(w.emitted('update:dateRange')[0][0]).toEqual([1, 2])
  })
})
