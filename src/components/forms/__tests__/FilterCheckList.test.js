import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import FilterCheckList from '@/components/forms/FilterCheckList.vue'

const opts = (n) => Array.from({ length: n }, (_, i) => ({ value: i + 1, label: `Op ${i + 1}`, count: i + 1 }))
const mountList = (props = {}) => mount(FilterCheckList, { props: { label: 'Categoria', options: opts(3), ...props } })
const rows = (w) => w.findAll('[data-testid="filter-check"]')

describe('FilterCheckList', () => {
  it('não desenha nada sem opções', () => {
    expect(mountList({ options: [] }).find('[data-testid="filter-checklist"]').exists()).toBe(false)
  })

  it('mostra nome e contagem de cada opção', () => {
    const w = mountList()
    expect(rows(w)).toHaveLength(3)
    expect(rows(w)[1].text()).toContain('Op 2')
    expect(w.findAll('[data-testid="filter-check-count"]')[1].text()).toBe('2')
  })

  it('sem contagem, não desenha o número', () => {
    expect(mountList({ options: [{ value: 1, label: 'A' }] }).find('[data-testid="filter-check-count"]').exists()).toBe(false)
  })

  it('escolher e desescolher emite os valores', async () => {
    const w = mountList()
    await rows(w)[0].find('input').setValue(true)
    expect(w.emitted('update:modelValue')[0][0]).toEqual([1])
    expect(w.emitted('change')[0][0]).toEqual([1])
    await w.setProps({ modelValue: [1] })
    await rows(w)[0].find('input').setValue(false)
    expect(w.emitted('update:modelValue')[1][0]).toEqual([])
  })

  it('opção escolhida fica marcada', () => {
    expect(rows(mountList({ modelValue: [2] }))[1].classes()).toContain('is-on')
  })

  it('opção sem itens fica apagada e desabilitada, a não ser que esteja escolhida', () => {
    const options = [{ value: 1, label: 'A', count: 0 }]
    const off = mountList({ options })
    expect(rows(off)[0].classes()).toContain('is-off')
    expect(rows(off)[0].find('input').attributes('disabled')).toBeDefined()
    expect(rows(mountList({ options, modelValue: [1] }))[0].classes()).not.toContain('is-off')
  })

  it('o excedente do limite fica atrás de "Mostrar mais" e expande/recolhe', async () => {
    const w = mountList({ options: opts(10), limit: 4 })
    expect(rows(w)).toHaveLength(4)
    expect(w.get('[data-testid="filter-more"]').text()).toBe('Mostrar mais (6)')
    await w.get('[data-testid="filter-more"]').trigger('click')
    expect(rows(w)).toHaveLength(10)
    expect(w.get('[data-testid="filter-more"]').text()).toBe('Mostrar menos')
    await w.get('[data-testid="filter-more"]').trigger('click')
    expect(rows(w)).toHaveLength(4)
  })

  it('opção escolhida além do limite continua visível', () => {
    const w = mountList({ options: opts(10), limit: 4, modelValue: [9] })
    expect(rows(w)).toHaveLength(5)
    expect(w.get('[data-testid="filter-more"]').text()).toContain('(5)')
  })

  it('o "Limpar" do grupo zera a seleção', async () => {
    const w = mountList({ modelValue: [1, 2] })
    await w.get('[data-testid="filter-section-clear"]').trigger('click')
    expect(w.emitted('update:modelValue')[0][0]).toEqual([])
  })
})
