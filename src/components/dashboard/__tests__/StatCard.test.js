import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import StatCard from '@/components/dashboard/StatCard.vue'

function mountCard(props = {}) {
  return mount(StatCard, {
    props: { label: 'Total de Usuários', value: 12, icon: 'users', ...props },
  })
}

describe('StatCard — renderização', () => {
  it('exibe o label e o valor', () => {
    const wrapper = mountCard()
    expect(wrapper.text()).toContain('Total de Usuários')
    expect(wrapper.text()).toContain('12')
  })

  it('formata número grande com separador de milhar (pt-BR)', () => {
    const wrapper = mountCard({ value: 12345 })
    expect(wrapper.text()).toContain('12.345')
  })

  it('exibe string como veio, sem tentar formatar', () => {
    const wrapper = mountCard({ value: '—' })
    expect(wrapper.text()).toContain('—')
  })

  it('anexa o suffix logo após o valor', () => {
    const wrapper = mountCard({ value: 44.44, suffix: '%' })
    expect(wrapper.text()).toContain('44,44%')
  })

  it('não renderiza suffix quando não informado', () => {
    const wrapper = mountCard()
    expect(wrapper.find('span.text-lg').exists()).toBe(false)
  })
})

describe('StatCard — cor', () => {
  it('usa a cor pedida', () => {
    const wrapper = mountCard({ colorName: 'emerald' })
    expect(wrapper.find('.bg-emerald-100').exists()).toBe(true)
  })

  it('cai para blue quando colorName é inválido', () => {
    const wrapper = mountCard({ colorName: 'inexistente' })
    expect(wrapper.find('.bg-blue-100').exists()).toBe(true)
  })
})
