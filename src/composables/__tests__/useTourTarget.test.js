import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { createApp, ref, nextTick } from 'vue'
import { useTourTarget, resolveTarget } from '@/composables/useTourTarget'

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

const box = (over = {}) => ({ top: 100, left: 50, width: 200, height: 40, bottom: 140, right: 250, ...over })

function addTarget(name, rect = box()) {
  const el = document.createElement('div')
  el.setAttribute('data-tour', name)
  el.getBoundingClientRect = () => rect
  document.body.appendChild(el)
  return el
}

beforeEach(() => {
  vi.stubGlobal('requestAnimationFrame', (fn) => {
    fn()
    return 1
  })
  vi.stubGlobal('cancelAnimationFrame', vi.fn())
  window.scrollTo = vi.fn()
})

afterEach(() => {
  document.body.innerHTML = ''
  vi.unstubAllGlobals()
})

describe('useTourTarget — com ResizeObserver', () => {
  it('observa o alvo e desconecta ao desmontar', () => {
    const observe = vi.fn()
    const disconnect = vi.fn()
    vi.stubGlobal('ResizeObserver', class { observe = observe; disconnect = disconnect })
    const el = addTarget('menu')
    const { app } = withSetup(() => useTourTarget(ref('[data-tour="menu"]')))
    expect(observe).toHaveBeenCalledWith(el)
    app.unmount()
    expect(disconnect).toHaveBeenCalled()
  })
})

describe('useTourTarget — sem ResizeObserver', () => {
  it('monta e mede o alvo mesmo sem ResizeObserver', () => {
    vi.stubGlobal('ResizeObserver', undefined)
    addTarget('menu')
    const { result, app } = withSetup(() => useTourTarget(ref('[data-tour="menu"]')))
    expect(result).toBeDefined()
    app.unmount()
  })
})

describe('resolveTarget', () => {
  it('sem seletor devolve nulo', () => {
    expect(resolveTarget(null)).toBeNull()
  })

  it('devolve o elemento encontrado', () => {
    const el = addTarget('trails')
    expect(resolveTarget('[data-tour="trails"]')).toBe(el)
  })

  it('pula elementos escondidos e usa o primeiro visível', () => {
    addTarget('trails', box({ width: 0, height: 0 }))
    const visible = addTarget('trails')
    expect(resolveTarget('[data-tour="trails"]')).toBe(visible)
  })

  it('devolve nulo se todos estão escondidos ou não existem', () => {
    addTarget('trails', box({ width: 0, height: 0 }))
    expect(resolveTarget('[data-tour="trails"]')).toBeNull()
    expect(resolveTarget('[data-tour="nope"]')).toBeNull()
  })
})

describe('useTourTarget', () => {
  it('mede o elemento com folga de 6px em volta', () => {
    addTarget('trails')
    const { result } = withSetup(() => useTourTarget(ref('[data-tour="trails"]')))
    expect(result.rect.value).toEqual({ top: 94, left: 44, width: 212, height: 52 })
  })

  it('sem elemento, rect é nulo (passo centralizado)', () => {
    const { result } = withSetup(() => useTourTarget(ref(null)))
    expect(result.rect.value).toBeNull()
  })

  it('segue a mudança de passo', async () => {
    addTarget('a', box({ top: 10, bottom: 50 }))
    addTarget('b', box({ top: 200, bottom: 240 }))
    const selector = ref('[data-tour="a"]')
    const { result } = withSetup(() => useTourTarget(selector))
    expect(result.rect.value.top).toBe(4)
    selector.value = '[data-tour="b"]'
    await nextTick()
    expect(result.rect.value.top).toBe(194)
    selector.value = null
    await nextTick()
    expect(result.rect.value).toBeNull()
  })

  it('rola até o elemento quando ele está fora da janela', () => {
    Object.defineProperty(window, 'innerHeight', { value: 600, configurable: true })
    addTarget('far', box({ top: 900, bottom: 940 }))
    withSetup(() => useTourTarget(ref('[data-tour="far"]')))
    expect(window.scrollTo).toHaveBeenCalledWith(expect.objectContaining({ top: expect.any(Number), behavior: 'smooth' }))
  })

  it('não rola quando o elemento já está visível', () => {
    Object.defineProperty(window, 'innerHeight', { value: 600, configurable: true })
    addTarget('near', box({ top: 100, bottom: 140 }))
    withSetup(() => useTourTarget(ref('[data-tour="near"]')))
    expect(window.scrollTo).not.toHaveBeenCalled()
  })

  it("scroll 'top' volta ao início da página, mesmo com o elemento já visível", () => {
    Object.defineProperty(window, 'innerHeight', { value: 600, configurable: true })
    addTarget('menu', box({ top: 20, bottom: 60 }))
    withSetup(() => useTourTarget(ref('[data-tour="menu"]'), ref('top')))
    expect(window.scrollTo).toHaveBeenCalledWith({ top: 0, behavior: 'smooth' })
  })

  it("scroll 'top' também vale quando o elemento não é encontrado", () => {
    withSetup(() => useTourTarget(ref('[data-tour="nope"]'), ref('top')))
    expect(window.scrollTo).toHaveBeenCalledWith({ top: 0, behavior: 'smooth' })
  })

  it('refresh remede quando a janela é redimensionada', () => {
    const el = addTarget('trails')
    const { result } = withSetup(() => useTourTarget(ref('[data-tour="trails"]')))
    el.getBoundingClientRect = () => box({ top: 300, bottom: 340 })
    window.dispatchEvent(new Event('resize'))
    expect(result.rect.value.top).toBe(294)
  })

  it('remove os listeners ao desmontar', () => {
    const remove = vi.spyOn(window, 'removeEventListener')
    const { app } = withSetup(() => useTourTarget(ref(null)))
    app.unmount()
    expect(remove).toHaveBeenCalledWith('resize', expect.any(Function))
    expect(remove).toHaveBeenCalledWith('scroll', expect.any(Function), true)
  })
})
