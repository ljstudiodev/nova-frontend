import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount } from '@vue/test-utils'
import LogoSwap from '@/components/common/LogoSwap.vue'

const TENANT = 'https://cdn.test/tenant-logo.png'
const FALLBACK = '/images/nova/logo.png'
const WHITE = '/images/app/logo-all-white.svg'

function mountLogo(props = {}) {
  return mount(LogoSwap, { props: { src: TENANT, alt: 'Beta', ...props } })
}

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  vi.useRealTimers()
})

describe('LogoSwap — renderização', () => {
  it('mostra o logo normal com o texto alternativo', () => {
    const main = mountLogo().find('[data-testid="logo-swap-main"]')
    expect(main.attributes('src')).toBe(TENANT)
    expect(main.attributes('alt')).toBe('Beta')
  })

  it('tem o logo todo branco por trás, escondido dos leitores de tela', () => {
    const alt = mountLogo().find('[data-testid="logo-swap-alt"]')
    expect(alt.attributes('src')).toBe(WHITE)
    expect(alt.attributes('aria-hidden')).toBe('true')
    expect(alt.attributes('alt')).toBe('')
  })

  it('aceita outro logo para o hover', () => {
    const alt = mountLogo({ altSrc: '/outro.svg' }).find('[data-testid="logo-swap-alt"]')
    expect(alt.attributes('src')).toBe('/outro.svg')
  })

  it('tem uma cópia invisível do logo normal só para dar o tamanho', () => {
    const spacer = mountLogo().find('.logo-swap__spacer')
    expect(spacer.attributes('src')).toBe(TENANT)
    expect(spacer.attributes('aria-hidden')).toBe('true')
    expect(spacer.attributes('alt')).toBe('')
    expect(spacer.classes()).toContain('opacity-0')
  })

  it('desenha os dois logos na mesma caixa, para a borda da animação coincidir', () => {
    const wrapper = mountLogo()
    const stage = wrapper.find('.logo-swap__stage')
    expect(stage.exists()).toBe(true)
    expect(stage.find('.logo-swap__main').exists()).toBe(true)
    expect(stage.find('.logo-swap__alt').exists()).toBe(true)
    expect(stage.findAll('.logo-swap__layer')).toHaveLength(2)
  })

  it('a cópia invisível também cai no logo padrão quando a imagem falha', async () => {
    const wrapper = mountLogo()
    await wrapper.find('.logo-swap__spacer').trigger('error')
    expect(wrapper.find('.logo-swap__spacer').attributes('src')).toBe(FALLBACK)
    expect(wrapper.find('[data-testid="logo-swap-main"]').attributes('src')).toBe(FALLBACK)
  })

  it('começa em repouso, sem classes de troca', () => {
    const classes = mountLogo().classes()
    expect(classes).not.toContain('is-in')
    expect(classes).not.toContain('is-out')
  })

  it('esconde o logo normal enquanto carrega', () => {
    const main = mountLogo({ loading: true }).find('[data-testid="logo-swap-main"]')
    expect(main.classes()).toContain('opacity-0')
  })

  it('mostra o logo normal quando não está carregando', () => {
    const main = mountLogo({ loading: false }).find('[data-testid="logo-swap-main"]')
    expect(main.classes()).not.toContain('opacity-0')
  })
})

describe('LogoSwap — hover', () => {
  it('troca o logo ao passar o mouse', async () => {
    const wrapper = mountLogo()
    await wrapper.trigger('mouseenter')
    expect(wrapper.classes()).toContain('is-in')
  })

  it('sai sozinho depois do tempo, ainda com o mouse em cima', async () => {
    const wrapper = mountLogo({ holdMs: 1000 })
    await wrapper.trigger('mouseenter')
    vi.advanceTimersByTime(1000)
    await wrapper.vm.$nextTick()
    expect(wrapper.classes()).toContain('is-out')
    expect(wrapper.classes()).not.toContain('is-in')
  })

  it('tirar o mouse não interrompe a animação', async () => {
    const wrapper = mountLogo({ holdMs: 5000 })
    await wrapper.trigger('mouseenter')
    await wrapper.trigger('mouseleave')
    expect(wrapper.classes()).toContain('is-in')
  })

  it('tirar o mouse e voltar durante a animação não reinicia nem corta', async () => {
    const wrapper = mountLogo({ holdMs: 1000 })
    await wrapper.trigger('mouseenter')
    vi.advanceTimersByTime(600)
    await wrapper.trigger('mouseleave')
    await wrapper.trigger('mouseenter')
    vi.advanceTimersByTime(400)
    await wrapper.vm.$nextTick()
    // seguiu o tempo original: terminou a espera em 1000 ms, sem reiniciar
    expect(wrapper.classes()).toContain('is-out')
  })

  it('o mouse durante a saída não faz o logo trocar de novo', async () => {
    const wrapper = mountLogo({ holdMs: 500 })
    await wrapper.trigger('mouseenter')
    vi.advanceTimersByTime(500)
    await wrapper.vm.$nextTick()
    await wrapper.trigger('mouseenter')
    expect(wrapper.classes()).toContain('is-out')
    expect(wrapper.classes()).not.toContain('is-in')
  })

  it('volta ao repouso quando a animação de saída termina', async () => {
    const wrapper = mountLogo({ holdMs: 500 })
    await wrapper.trigger('mouseenter')
    vi.advanceTimersByTime(500)
    await wrapper.vm.$nextTick()
    await wrapper.trigger('transitionend', { propertyName: '--swap-t' })
    const classes = wrapper.classes()
    expect(classes).not.toContain('is-in')
    expect(classes).not.toContain('is-out')
  })

  it('ignora o fim de outras transições', async () => {
    const wrapper = mountLogo({ holdMs: 500 })
    await wrapper.trigger('mouseenter')
    vi.advanceTimersByTime(500)
    await wrapper.vm.$nextTick()
    await wrapper.trigger('transitionend', { propertyName: 'opacity' })
    expect(wrapper.classes()).toContain('is-out')
  })

  it('depois do fim da animação, um novo hover toca de novo', async () => {
    const wrapper = mountLogo({ holdMs: 500 })
    await wrapper.trigger('mouseenter')
    vi.advanceTimersByTime(500)
    await wrapper.vm.$nextTick()
    await wrapper.trigger('transitionend', { propertyName: '--swap-t' })
    await wrapper.trigger('mouseenter')
    expect(wrapper.classes()).toContain('is-in')
  })

  it('ciclo completo como no navegador: troca, o fim da entrada é avisado, o logo volta e toca de novo', async () => {
    const wrapper = mountLogo()
    const end = () => wrapper.trigger('transitionend', { propertyName: '--swap-t' })

    await wrapper.trigger('mouseenter')
    expect(wrapper.classes()).toContain('is-in')

    // o navegador avisa o fim da transição de entrada (0,65 s depois)
    vi.advanceTimersByTime(650)
    await end()
    expect(wrapper.classes()).toContain('is-in')

    // passa o tempo de espera: o logo original volta
    vi.advanceTimersByTime(950)
    await wrapper.vm.$nextTick()
    expect(wrapper.classes()).toContain('is-out')

    // fim da transição de saída: repouso
    vi.advanceTimersByTime(650)
    await end()
    expect(wrapper.classes()).not.toContain('is-out')
    expect(wrapper.classes()).not.toContain('is-in')

    // um novo hover toca de novo
    await wrapper.trigger('mouseenter')
    expect(wrapper.classes()).toContain('is-in')
  })

  it('não trava se o navegador nunca avisar o fim da transição', async () => {
    const wrapper = mountLogo({ holdMs: 500 })
    await wrapper.trigger('mouseenter')
    vi.advanceTimersByTime(500 + 800)
    await wrapper.vm.$nextTick()
    const classes = wrapper.classes()
    expect(classes).not.toContain('is-in')
    expect(classes).not.toContain('is-out')
    await wrapper.trigger('mouseenter')
    expect(wrapper.classes()).toContain('is-in')
  })
})

describe('LogoSwap — animação ligada ou desligada', () => {
  it('vem ligada por padrão', async () => {
    const wrapper = mountLogo()
    expect(wrapper.find('[data-testid="logo-swap-alt"]').exists()).toBe(true)
    await wrapper.trigger('mouseenter')
    expect(wrapper.classes()).toContain('is-in')
  })

  it('desligada, o mouse em cima não faz nada', async () => {
    const wrapper = mountLogo({ animated: false })
    await wrapper.trigger('mouseenter')
    const classes = wrapper.classes()
    expect(classes).not.toContain('is-in')
    expect(classes).not.toContain('is-out')
  })

  it('desligada, nem desenha o logo do hover', () => {
    const wrapper = mountLogo({ animated: false })
    expect(wrapper.find('[data-testid="logo-swap-alt"]').exists()).toBe(false)
    expect(wrapper.find('.logo-swap__alt').exists()).toBe(false)
  })

  it('desligada, continua mostrando o logo normal com texto alternativo', () => {
    const main = mountLogo({ animated: false }).find('[data-testid="logo-swap-main"]')
    expect(main.attributes('src')).toBe(TENANT)
    expect(main.attributes('alt')).toBe('Beta')
  })

  it('desligada, mesmo depois de muito tempo o logo não muda', async () => {
    const wrapper = mountLogo({ animated: false, holdMs: 100 })
    await wrapper.trigger('mouseenter')
    vi.advanceTimersByTime(5000)
    await wrapper.vm.$nextTick()
    expect(wrapper.classes()).not.toContain('is-in')
    expect(wrapper.classes()).not.toContain('is-out')
  })

  it('ligar a animação depois faz o hover funcionar', async () => {
    const wrapper = mountLogo({ animated: false })
    await wrapper.setProps({ animated: true })
    await wrapper.trigger('mouseenter')
    expect(wrapper.classes()).toContain('is-in')
  })

  it('desligar a animação sem hover mantém o repouso', async () => {
    const wrapper = mountLogo({ animated: true })
    await wrapper.setProps({ animated: false })
    expect(wrapper.find('[data-testid="logo-swap-alt"]').exists()).toBe(false)
  })
})

describe('LogoSwap — logo que falha', () => {
  it('cai no logo padrão quando a imagem não carrega', async () => {
    const wrapper = mountLogo()
    await wrapper.find('[data-testid="logo-swap-main"]').trigger('error')
    expect(wrapper.find('[data-testid="logo-swap-main"]').attributes('src')).toBe(FALLBACK)
  })

  it('aceita outro logo padrão', async () => {
    const wrapper = mountLogo({ fallbackSrc: '/reserva.png' })
    await wrapper.find('[data-testid="logo-swap-main"]').trigger('error')
    expect(wrapper.find('[data-testid="logo-swap-main"]').attributes('src')).toBe('/reserva.png')
  })

  it('tenta o logo novo quando o src muda depois de uma falha', async () => {
    const wrapper = mountLogo()
    await wrapper.find('[data-testid="logo-swap-main"]').trigger('error')
    await wrapper.setProps({ src: 'https://cdn.test/novo.png' })
    expect(wrapper.find('[data-testid="logo-swap-main"]').attributes('src')).toBe(
      'https://cdn.test/novo.png',
    )
  })
})
