import { describe, it, expect, vi } from 'vitest'
import { ref } from 'vue'
import { mount } from '@vue/test-utils'
import PeriodSelector from '@/components/dashboard/PeriodSelector.vue'

vi.mock('@/composables/useTenantColors', () => ({
  useTenantColors: vi.fn(() => ({ primaryColor: ref('#112233') })),
}))

const options = [
  { value: 'day', label: 'Dia' },
  { value: 'week', label: 'Semana' },
  { value: 'month', label: 'Mês' },
]

const mountSelector = (props = {}) =>
  mount(PeriodSelector, { props: { modelValue: 'month', options, label: 'Período', ...props } })

describe('PeriodSelector', () => {
  it('mostra um botão por período e marca o selecionado', () => {
    const wrapper = mountSelector({ modelValue: 'week' })

    expect(wrapper.findAll('button').map((b) => b.text())).toEqual(['Dia', 'Semana', 'Mês'])
    expect(wrapper.get('[data-testid="period-week"]').attributes('aria-pressed')).toBe('true')
    expect(wrapper.get('[data-testid="period-day"]').attributes('aria-pressed')).toBe('false')
    expect(wrapper.get('[role="group"]').attributes('aria-label')).toBe('Período')
  })

  it('clicar em outro período emite update:modelValue', async () => {
    const wrapper = mountSelector()

    await wrapper.get('[data-testid="period-day"]').trigger('click')

    expect(wrapper.emitted('update:modelValue')).toEqual([['day']])
  })

  it('clicar no período já selecionado não emite nada', async () => {
    const wrapper = mountSelector({ modelValue: 'month' })

    await wrapper.get('[data-testid="period-month"]').trigger('click')

    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
  })

  it('disabled desabilita os botões', () => {
    const wrapper = mountSelector({ disabled: true })

    expect(wrapper.findAll('button').every((b) => b.attributes('disabled') !== undefined)).toBe(true)
  })
})
