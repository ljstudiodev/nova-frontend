import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import FilterSection from '@/components/forms/FilterSection.vue'

const mountSection = (props = {}) =>
  mount(FilterSection, { props: { title: 'Categoria', ...props }, slots: { default: '<p data-testid="inside">opções</p>' } })

const toggle = (w) => w.get('[data-testid="filter-section-toggle"]')
const body = (w) => w.get('[data-testid="filter-section-body"]')

describe('FilterSection', () => {
  it('mostra o título e o conteúdo do slot', () => {
    const w = mountSection()
    expect(w.get('h3').text()).toBe('Categoria')
    expect(w.find('[data-testid="inside"]').exists()).toBe(true)
  })

  it('começa aberta e liga o botão ao conteúdo', () => {
    const w = mountSection()
    expect(toggle(w).attributes('aria-expanded')).toBe('true')
    expect(body(w).classes()).toContain('is-open')
    expect(toggle(w).attributes('aria-controls')).toBe(body(w).attributes('id'))
  })

  it('defaultOpen=false começa recolhida', () => {
    const w = mountSection({ defaultOpen: false })
    expect(toggle(w).attributes('aria-expanded')).toBe('false')
    expect(body(w).classes()).not.toContain('is-open')
  })

  it('clicar no título recolhe e abre', async () => {
    const w = mountSection()
    await toggle(w).trigger('click')
    expect(toggle(w).attributes('aria-expanded')).toBe('false')
    expect(body(w).classes()).not.toContain('is-open')
    await toggle(w).trigger('click')
    expect(body(w).classes()).toContain('is-open')
  })

  it('a seta gira conforme abre e fecha', async () => {
    const w = mountSection()
    expect(w.get('.filter-section__chevron').classes()).toContain('is-open')
    await toggle(w).trigger('click')
    expect(w.get('.filter-section__chevron').classes()).not.toContain('is-open')
  })

  it('o "Limpar" do grupo só aparece com filtro ativo e emite clear', async () => {
    expect(mountSection().find('[data-testid="filter-section-clear"]').exists()).toBe(false)
    const w = mountSection({ activeCount: 2, clearLabel: 'Limpar' })
    const clear = w.get('[data-testid="filter-section-clear"]')
    expect(clear.text()).toBe('Limpar')
    await clear.trigger('click')
    expect(w.emitted('clear')).toHaveLength(1)
  })

  it('cada seção tem um id próprio', () => {
    expect(body(mountSection()).attributes('id')).not.toBe(body(mountSection()).attributes('id'))
  })
})
