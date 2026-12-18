import { describe, it, expect, vi } from 'vitest'
import { ref } from 'vue'
import { mount } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import NewsletterCard from '@/components/cards/NewsletterCard.vue'

vi.mock('@/composables/useTenantColors', () => ({
  useTenantColors: vi.fn(() => ({ primaryColor: ref('#000000') })),
}))

const i18n = createI18n({
  legacy: false,
  locale: 'pt',
  missingWarn: false,
  messages: { pt: { newsletters_manage: { active: 'Ativa', inactive: 'Inativa', edit: 'Editar', delete: 'Excluir' } } },
})

const newsletter = { id: 1, title: 'Novidades', content: 'Texto', created_at: '2026-10-01T10:00:00Z', user: { name: 'Ana Souza' } }

const mountCard = (props = {}) =>
  mount(NewsletterCard, {
    props: { newsletter, ...props },
    global: { plugins: [i18n], stubs: { BlobImg: true } },
  })

describe('NewsletterCard — badge de status', () => {
  it('sem show-status não mostra badge (leitor)', () => {
    const wrapper = mountCard({ showStatus: false })

    expect(wrapper.text()).not.toContain('Ativa')
    expect(wrapper.text()).not.toContain('Inativa')
  })

  it('show-status mostra Ativa quando is_active é true', () => {
    expect(mountCard({ showStatus: true, newsletter: { ...newsletter, is_active: true } }).text()).toContain('Ativa')
  })

  it('show-status sem o campo conta como ativa', () => {
    expect(mountCard({ showStatus: true }).text()).toContain('Ativa')
  })

  it('show-status mostra Inativa quando is_active é false ou 0', () => {
    expect(mountCard({ showStatus: true, newsletter: { ...newsletter, is_active: false } }).text()).toContain('Inativa')
    expect(mountCard({ showStatus: true, newsletter: { ...newsletter, is_active: 0 } }).text()).toContain('Inativa')
  })
})

describe('NewsletterCard — somente leitura', () => {
  it('readonly esconde editar/excluir e não emite edit ao clicar', async () => {
    const wrapper = mountCard({ readonly: true })

    expect(wrapper.find('.edit-btn').exists()).toBe(false)
    expect(wrapper.find('.delete-btn').exists()).toBe(false)
    await wrapper.find('article').trigger('click')
    expect(wrapper.emitted('edit')).toBeUndefined()
  })

  it('sem readonly mantém as ações e o clique emite edit', async () => {
    const wrapper = mountCard()

    expect(wrapper.find('.edit-btn').exists()).toBe(true)
    expect(wrapper.find('.delete-btn').exists()).toBe(true)
    await wrapper.find('article').trigger('click')
    expect(wrapper.emitted('edit')).toHaveLength(1)
  })
})
