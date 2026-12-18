import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { nextTick } from 'vue'
import { mount } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import TourOverlay from '@/components/common/TourOverlay.vue'

const i18n = createI18n({
  legacy: false,
  locale: 'pt',
  messages: {
    pt: {
      tour: {
        next: 'Próximo',
        prev: 'Voltar',
        finish: 'Concluir',
        skip: 'Pular tutorial',
        progress: '{current} de {total}',
      },
      s: { title: 'Título do passo', description: 'Descrição do passo' },
    },
  },
})

const step = { id: 's1', target: null, titleKey: 's.title', descriptionKey: 's.description' }

function mountOverlay(props = {}) {
  return mount(TourOverlay, {
    props: { step, index: 0, total: 3, isFirst: true, isLast: false, ...props },
    global: { plugins: [i18n], stubs: { Teleport: true } },
    attachTo: document.body,
  })
}

beforeEach(() => {
  document.documentElement.style.overflow = ''
  document.documentElement.style.paddingRight = ''
  vi.stubGlobal('requestAnimationFrame', (fn) => {
    fn()
    return 1
  })
  vi.stubGlobal('cancelAnimationFrame', vi.fn())
  window.scrollTo = vi.fn()
})

afterEach(() => {
  vi.useRealTimers()
  document.body.innerHTML = ''
  document.documentElement.style.overflow = ''
  document.documentElement.style.paddingRight = ''
  vi.unstubAllGlobals()
})

describe('TourOverlay — conteúdo', () => {
  it('mostra título, descrição e progresso', () => {
    const wrapper = mountOverlay({ index: 1 })
    expect(wrapper.text()).toContain('Título do passo')
    expect(wrapper.text()).toContain('Descrição do passo')
    expect(wrapper.find('[data-testid="tour-progress"]').text()).toBe('2 de 3')
  })

  it('é um diálogo modal acessível', () => {
    const dialog = mountOverlay().find('[role="dialog"]')
    expect(dialog.attributes('aria-modal')).toBe('true')
    expect(dialog.attributes('aria-label')).toBe('Título do passo')
  })

  it('no primeiro passo não mostra "Voltar"', () => {
    expect(mountOverlay({ isFirst: true }).find('[data-testid="tour-prev"]').exists()).toBe(false)
  })

  it('nos demais passos mostra "Voltar"', () => {
    expect(mountOverlay({ isFirst: false, index: 1 }).find('[data-testid="tour-prev"]').exists()).toBe(true)
  })

  it('no último passo o botão principal vira "Concluir"', () => {
    expect(mountOverlay({ isLast: true }).find('[data-testid="tour-next"]').text()).toBe('Concluir')
    expect(mountOverlay({ isLast: false }).find('[data-testid="tour-next"]').text()).toBe('Próximo')
  })
})

describe('TourOverlay — destaque', () => {
  it('sem elemento não desenha o destaque', () => {
    expect(mountOverlay().find('[data-testid="tour-spotlight"]').exists()).toBe(false)
  })

  it('com elemento visível desenha o destaque na posição dele (após o atraso)', async () => {
    vi.useFakeTimers()
    const el = document.createElement('div')
    el.setAttribute('data-tour', 'x')
    el.getBoundingClientRect = () => ({ top: 100, left: 50, width: 200, height: 40, bottom: 140, right: 250 })
    document.body.appendChild(el)
    const wrapper = mountOverlay({ step: { ...step, target: '[data-tour="x"]' } })
    await nextTick()
    vi.advanceTimersByTime(500)
    await nextTick()
    const style = wrapper.find('[data-testid="tour-dim"]').attributes('style')
    expect(style).toContain('top: 94px')
    expect(style).toContain('left: 44px')
    expect(style).toContain('width: 212px')
    expect(style).toContain('height: 52px')
  })
})

describe('TourOverlay — atraso do destaque', () => {
  const withTarget = () => {
    const el = document.createElement('div')
    el.setAttribute('data-tour', 'x')
    el.getBoundingClientRect = () => ({ top: 100, left: 50, width: 200, height: 40, bottom: 140, right: 250 })
    document.body.appendChild(el)
    return { ...step, id: 'with-target', target: '[data-tour="x"]' }
  }

  const popoverHidden = (wrapper) => wrapper.find('.tour-popover').classes().includes('tour-popover-hidden')

  it('o balão e o destaque só aparecem depois de 500 ms, juntos', async () => {
    vi.useFakeTimers()
    const wrapper = mountOverlay({ step: withTarget() })
    await nextTick()
    expect(popoverHidden(wrapper)).toBe(true)
    expect(wrapper.find('[data-testid="tour-spotlight"]').exists()).toBe(false)
    vi.advanceTimersByTime(499)
    await nextTick()
    expect(popoverHidden(wrapper)).toBe(true)
    expect(wrapper.find('[data-testid="tour-spotlight"]').exists()).toBe(false)
    vi.advanceTimersByTime(1)
    await nextTick()
    expect(popoverHidden(wrapper)).toBe(false)
    expect(wrapper.find('[data-testid="tour-spotlight"]').exists()).toBe(true)
  })

  it('o balão escondido fica fora do alcance de cliques e de leitores de tela', async () => {
    vi.useFakeTimers()
    const wrapper = mountOverlay({ step: withTarget() })
    await nextTick()
    expect(wrapper.find('.tour-popover').attributes('aria-hidden')).toBe('true')
    vi.advanceTimersByTime(500)
    await nextTick()
    expect(wrapper.find('.tour-popover').attributes('aria-hidden')).toBe('false')
  })

  it('passo sem elemento também espera o atraso para mostrar o balão', async () => {
    vi.useFakeTimers()
    const wrapper = mountOverlay()
    await nextTick()
    expect(popoverHidden(wrapper)).toBe(true)
    vi.advanceTimersByTime(500)
    await nextTick()
    expect(popoverHidden(wrapper)).toBe(false)
  })

  it('ao trocar de passo o balão e o destaque somem e voltam só depois de 500 ms', async () => {
    vi.useFakeTimers()
    const first = withTarget()
    const wrapper = mountOverlay({ step: first })
    await nextTick()
    vi.advanceTimersByTime(500)
    await nextTick()
    expect(wrapper.find('[data-testid="tour-spotlight"]').exists()).toBe(true)

    await wrapper.setProps({ step: { ...first, id: 'next-step' }, index: 1 })
    await nextTick()
    expect(wrapper.find('[data-testid="tour-spotlight"]').exists()).toBe(false)
    expect(popoverHidden(wrapper)).toBe(true)
    vi.advanceTimersByTime(500)
    await nextTick()
    expect(wrapper.find('[data-testid="tour-spotlight"]').exists()).toBe(true)
    expect(popoverHidden(wrapper)).toBe(false)
  })

  it('passo sem elemento nunca mostra destaque, só o escurecimento', async () => {
    vi.useFakeTimers()
    const wrapper = mountOverlay()
    vi.advanceTimersByTime(1000)
    await nextTick()
    expect(wrapper.find('[data-testid="tour-spotlight"]').exists()).toBe(false)
    expect(wrapper.find('[data-testid="tour-dim"]').attributes('style')).toContain('width: 0px')
  })

  it('o escurecimento nunca some: antes do atraso cobre a tela, depois vira o buraco do destaque', async () => {
    vi.useFakeTimers()
    const wrapper = mountOverlay({ step: withTarget() })
    await nextTick()
    const dim = () => wrapper.find('[data-testid="tour-dim"]')
    expect(dim().exists()).toBe(true)
    expect(dim().attributes('style')).toContain('width: 0px')
    vi.advanceTimersByTime(500)
    await nextTick()
    expect(dim().exists()).toBe(true)
    expect(dim().attributes('style')).toContain('width: 212px')
  })

  it('ao trocar de passo o escurecimento continua na tela, cobrindo tudo (sem piscar)', async () => {
    vi.useFakeTimers()
    const first = withTarget()
    const wrapper = mountOverlay({ step: first })
    await nextTick()
    vi.advanceTimersByTime(500)
    await nextTick()
    await wrapper.setProps({ step: { ...first, id: 'next-step' }, index: 1 })
    await nextTick()
    expect(wrapper.find('[data-testid="tour-dim"]').exists()).toBe(true)
    expect(wrapper.find('[data-testid="tour-dim"]').attributes('style')).toContain('width: 0px')
  })

  it('fechar antes do atraso não deixa timer pendente', () => {
    vi.useFakeTimers()
    const wrapper = mountOverlay({ step: withTarget() })
    wrapper.unmount()
    expect(vi.getTimerCount()).toBe(0)
  })
})

describe('TourOverlay — trava de rolagem', () => {
  it('trava a rolagem da página enquanto aberto e libera ao fechar', () => {
    const wrapper = mountOverlay()
    expect(document.documentElement.style.overflow).toBe('hidden')
    wrapper.unmount()
    expect(document.documentElement.style.overflow).toBe('')
  })

  it('roda do mouse e toque sobre o overlay não rolam a página', async () => {
    const wrapper = mountOverlay()
    const overlay = wrapper.find('[data-testid="tour-overlay"]')
    const wheel = new WheelEvent('wheel', { cancelable: true, bubbles: true })
    const touch = new Event('touchmove', { cancelable: true, bubbles: true })
    overlay.element.dispatchEvent(wheel)
    overlay.element.dispatchEvent(touch)
    expect(wheel.defaultPrevented).toBe(true)
    expect(touch.defaultPrevented).toBe(true)
  })
})

describe('TourOverlay — eventos', () => {
  it('"Próximo" emite next', async () => {
    const wrapper = mountOverlay()
    await wrapper.find('[data-testid="tour-next"]').trigger('click')
    expect(wrapper.emitted('next')).toHaveLength(1)
  })

  it('"Voltar" emite prev', async () => {
    const wrapper = mountOverlay({ isFirst: false, index: 1 })
    await wrapper.find('[data-testid="tour-prev"]').trigger('click')
    expect(wrapper.emitted('prev')).toHaveLength(1)
  })

  it('"Pular tutorial" emite skip', async () => {
    const wrapper = mountOverlay()
    await wrapper.find('[data-testid="tour-skip"]').trigger('click')
    expect(wrapper.emitted('skip')).toHaveLength(1)
  })

  it('Esc pula, seta direita avança e seta esquerda volta', () => {
    const wrapper = mountOverlay({ isFirst: false, index: 1 })
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight' }))
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft' }))
    expect(wrapper.emitted('skip')).toHaveLength(1)
    expect(wrapper.emitted('next')).toHaveLength(1)
    expect(wrapper.emitted('prev')).toHaveLength(1)
  })

  it('seta esquerda no primeiro passo não emite prev', () => {
    const wrapper = mountOverlay({ isFirst: true })
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft' }))
    expect(wrapper.emitted('prev')).toBeUndefined()
  })

  it('para de ouvir o teclado ao desmontar', () => {
    const wrapper = mountOverlay()
    wrapper.unmount()
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    expect(wrapper.emitted('skip')).toBeUndefined()
  })
})
