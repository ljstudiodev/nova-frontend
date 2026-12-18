import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import MonthlyBarChart from '@/components/dashboard/MonthlyBarChart.vue'

function mountChart(props = {}) {
  return mount(MonthlyBarChart, {
    props: { title: 'Matrículas por Mês', data: [], ...props },
  })
}

describe('MonthlyBarChart — estado vazio', () => {
  it('mostra o emptyLabel quando data está vazio, sem renderizar svg', () => {
    const wrapper = mountChart({ emptyLabel: 'Sem dados' })
    expect(wrapper.text()).toContain('Sem dados')
    expect(wrapper.find('svg').exists()).toBe(false)
  })
})

describe('MonthlyBarChart — com dados', () => {
  const data = [
    { label: 'jan.', value: 10 },
    { label: 'fev.', value: 40 },
    { label: 'mar.', value: 25 },
  ]

  it('renderiza uma barra por ponto e os labels do eixo', () => {
    const wrapper = mountChart({ data })
    expect(wrapper.findAll('rect')).toHaveLength(3)
    expect(wrapper.text()).toContain('jan.')
    expect(wrapper.text()).toContain('fev.')
    expect(wrapper.text()).toContain('mar.')
  })

  it('exibe o valor de cada ponto', () => {
    const wrapper = mountChart({ data })
    expect(wrapper.text()).toContain('10')
    expect(wrapper.text()).toContain('40')
    expect(wrapper.text()).toContain('25')
  })

  it('a barra do maior valor fica com altura máxima e opacidade total', () => {
    const wrapper = mountChart({ data })
    const rects = wrapper.findAll('rect')
    // fev. (index 1, valor 40) é o maior — deve ser a única com opacity 1
    expect(rects[1].attributes('opacity')).toBe('1')
    expect(rects[0].attributes('opacity')).not.toBe('1')
    expect(rects[2].attributes('opacity')).not.toBe('1')
  })

  it('um valor real mas pequeno ainda gera uma barra visível (altura mínima)', () => {
    const wrapper = mountChart({ data: [{ label: 'jan.', value: 100 }, { label: 'fev.', value: 0 }] })
    const rects = wrapper.findAll('rect')
    expect(Number(rects[1].attributes('height'))).toBeGreaterThan(0)
  })
})
