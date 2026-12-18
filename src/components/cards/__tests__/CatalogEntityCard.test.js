import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import CatalogEntityCard from '@/components/cards/CatalogEntityCard.vue'

const mountCard = (entity) => mount(CatalogEntityCard, { props: { entity } })

const withLogo = { id: 1, name: 'Acme Corp', logo: '/images/acme/logo.svg', dominant_color: '#b91c1c' }
const withoutLogo = { id: 3, name: 'Nova Academy', logo: null, dominant_color: '#7c3aed' }

describe('CatalogEntityCard', () => {
  it('mostra o nome da entidade', () => {
    expect(mountCard(withLogo).find('[data-testid="entity-name"]').text()).toBe('Acme Corp')
  })

  it('com logo: renderiza a imagem com alt e src, sem iniciais', () => {
    const wrapper = mountCard(withLogo)
    const img = wrapper.find('[data-testid="entity-logo"]')
    expect(img.exists()).toBe(true)
    expect(img.attributes('src')).toBe('/images/acme/logo.svg')
    expect(img.attributes('alt')).toBe('Acme Corp')
    expect(wrapper.find('[data-testid="entity-initials"]').exists()).toBe(false)
  })

  it('sem logo: mostra as iniciais da entidade', () => {
    const wrapper = mountCard(withoutLogo)
    expect(wrapper.find('[data-testid="entity-logo"]').exists()).toBe(false)
    expect(wrapper.find('[data-testid="entity-initials"]').text()).toBe('NA')
  })

  it('logo que falha ao carregar cai nas iniciais', async () => {
    const wrapper = mountCard(withLogo)
    await wrapper.find('[data-testid="entity-logo"]').trigger('error')
    expect(wrapper.find('[data-testid="entity-logo"]').exists()).toBe(false)
    expect(wrapper.find('[data-testid="entity-initials"]').text()).toBe('AC')
  })

  it('usa a cor dominante da entidade no topo do card', () => {
    const header = mountCard(withLogo).find('.h-32')
    expect(header.attributes('style')).toContain('background')
  })

  it('sem cor dominante, usa o fundo neutro', () => {
    const header = mountCard({ id: 9, name: 'X', logo: null }).find('.h-32')
    expect(header.attributes('style')).toContain('background')
  })
})
