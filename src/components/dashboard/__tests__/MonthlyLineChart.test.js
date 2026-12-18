import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import MonthlyLineChart from '@/components/dashboard/MonthlyLineChart.vue'

function mountChart(props = {}) {
  return mount(MonthlyLineChart, {
    props: { title: 'Cursos Adquiridos por Mês', data: [], ...props },
  })
}

describe('MonthlyLineChart — estado vazio', () => {
  it('mostra o emptyLabel quando data está vazio, sem renderizar svg', () => {
    const wrapper = mountChart({ emptyLabel: 'Sem dados' })
    expect(wrapper.text()).toContain('Sem dados')
    expect(wrapper.find('svg').exists()).toBe(false)
  })
})

describe('MonthlyLineChart — com dados', () => {
  const data = [
    { label: 'jan.', value: 10 },
    { label: 'fev.', value: 40 },
    { label: 'mar.', value: 25 },
  ]

  it('renderiza um único traço de linha (não uma barra por ponto) e os labels do eixo', () => {
    const wrapper = mountChart({ data })
    // Uma linha só (agregado total), não diferenciada por categoria — daí
    // ter só 1 <path> de linha, mesmo com 3 pontos no eixo X.
    expect(wrapper.findAll('path')).toHaveLength(2) // linha + área preenchida
    expect(wrapper.findAll('circle')).toHaveLength(3) // 1 ponto por mês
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

  it('o ponto de maior valor fica com raio maior (destaque)', () => {
    const wrapper = mountChart({ data })
    const circles = wrapper.findAll('circle')
    // fev. (index 1, valor 40) é o maior — deve ter o maior raio
    const radii = circles.map((c) => Number(c.attributes('r')))
    expect(radii[1]).toBeGreaterThan(radii[0])
    expect(radii[1]).toBeGreaterThan(radii[2])
  })

  it('a linha conecta todos os pontos na ordem recebida (path com N comandos)', () => {
    const wrapper = mountChart({ data })
    const linePath = wrapper.findAll('path')[1].attributes('d')
    // 1 "M" (move-to inicial) + (N-1) "L" (line-to) = N comandos de desenho
    const commandCount = (linePath.match(/[ML]/g) || []).length
    expect(commandCount).toBe(data.length)
  })

  it('um valor zero real ainda aparece como ponto na base do gráfico, sem quebrar', () => {
    const wrapper = mountChart({ data: [{ label: 'jan.', value: 100 }, { label: 'fev.', value: 0 }] })
    expect(wrapper.findAll('circle')).toHaveLength(2)
    expect(wrapper.text()).toContain('0')
  })
})

describe('MonthlyLineChart — slot de ações e muitos pontos', () => {
  const manyPoints = Array.from({ length: 30 }, (_, i) => ({
    label: `d${i}`,
    title: `dia ${i}`,
    value: i === 10 ? 100 : i,
  }))

  it('renderiza o slot "actions" ao lado do título', () => {
    const wrapper = mount(MonthlyLineChart, {
      props: { title: 'T', data: [] },
      slots: { actions: '<button data-testid="slot-action">x</button>' },
    })

    expect(wrapper.find('[data-testid="slot-action"]').exists()).toBe(true)
  })

  it('com poucos pontos mostra todos os rótulos e valores, sem tooltip quando não há title', () => {
    const wrapper = mountChart({ data: [{ label: 'jan.', value: 1 }, { label: 'fev.', value: 2 }] })

    expect(wrapper.findAll('title')).toHaveLength(0)
    expect(wrapper.text()).toContain('jan.')
    expect(wrapper.text()).toContain('fev.')
  })

  it('com 30 pontos mostra só alguns rótulos do eixo, o valor do pico e do último, e um tooltip por ponto', () => {
    const wrapper = mountChart({ data: manyPoints })
    const text = wrapper.text()

    expect(wrapper.findAll('circle')).toHaveLength(30)
    expect(wrapper.findAll('title')).toHaveLength(30)
    expect(wrapper.findAll('title')[10].text()).toBe('dia 10: 100')
    // passo = ceil(30 / 8) = 4 → d0, d4, d8...; d1 fica sem rótulo
    expect(text).toContain('d0')
    expect(text).toContain('d4')
    expect(text).not.toContain('d1d2')
    expect(wrapper.findAll('text').some((t) => t.text() === 'd1')).toBe(false)
    // valores: só o pico (100) e o último ponto (29)
    const valueTexts = wrapper.findAll('text').map((t) => t.text())
    expect(valueTexts).toContain('100')
    expect(valueTexts).toContain('29')
    expect(valueTexts).not.toContain('5')
  })
})
