import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import RankingList from '@/components/dashboard/RankingList.vue'

function mountList(props = {}) {
  return mount(RankingList, {
    props: { title: 'Cursos Mais Concluídos', items: [], ...props },
  })
}

describe('RankingList — estado vazio', () => {
  it('mostra o emptyLabel quando items está vazio', () => {
    const wrapper = mountList({ emptyLabel: 'Sem dados' })
    expect(wrapper.text()).toContain('Sem dados')
    expect(wrapper.find('ol').exists()).toBe(false)
  })
})

describe('RankingList — com itens', () => {
  const items = [
    { label: 'Curso A', value: 50, suffix: ' conclusões' },
    { label: 'Curso B', value: 30 },
  ]

  it('renderiza um item por entrada, na ordem recebida, numerados a partir de 1', () => {
    const wrapper = mountList({ items })
    const rows = wrapper.findAll('li')
    expect(rows).toHaveLength(2)
    expect(rows[0].text()).toContain('1')
    expect(rows[0].text()).toContain('Curso A')
    expect(rows[1].text()).toContain('2')
    expect(rows[1].text()).toContain('Curso B')
  })

  it('formata o valor e anexa o suffix quando informado', () => {
    const wrapper = mountList({ items })
    expect(wrapper.text()).toContain('50 conclusões')
    expect(wrapper.text()).toContain('30')
  })

  it('só o primeiro colocado recebe o destaque de cor', () => {
    const wrapper = mountList({ items, colorName: 'emerald' })
    const badges = wrapper.findAll('li span').filter((s) => /^\d+$/.test(s.text()))
    expect(badges[0].classes()).toContain('bg-emerald-100')
    expect(badges[1].classes()).not.toContain('bg-emerald-100')
  })
})

describe('RankingList — miniatura', () => {
  it('mostra a miniatura só dos itens que têm thumbnail', () => {
    const wrapper = mountList({
      items: [
        { label: 'Opção A', value: 3, thumbnail: 'https://pub/c.png' },
        { label: 'Opção B', value: 2 },
      ],
    })
    const thumbs = wrapper.findAll('[data-testid="ranking-thumb"]')
    expect(thumbs).toHaveLength(1)
    expect(thumbs[0].find('img').attributes('src')).toBe('https://pub/c.png')
  })
})

describe('RankingList — miniatura 16:9', () => {
  it('a miniatura do curso usa a moldura 16:9', () => {
    const wrapper = mountList({ items: [{ label: 'Opção A', value: 3, thumbnail: 'https://pub/c.png' }] })
    expect(wrapper.get('[data-testid="ranking-thumb"]').classes()).toContain('aspect-video')
  })
})
