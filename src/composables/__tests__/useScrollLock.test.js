import { describe, it, expect, afterEach } from 'vitest'
import { createApp } from 'vue'
import { useScrollLock } from '@/composables/useScrollLock'

function withSetup(composable) {
  let result
  const app = createApp({
    setup() {
      result = composable()
      return () => {}
    },
  })
  app.mount(document.createElement('div'))
  return { result, app }
}

const root = () => document.documentElement

afterEach(() => {
  root().style.overflow = ''
  root().style.paddingRight = ''
})

describe('useScrollLock', () => {
  it('sem barra de rolagem visível não compensa o padding', () => {
    const original = Object.getOwnPropertyDescriptor(Element.prototype, 'clientWidth')
    Object.defineProperty(root(), 'clientWidth', { configurable: true, value: window.innerWidth })
    withSetup(() => useScrollLock())
    expect(root().style.overflow).toBe('hidden')
    expect(root().style.paddingRight).toBe('')
    delete root().clientWidth
    if (original) Object.defineProperty(Element.prototype, 'clientWidth', original)
  })

  it('trava a rolagem ao montar', () => {
    withSetup(() => useScrollLock())
    expect(root().style.overflow).toBe('hidden')
  })

  it('destrava ao desmontar', () => {
    const { app } = withSetup(() => useScrollLock())
    app.unmount()
    expect(root().style.overflow).toBe('')
  })

  it('restaura o overflow e o padding que já existiam', () => {
    root().style.overflow = 'scroll'
    root().style.paddingRight = '3px'
    const { app } = withSetup(() => useScrollLock())
    expect(root().style.overflow).toBe('hidden')
    app.unmount()
    expect(root().style.overflow).toBe('scroll')
    expect(root().style.paddingRight).toBe('3px')
  })

  it('reserva o espaço da barra de rolagem para o layout não pular', () => {
    const innerWidth = Object.getOwnPropertyDescriptor(window, 'innerWidth')
    const clientWidth = Object.getOwnPropertyDescriptor(Element.prototype, 'clientWidth')
    Object.defineProperty(window, 'innerWidth', { value: 1015, configurable: true })
    Object.defineProperty(Element.prototype, 'clientWidth', { value: 1000, configurable: true })
    try {
      const { app } = withSetup(() => useScrollLock())
      expect(root().style.paddingRight).toBe('15px')
      app.unmount()
      expect(root().style.paddingRight).toBe('')
    } finally {
      if (innerWidth) Object.defineProperty(window, 'innerWidth', innerWidth)
      if (clientWidth) Object.defineProperty(Element.prototype, 'clientWidth', clientWidth)
      else delete Element.prototype.clientWidth
    }
  })

  it('lock e unlock são idempotentes', () => {
    root().style.overflow = 'auto'
    const { result, app } = withSetup(() => useScrollLock())
    result.lock()
    result.lock()
    result.unlock()
    result.unlock()
    expect(root().style.overflow).toBe('auto')
    app.unmount()
    expect(root().style.overflow).toBe('auto')
  })

  it('a rolagem por código continua disponível enquanto travado', () => {
    window.scrollTo = (...args) => (window.__scrolled = args)
    withSetup(() => useScrollLock())
    window.scrollTo({ top: 0 })
    expect(window.__scrolled).toEqual([{ top: 0 }])
  })
})
