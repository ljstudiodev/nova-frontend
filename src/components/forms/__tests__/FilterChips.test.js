import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import FilterChips from '@/components/forms/FilterChips.vue'

const chips = [
  { key: 'a', label: 'Gratuitos' },
  { key: 'b', label: 'Acme' },
]

const mountChips = (props = {}) => mount(FilterChips, { props: { chips, ...props } })

describe('FilterChips', () => {
  it('sem filtros, não desenha nada', () => {
    expect(mountChips({ chips: [] }).find('[data-testid="filter-chips"]').exists()).toBe(false)
  })

  it('mostra uma etiqueta por filtro', () => {
    const w = mountChips()
    expect(w.findAll('[data-testid="filter-chip"]').map((c) => c.text())).toEqual(['Gratuitos', 'Acme'])
  })

  it('o X de cada etiqueta tem nome acessível e emite remove com a etiqueta', async () => {
    const w = mountChips({ removeLabel: 'Tirar' })
    const buttons = w.findAll('[data-testid="filter-chip-remove"]')
    expect(buttons[1].attributes('aria-label')).toBe('Tirar: Acme')
    await buttons[1].trigger('click')
    expect(w.emitted('remove')[0][0]).toEqual(chips[1])
  })

  it('"Limpar tudo" emite clear e o texto pode ser trocado', async () => {
    const w = mountChips({ clearLabel: 'Limpar' })
    expect(w.get('[data-testid="filter-chips-clear"]').text()).toBe('Limpar')
    await w.get('[data-testid="filter-chips-clear"]').trigger('click')
    expect(w.emitted('clear')).toHaveLength(1)
  })
})
