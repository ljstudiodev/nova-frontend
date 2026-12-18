import { mount } from '@vue/test-utils'
import { ref } from 'vue'
import FilterBar from '@/components/forms/FilterBar.vue'

vi.mock('@/composables/useDarkMode', () => ({
  useDarkMode: vi.fn(() => ({ isDark: ref(false) })),
}))

vi.mock('@vuepic/vue-datepicker', () => ({
  default: {
    name: 'VueDatePicker',
    props: ['modelValue', 'placeholder'],
    emits: ['update:modelValue'],
    template: '<div data-testid="date-picker" :data-placeholder="placeholder"></div>',
  },
}))
vi.mock('@vuepic/vue-datepicker/dist/main.css', () => ({}))

const mountBar = (props = {}, slots = {}) =>
  mount(FilterBar, {
    props,
    slots: { default: '<input data-testid="field" />', ...slots },
  })

describe('FilterBar — conteúdo e grid', () => {
  it('renderiza os campos do slot padrão e o slot actions', () => {
    const w = mountBar({}, { actions: '<button data-testid="extra">+</button>' })
    expect(w.find('[data-testid="field"]').exists()).toBe(true)
    expect(w.find('[data-testid="extra"]').exists()).toBe(true)
  })

  it('usa o grid custom quando layout="custom"', () => {
    const w = mountBar({ layout: 'custom', customGrid: 'md:grid-cols-[2fr_1fr]' })
    expect(w.find('.grid').classes()).toContain('md:grid-cols-[2fr_1fr]')
  })

  it('layout search-heavy reserva coluna para o botão de limpar', () => {
    expect(mountBar({ layout: 'search-heavy' }).find('.grid').classes()).toContain('md:grid-cols-[2fr_1fr_auto]')
    expect(mountBar({ layout: 'search-heavy', showClearButton: false }).find('.grid').classes()).toContain('md:grid-cols-[2fr_1fr]')
  })

  it('layout filter-heavy reserva coluna para o botão de limpar', () => {
    expect(mountBar({ layout: 'filter-heavy' }).find('.grid').classes()).toContain('md:grid-cols-[1fr_2fr_auto]')
    expect(mountBar({ layout: 'filter-heavy', showClearButton: false }).find('.grid').classes()).toContain('md:grid-cols-[1fr_2fr]')
  })

  it('layout equal acompanha o número de colunas', () => {
    expect(mountBar({ columns: 3 }).find('.grid').classes()).toContain('md:grid-cols-[1fr_1fr_1fr_auto]')
    expect(mountBar({ columns: 3, showClearButton: false }).find('.grid').classes()).toContain('md:grid-cols-3')
  })
})

describe('FilterBar — seletor de período', () => {
  it('não mostra o período por padrão', () => {
    expect(mountBar().find('[data-testid="date-picker"]').exists()).toBe(false)
  })

  it('mostra rótulo e campo quando showDateRange', () => {
    const w = mountBar({ showDateRange: true, dateRangeLabel: 'Datas', dateRangePlaceholder: 'Escolha' })
    expect(w.text()).toContain('Datas')
    expect(w.find('[data-testid="date-picker"]').attributes('data-placeholder')).toBe('Escolha')
  })

  it('repassa a alteração do período como update:dateRange', async () => {
    const w = mountBar({ showDateRange: true })
    await w.findComponent({ name: 'VueDatePicker' }).vm.$emit('update:modelValue', ['a', 'b'])
    expect(w.emitted('update:dateRange')[0]).toEqual([['a', 'b']])
  })
})

describe('FilterBar — botão de limpar', () => {
  const clearBtn = (w) => w.find('[data-testid="filter-clear"]')

  it('fica escondido sem filtros aplicados', () => {
    expect(clearBtn(mountBar()).attributes('style')).toContain('display: none')
  })

  it('aparece com filtros e emite clear ao clicar', async () => {
    const w = mountBar({ hasFilters: true })
    expect(clearBtn(w).attributes('style') ?? '').not.toContain('display: none')
    await clearBtn(w).trigger('click')
    expect(w.emitted('clear')).toHaveLength(1)
  })

  it('usa o texto informado', () => {
    expect(clearBtn(mountBar({ hasFilters: true, clearButtonText: 'Limpar tudo' })).text()).toContain('Limpar tudo')
  })

  it('mostra o contador de filtros ativos', () => {
    const w = mountBar({ hasFilters: true, activeCount: 3 })
    expect(w.find('[data-testid="filter-clear-count"]').text()).toBe('3')
  })

  it('sem activeCount não mostra contador', () => {
    expect(mountBar({ hasFilters: true }).find('[data-testid="filter-clear-count"]').exists()).toBe(false)
  })

  it('showClearButton=false esconde o botão', () => {
    expect(clearBtn(mountBar({ hasFilters: true, showClearButton: false })).attributes('style')).toContain('display: none')
  })
})

describe('FilterBar — recolhimento em telas pequenas', () => {
  const fields = (w) => w.find('[data-testid="filter-fields"]')
  const toggle = (w) => w.find('[data-testid="filter-toggle"]')

  it('começa recolhida sem filtros aplicados', () => {
    const w = mountBar()
    expect(fields(w).classes()).toContain('hidden')
    expect(fields(w).classes()).toContain('md:block')
    expect(toggle(w).attributes('aria-expanded')).toBe('false')
  })

  it('começa aberta quando já há filtros aplicados', () => {
    const w = mountBar({ hasFilters: true })
    expect(fields(w).classes()).not.toContain('hidden')
    expect(toggle(w).attributes('aria-expanded')).toBe('true')
  })

  it('o botão Filtros abre e fecha os campos', async () => {
    const w = mountBar()
    await toggle(w).trigger('click')
    expect(fields(w).classes()).not.toContain('hidden')
    await toggle(w).trigger('click')
    expect(fields(w).classes()).toContain('hidden')
  })

  it('mostra o rótulo do botão e a bolinha de filtros ativos', () => {
    const w = mountBar({ hasFilters: true, toggleLabel: 'Filtrar' })
    expect(toggle(w).text()).toContain('Filtrar')
    expect(w.find('[data-testid="filter-toggle-badge"]').text()).toBe('•')
  })

  it('o selo do botão mostra o número de filtros quando informado', () => {
    const w = mountBar({ hasFilters: true, activeCount: 2 })
    expect(w.find('[data-testid="filter-toggle-badge"]').text()).toBe('2')
  })

  it('sem filtros não mostra o selo', () => {
    expect(mountBar().find('[data-testid="filter-toggle-badge"]').exists()).toBe(false)
  })

  it('collapsible=false remove o botão e mantém os campos sempre visíveis', () => {
    const w = mountBar({ collapsible: false })
    expect(toggle(w).exists()).toBe(false)
    expect(fields(w).classes()).not.toContain('hidden')
  })
})

describe('FilterBar — altura uniforme', () => {
  it('por padrão marca a barra e alinha os controles pela base', () => {
    const w = mountBar()
    expect(w.classes()).toContain('filter-bar--uniform')
    expect(w.find('.grid').classes()).toContain('items-end')
  })

  it('uniformHeight=false volta ao comportamento antigo', () => {
    const w = mountBar({ uniformHeight: false })
    expect(w.classes()).not.toContain('filter-bar--uniform')
    expect(w.find('.grid').classes()).not.toContain('items-end')
  })

  it('o rótulo do período usa o mesmo espaçamento dos outros rótulos (8px) no modo uniforme', () => {
    expect(mountBar({ showDateRange: true }).find('.grid > .flex-col').classes()).toContain('gap-2')
    expect(mountBar({ uniformHeight: false, showDateRange: true }).find('.grid > .flex-col').classes()).toContain('gap-1.5')
  })
})

describe('FilterBar — visual flat', () => {
  it('por padrão aplica a classe flat', () => {
    expect(mountBar().classes()).toContain('filter-bar--flat')
  })

  it('flat=false volta ao visual com borda nos campos', () => {
    expect(mountBar({ flat: false }).classes()).not.toContain('filter-bar--flat')
  })

  it('flat e uniformHeight vêm ligados juntos por padrão', () => {
    expect(mountBar().classes()).toEqual(expect.arrayContaining(['filter-bar--flat', 'filter-bar--uniform']))
  })
})

// — o cartão tem o mesmo fundo da tela de administração; os campos ficam mais claros.
// jsdom não aplica o <style> do componente, então confere as regras no próprio arquivo.
describe('FilterBar — cores', async () => {
  const { readFileSync } = await import('node:fs')
  const { resolve } = await import('node:path')
  const css = readFileSync(resolve(__dirname, '../FilterBar.vue'), 'utf8')
  const rule = (selector) => {
    const start = css.indexOf(selector + ' {')
    return start < 0 ? '' : css.slice(start, css.indexOf('}', start))
  }

  it('claro: o cartão usa o fundo da tela de admin (zinc-50)', () => {
    expect(rule('.filter-bar.filter-bar--flat')).toContain('background-color: #fafafa')
  })

  it('escuro: o cartão usa zinc-750', () => {
    const r = rule('.dark .filter-bar.filter-bar--flat')
    expect(r).toContain('background-color: #2f2f34')
    expect(r).not.toContain('#18181b')
  })

  it('escuro: os campos ficam em zinc-700, um degrau acima do cartão', () => {
    const r = rule(
      '.dark .filter-bar.filter-bar--flat .input-field,\n.dark .filter-bar.filter-bar--flat .dropdown-button:not(.dropdown-open),\n.dark .filter-bar.filter-bar--flat .dp__input:not(:focus)',
    )
    expect(r).toContain('background-color: #3f3f46')
  })

  it('escuro: select aberto e alternador de visão acompanham os campos', () => {
    expect(rule('.dark .filter-bar.filter-bar--flat .dropdown-button.dropdown-open')).toContain('#3f3f46')
    expect(rule('.dark .filter-bar.filter-bar--flat .view-toggle')).toContain('#3f3f46')
  })
})

// — sombra mais sutil, difusa e com a cor próxima do fundo (zinc-900, não preto puro)
describe('FilterBar — sombra', () => {
  it('usa uma sombra suave e difusa, tingida de zinc-900', () => {
    const classes = mountBar().classes().join(' ')
    expect(classes).toContain('shadow-[0_0_16px_rgba(24,24,27,0.07)]')
    expect(classes).toContain('dark:shadow-[0_0_18px_rgba(24,24,27,0.4)]')
  })

  it('não usa mais a sombra antiga, mais curta e em preto puro', () => {
    const classes = mountBar().classes().join(' ')
    expect(classes).not.toContain('rgba(0,0,0,0.115)')
    expect(classes).not.toContain('rgba(0,0,0,0.45)')
  })
})

// — a lupa da busca tem o mesmo tamanho do ícone de calendário do período
describe('FilterBar — tamanho dos ícones de campo', async () => {
  const { readFileSync } = await import('node:fs')
  const { resolve } = await import('node:path')
  const css = readFileSync(resolve(__dirname, '../FilterBar.vue'), 'utf8')
  const rule = (selector) => {
    const start = css.indexOf(selector + ' {')
    return start < 0 ? '' : css.slice(start, css.indexOf('}', start))
  }

  it('a lupa dentro da barra e o ícone de calendário do período têm o mesmo tamanho (1.125rem)', () => {
    const lupa = rule('.filter-bar .field-icon')
    const calendario = rule('.filter-bar .dp__input_icons')
    for (const r of [lupa, calendario]) {
      expect(r).toContain('width: 1.125rem')
      expect(r).toContain('height: 1.125rem')
    }
    expect(lupa).toContain('left: 0.75rem')
  })

  it('o texto do campo com ícone começa em 2.625rem, na busca e no seletor de período', () => {
    expect(rule('.filter-bar .input-field.pl-11')).toContain('padding-left: 2.625rem')
    expect(css).toContain('padding: 0.625rem 1rem 0.625rem 2.625rem')
  })
})
