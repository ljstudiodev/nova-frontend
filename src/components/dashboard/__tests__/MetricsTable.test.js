import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import MetricsTable from '@/components/dashboard/MetricsTable.vue'

const groups = [
  {
    title: 'Pessoas',
    rows: [
      { label: 'Total de Usuários', value: '12' },
      { label: 'Total de Estudantes', value: '6' },
    ],
  },
  {
    title: 'Conteúdo',
    rows: [{ label: 'Total de Cursos', value: '18' }],
  },
]

function mountTable(props = {}) {
  return mount(MetricsTable, { props: { groups, ...props } })
}

describe('MetricsTable', () => {
  it('não renderiza thead / cabeçalho de coluna nenhum', () => {
    const wrapper = mountTable()
    expect(wrapper.find('thead').exists()).toBe(false)
    expect(wrapper.find('th').exists()).toBe(false)
  })

  it('renderiza uma linha divisória por categoria, span nas 2 colunas', () => {
    const wrapper = mountTable()
    const dividers = wrapper.findAll('td[colspan="2"]')
    expect(dividers).toHaveLength(2)
    expect(dividers[0].text()).toBe('Pessoas')
    expect(dividers[1].text()).toBe('Conteúdo')
  })

  it('renderiza uma linha por métrica, na ordem do grupo', () => {
    const wrapper = mountTable()
    const rows = wrapper.findAll('tr')
    // 2 divisórias + 2 métricas de Pessoas + 1 divisória + 1 métrica de Conteúdo = 6
    expect(rows).toHaveLength(5)
    expect(wrapper.text()).toContain('Total de Usuários')
    expect(wrapper.text()).toContain('12')
    expect(wrapper.text()).toContain('Total de Cursos')
    expect(wrapper.text()).toContain('18')
  })

  it('grupo sem linhas mostra só a divisória, sem quebrar', () => {
    const wrapper = mountTable({ groups: [{ title: 'Vazio', rows: [] }] })
    expect(wrapper.text()).toContain('Vazio')
    expect(wrapper.findAll('tr')).toHaveLength(1)
  })

  it('renderiza o ícone na divisória quando group.icon é definido', () => {
    const wrapper = mountTable({
      groups: [{ title: 'Pessoas', icon: 'users', rows: [{ label: 'Total', value: '1' }] }],
    })
    expect(wrapper.find('td[colspan="2"] font-awesome-icon').exists()).toBe(true)
  })

  it('não renderiza ícone na divisória quando group.icon está ausente', () => {
    const wrapper = mountTable({
      groups: [{ title: 'Pessoas', rows: [{ label: 'Total', value: '1' }] }],
    })
    expect(wrapper.find('td[colspan="2"] font-awesome-icon').exists()).toBe(false)
  })
})
