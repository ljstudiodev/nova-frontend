import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import FilterRange from '@/components/forms/FilterRange.vue'

const mountRange = (props = {}) => mount(FilterRange, { props: { min: 0, max: 100, ...props } })
const lo = (w) => w.get('[data-testid="filter-range-min"]')
const hi = (w) => w.get('[data-testid="filter-range-max"]')

describe('FilterRange', () => {
  it('sem valor, cobre a faixa toda', () => {
    const w = mountRange()
    expect(lo(w).element.value).toBe('0')
    expect(hi(w).element.value).toBe('100')
    expect(w.get('[data-testid="filter-range-low"]').text()).toBe('0')
    expect(w.get('[data-testid="filter-range-high"]').text()).toBe('100')
  })

  it('mostra o valor escolhido com o formatador', () => {
    const w = mountRange({ modelValue: [20, 60], format: (v) => `R$ ${v}` })
    expect(w.get('[data-testid="filter-range-low"]').text()).toBe('R$ 20')
    expect(w.get('[data-testid="filter-range-high"]').text()).toBe('R$ 60')
    expect(w.get('.filter-range__slider').attributes('style')).toContain('--lo: 20%')
    expect(w.get('.filter-range__slider').attributes('style')).toContain('--hi: 60%')
  })

  it('mover o mínimo emite [min, max]', async () => {
    const w = mountRange({ modelValue: [20, 60] })
    lo(w).element.value = '30'
    await lo(w).trigger('input')
    expect(w.emitted('update:modelValue')[0][0]).toEqual([30, 60])
    expect(w.emitted('change')[0][0]).toEqual([30, 60])
  })

  it('mover o máximo emite [min, max]', async () => {
    const w = mountRange({ modelValue: [20, 60] })
    hi(w).element.value = '80'
    await hi(w).trigger('input')
    expect(w.emitted('update:modelValue')[0][0]).toEqual([20, 80])
  })

  it('as alças não se cruzam', async () => {
    const w = mountRange({ modelValue: [20, 60] })
    lo(w).element.value = '90'
    await lo(w).trigger('input')
    expect(w.emitted('update:modelValue')[0][0]).toEqual([60, 60])
    hi(w).element.value = '5'
    await hi(w).trigger('input')
    expect(w.emitted('update:modelValue')[1][0]).toEqual([20, 20])
  })

  it('desabilitado trava os dois campos', () => {
    const w = mountRange({ disabled: true })
    expect(lo(w).attributes('disabled')).toBeDefined()
    expect(hi(w).attributes('disabled')).toBeDefined()
    expect(w.classes()).toContain('is-disabled')
  })

  it('min igual a max não quebra o cálculo', () => {
    const w = mountRange({ min: 5, max: 5 })
    expect(w.get('.filter-range__slider').attributes('style')).toContain('--lo: 0%')
  })
})
