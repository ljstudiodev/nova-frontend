import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import CheckoutLoginBalloon from '@/components/cart/CheckoutLoginBalloon.vue'

const i18n = createI18n({
  legacy: false,
  locale: 'pt',
  messages: {
    pt: {
      cart: {
        login_required_title: 'Entre para finalizar',
        login_required_description: 'Seus itens ficam salvos.',
        login_required_action: 'Entrar na minha conta',
        login_required_close: 'Fechar aviso',
      },
    },
  },
})

const loginRoute = { name: 'login', query: { redirect: '/checkout' } }

// RouterLink stub: expõe o destino recebido pra conferirmos o redirect.
const RouterLinkStub = {
  props: ['to'],
  template: '<a :data-to="JSON.stringify(to)"><slot /></a>',
}

function mountBalloon(props = {}) {
  return mount(CheckoutLoginBalloon, {
    props: { loginRoute, ...props },
    global: { plugins: [i18n], stubs: { RouterLink: RouterLinkStub } },
  })
}

describe('CheckoutLoginBalloon — conteúdo', () => {
  it('mostra o título, a descrição e a ação de entrar', () => {
    const wrapper = mountBalloon()
    expect(wrapper.text()).toContain('Entre para finalizar')
    expect(wrapper.text()).toContain('Seus itens ficam salvos.')
    expect(wrapper.find('[data-testid="checkout-login-balloon-link"]').text()).toBe('Entrar na minha conta')
  })

  it('o link leva ao login com redirect pro checkout', () => {
    const link = mountBalloon().find('[data-testid="checkout-login-balloon-link"]')
    expect(JSON.parse(link.attributes('data-to'))).toEqual(loginRoute)
  })

  it('é um aviso acessível (role="status")', () => {
    expect(mountBalloon().find('[data-testid="checkout-login-balloon"]').attributes('role')).toBe('status')
  })
})

describe('CheckoutLoginBalloon — cores da barra de navegação', () => {
  // A barra do topo é sempre escura (bg-zinc-800, borda zinc-700, sem variantes dark:);
  // o balão sai dela e precisa ter a mesma aparência em qualquer modo de cor.
  it('usa o fundo e a borda da barra, no balão e na setinha', () => {
    const wrapper = mountBalloon()
    const balloon = wrapper.find('[data-testid="checkout-login-balloon"]')
    const arrow = wrapper.find('[data-testid="checkout-login-balloon-arrow"]')

    expect(balloon.classes()).toEqual(expect.arrayContaining(['bg-zinc-800', 'border-zinc-700']))
    expect(arrow.classes()).toEqual(expect.arrayContaining(['bg-zinc-800', 'border-zinc-700']))
  })

  it('o texto usa os tons claros da barra (zinc-50 no título, zinc-400 no apoio)', () => {
    const wrapper = mountBalloon()
    const [title, description] = wrapper.findAll('p')

    expect(title.classes()).toContain('text-zinc-50')
    expect(description.classes()).toContain('text-zinc-400')
  })

  it('o link usa o acento vermelho da marca', () => {
    const link = mountBalloon().find('[data-testid="checkout-login-balloon-link"]')
    expect(link.classes()).toContain('text-red-400')
  })

  it('não tem fundo branco nem variantes dark: (não muda com o modo de cor)', () => {
    const html = mountBalloon().html()

    expect(html).not.toMatch(/\bbg-white\b/)
    expect(html).not.toMatch(/\bdark:/)
  })
})

describe('CheckoutLoginBalloon — fechar', () => {
  it('o botão de fechar tem rótulo acessível e emite "dismiss"', async () => {
    const wrapper = mountBalloon()
    const close = wrapper.find('[data-testid="checkout-login-balloon-close"]')

    expect(close.attributes('aria-label')).toBe('Fechar aviso')
    await close.trigger('click')

    expect(wrapper.emitted('dismiss')).toHaveLength(1)
  })

  it('clicar no link de entrar não dispensa o balão sozinho', async () => {
    const wrapper = mountBalloon()
    await wrapper.find('[data-testid="checkout-login-balloon-link"]').trigger('click')
    expect(wrapper.emitted('dismiss')).toBeUndefined()
  })
})

describe('CheckoutLoginBalloon — alinhamento', () => {
  it('por padrão fica centralizado no elemento pai, com a setinha no centro', () => {
    const wrapper = mountBalloon()
    const balloon = wrapper.find('[data-testid="checkout-login-balloon"]')
    const arrow = wrapper.find('[data-testid="checkout-login-balloon-arrow"]')

    expect(balloon.classes()).toContain('left-1/2')
    expect(balloon.classes()).not.toContain('right-0')
    expect(arrow.classes()).toContain('left-1/2')
  })

  it('align="right" ancora na direita, com a setinha perto da borda', () => {
    const wrapper = mountBalloon({ align: 'right' })
    const balloon = wrapper.find('[data-testid="checkout-login-balloon"]')
    const arrow = wrapper.find('[data-testid="checkout-login-balloon-arrow"]')

    expect(balloon.classes()).toContain('right-0')
    expect(balloon.classes()).not.toContain('left-1/2')
    expect(arrow.classes()).toContain('right-3')
  })

  it('a setinha é decorativa (aria-hidden)', () => {
    expect(mountBalloon().find('[data-testid="checkout-login-balloon-arrow"]').attributes('aria-hidden')).toBe('true')
  })
})
