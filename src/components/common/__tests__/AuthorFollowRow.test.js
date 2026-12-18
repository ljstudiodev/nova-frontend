import { describe, it, expect, vi } from 'vitest'
import { ref } from 'vue'
import { mount } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import AuthorFollowRow from '@/components/common/AuthorFollowRow.vue'

vi.mock('@/composables/useTenantColors', () => ({
  useTenantColors: vi.fn(() => ({ primaryColor: ref('#ff0000') })),
}))

const i18n = createI18n({
  legacy: false,
  locale: 'pt',
  messages: {
    pt: { follow: { follow: 'Seguir', following: 'Seguindo', loading: '...', mandatory: 'Obrigatório', mandatory_hint: '' } },
  },
})

const mountRow = (props = {}) =>
  mount(AuthorFollowRow, { props: { name: 'Ana Silva', ...props }, global: { plugins: [i18n] } })

describe('AuthorFollowRow — renderização', () => {
  it('mostra nome, iniciais e subtítulo', () => {
    const w = mountRow({ subtitle: 'Instrutor do curso' })
    expect(w.get('[data-testid="author-name"]').text()).toBe('Ana Silva')
    expect(w.text()).toContain('AS')
    expect(w.text()).toContain('Instrutor do curso')
  })

  it('usa a foto quando existe, sem iniciais', () => {
    const w = mountRow({ photo: 'https://x/p.png' })
    expect(w.get('img').attributes('src')).toBe('https://x/p.png')
    expect(w.text()).not.toContain('AS')
  })

  it('sem subtítulo não renderiza a linha extra', () => {
    expect(mountRow().findAll('p')).toHaveLength(1)
  })
})

describe('AuthorFollowRow — tamanho', () => {
  it('md (padrão): avatar grande e nome em text-base', () => {
    const w = mountRow({ subtitle: 's' })
    expect(w.get('.author-avatar').classes()).toContain('w-12')
    expect(w.get('[data-testid="author-name"]').classes()).toContain('text-base')
  })

  it('sm: avatar pequeno, nome em text-sm e subtítulo em text-xs', () => {
    const w = mountRow({ size: 'sm', subtitle: 's' })
    expect(w.get('.author-avatar').classes()).toEqual(expect.arrayContaining(['w-8', 'text-xs']))
    expect(w.get('[data-testid="author-name"]').classes()).toContain('text-sm')
    expect(w.findAll('p')[1].classes()).toContain('text-xs')
  })
})

describe('AuthorFollowRow — botão de seguir', () => {
  it('mostra Seguir e emite "toggle" ao clicar', async () => {
    const w = mountRow()
    expect(w.get('[data-testid="follow-btn"]').text()).toBe('Seguir')
    await w.get('[data-testid="follow-btn"]').trigger('click')
    expect(w.emitted('toggle')).toHaveLength(1)
  })

  it('mostra Seguindo quando já segue', () => {
    expect(mountRow({ following: true }).get('[data-testid="follow-btn"]').text()).toBe('Seguindo')
  })

  it('assinatura obrigatória vira selo', () => {
    const w = mountRow({ locked: true })
    expect(w.find('[data-testid="follow-btn"]').exists()).toBe(false)
    expect(w.find('[data-testid="follow-locked"]').exists()).toBe(true)
  })

  it('canFollow=false (curso do próprio usuário): não renderiza nada ao lado do nome', () => {
    const w = mountRow({ canFollow: false })
    expect(w.find('[data-testid="follow-btn"]').exists()).toBe(false)
    expect(w.find('[data-testid="follow-locked"]').exists()).toBe(false)
    expect(w.find('[data-testid="author-own"]').exists()).toBe(false)
    expect(w.findAll('button, span[title]')).toHaveLength(0)
  })
})

describe('AuthorFollowRow — link para o perfil', () => {
  const RouterLinkStub = {
    props: ['to'],
    template: '<a data-testid="author-link" :data-to="JSON.stringify(to)"><slot /></a>',
  }

  it('com `to` o nome vira link para o perfil', () => {
    const w = mount(AuthorFollowRow, {
      props: { name: 'Ana Silva', to: { name: 'person-profile', params: { id: 3 } } },
      global: { plugins: [i18n], stubs: { RouterLink: RouterLinkStub } },
    })

    expect(w.get('[data-testid="author-link"]').text()).toBe('Ana Silva')
    expect(JSON.parse(w.get('[data-testid="author-link"]').attributes('data-to'))).toEqual({
      name: 'person-profile',
      params: { id: 3 },
    })
    expect(w.get('[data-testid="author-name"]').text()).toBe('Ana Silva')
  })

  it('sem `to` o nome fica como texto', () => {
    const w = mountRow()

    expect(w.find('[data-testid="author-link"]').exists()).toBe(false)
  })
})
