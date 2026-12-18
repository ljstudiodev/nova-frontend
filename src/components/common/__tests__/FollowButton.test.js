import { describe, it, expect, vi } from 'vitest'
import { ref } from 'vue'
import { mount } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import FollowButton from '@/components/common/FollowButton.vue'

vi.mock('@/composables/useTenantColors', () => ({
  useTenantColors: vi.fn(() => ({ primaryColor: ref('#ff0000') })),
}))

const i18n = createI18n({
  legacy: false,
  locale: 'pt',
  messages: {
    pt: {
      follow: {
        follow: 'Seguir',
        following: 'Seguindo',
        loading: '...',
        mandatory: 'Obrigatório',
        mandatory_hint: 'dica',
        unfollow: 'Deixar de seguir',
      },
    },
  },
})

const mountBtn = (props = {}) => mount(FollowButton, { props, global: { plugins: [i18n] } })

describe('FollowButton — rótulo', () => {
  it('mostra "Seguir" quando não segue', () => {
    const w = mountBtn()
    expect(w.text()).toBe('Seguir')
    expect(w.get('[data-testid="follow-btn"]').attributes('aria-pressed')).toBe('false')
  })

  it('mostra "Seguindo" quando segue', () => {
    const w = mountBtn({ following: true })
    expect(w.text()).toBe('Seguindo')
    expect(w.get('[data-testid="follow-btn"]').attributes('aria-pressed')).toBe('true')
  })

  it('mostra indicador e desabilita enquanto carrega', () => {
    const w = mountBtn({ loading: true })
    expect(w.text()).toBe('...')
    expect(w.get('[data-testid="follow-btn"]').attributes('disabled')).toBeDefined()
  })
})

describe('FollowButton — ícone e dica', () => {
  it('seguindo: tem title "Deixar de seguir"; não seguindo: sem title', () => {
    expect(mountBtn({ following: true }).get('[data-testid="follow-btn"]').attributes('title')).toBe('Deixar de seguir')
    expect(mountBtn().get('[data-testid="follow-btn"]').attributes('title')).toBeUndefined()
  })

  it('mostra spinner enquanto carrega e ícone nos demais estados', () => {
    expect(mountBtn({ loading: true }).find('svg.animate-spin').exists()).toBe(true)
    expect(mountBtn().find('svg.animate-spin').exists()).toBe(false)
    expect(mountBtn().find('svg').exists()).toBe(true)
    expect(mountBtn({ following: true }).find('svg').exists()).toBe(true)
  })
})

describe('FollowButton — interação', () => {
  it('emite "toggle" ao clicar', async () => {
    const w = mountBtn()
    await w.get('[data-testid="follow-btn"]').trigger('click')
    expect(w.emitted('toggle')).toHaveLength(1)
  })

  it('não propaga o clique para o card pai', async () => {
    const parentClick = vi.fn()
    const w = mount(
      { components: { FollowButton }, template: '<div @click="onClick"><FollowButton /></div>', methods: { onClick: parentClick } },
      { global: { plugins: [i18n] } },
    )
    await w.get('[data-testid="follow-btn"]').trigger('click')
    expect(parentClick).not.toHaveBeenCalled()
  })

  it('travado: mostra selo "Obrigatório" e não renderiza o botão', () => {
    const w = mountBtn({ locked: true })
    expect(w.find('[data-testid="follow-btn"]').exists()).toBe(false)
    expect(w.get('[data-testid="follow-locked"]').text()).toBe('Obrigatório')
  })
})
