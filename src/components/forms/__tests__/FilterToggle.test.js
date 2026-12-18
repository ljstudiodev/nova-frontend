import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import FilterToggle from '@/components/forms/FilterToggle.vue'

describe('FilterToggle', () => {
  it('é um switch com rótulo e estado', () => {
    const w = mount(FilterToggle, { props: { label: 'Somente gratuitos', modelValue: true } })
    const el = w.get('[data-testid="filter-toggle"]')
    expect(el.attributes('role')).toBe('switch')
    expect(el.attributes('aria-checked')).toBe('true')
    expect(el.text()).toContain('Somente gratuitos')
  })

  it('mostra a contagem só quando informada', () => {
    expect(mount(FilterToggle, { props: { label: 'x', count: 3 } }).get('[data-testid="filter-toggle-count"]').text()).toBe('3')
    expect(mount(FilterToggle, { props: { label: 'x' } }).find('[data-testid="filter-toggle-count"]').exists()).toBe(false)
  })

  it('clicar inverte o valor e emite', async () => {
    const w = mount(FilterToggle, { props: { label: 'x', modelValue: false } })
    await w.trigger('click')
    expect(w.emitted('update:modelValue')[0][0]).toBe(true)
    expect(w.emitted('change')[0][0]).toBe(true)
    await w.setProps({ modelValue: true })
    await w.trigger('click')
    expect(w.emitted('update:modelValue')[1][0]).toBe(false)
  })
})
