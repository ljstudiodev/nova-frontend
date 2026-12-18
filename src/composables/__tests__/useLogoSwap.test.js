import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { createApp } from 'vue'
import { useLogoSwap } from '@/composables/useLogoSwap'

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

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  vi.useRealTimers()
})

describe('useLogoSwap — estado inicial', () => {
  it('começa em repouso, com o logo normal', () => {
    const { phase, swapped } = useLogoSwap()
    expect(phase.value).toBe('idle')
    expect(swapped.value).toBe(false)
  })
})

describe('useLogoSwap — a animação toca até o fim', () => {
  it('start entra na fase "in" e troca o logo', () => {
    const { phase, swapped, start } = useLogoSwap()
    start()
    expect(phase.value).toBe('in')
    expect(swapped.value).toBe(true)
  })

  it('depois de holdMs sai sozinha, indo para a fase "out"', () => {
    const { phase, swapped, start } = useLogoSwap({ holdMs: 1000 })
    start()
    vi.advanceTimersByTime(999)
    expect(swapped.value).toBe(true)
    vi.advanceTimersByTime(1)
    expect(swapped.value).toBe(false)
    expect(phase.value).toBe('out')
  })

  it('usa 1600 ms por padrão', () => {
    const { swapped, start } = useLogoSwap()
    start()
    vi.advanceTimersByTime(1599)
    expect(swapped.value).toBe(true)
    vi.advanceTimersByTime(1)
    expect(swapped.value).toBe(false)
  })

  it('finish termina a saída e volta ao repouso', () => {
    const { phase, start, finish } = useLogoSwap({ holdMs: 100 })
    start()
    vi.advanceTimersByTime(100)
    finish()
    expect(phase.value).toBe('idle')
  })

  it('o ciclo completo passa por idle, in, out e idle', () => {
    const { phase, start, finish } = useLogoSwap({ holdMs: 100 })
    const seen = [phase.value]
    start()
    seen.push(phase.value)
    vi.advanceTimersByTime(100)
    seen.push(phase.value)
    finish()
    seen.push(phase.value)
    expect(seen).toEqual(['idle', 'in', 'out', 'idle'])
  })
})

describe('useLogoSwap — hover durante a animação não faz nada', () => {
  it('entrar de novo enquanto o logo está entrando não reinicia a contagem', () => {
    const { swapped, start } = useLogoSwap({ holdMs: 1000 })
    start()
    vi.advanceTimersByTime(600)
    start()
    vi.advanceTimersByTime(400)
    // se tivesse reiniciado, ainda estaria trocado
    expect(swapped.value).toBe(false)
  })

  it('entrar de novo durante a saída não interrompe nem volta a trocar', () => {
    const { phase, start } = useLogoSwap({ holdMs: 500 })
    start()
    vi.advanceTimersByTime(500)
    expect(phase.value).toBe('out')
    start()
    expect(phase.value).toBe('out')
  })

  it('entrar de novo durante a saída não agenda uma nova troca', () => {
    const { phase, start, finish } = useLogoSwap({ holdMs: 500 })
    start()
    vi.advanceTimersByTime(500)
    start()
    finish()
    vi.advanceTimersByTime(5000)
    expect(phase.value).toBe('idle')
  })
})

describe('useLogoSwap — depois do fim, um novo hover toca de novo', () => {
  it('em repouso depois do ciclo, start volta a trocar', () => {
    const { phase, swapped, start, finish } = useLogoSwap({ holdMs: 500 })
    start()
    vi.advanceTimersByTime(500)
    finish()
    expect(phase.value).toBe('idle')
    start()
    expect(swapped.value).toBe(true)
    vi.advanceTimersByTime(500)
    expect(swapped.value).toBe(false)
  })
})

describe('useLogoSwap — finish', () => {
  it('não interrompe a troca enquanto o logo ainda está entrando', () => {
    const { phase, start, finish } = useLogoSwap()
    start()
    finish()
    expect(phase.value).toBe('in')
  })

  it('em repouso não faz nada', () => {
    const { phase, finish } = useLogoSwap()
    finish()
    expect(phase.value).toBe('idle')
  })
})

describe('useLogoSwap — segurança contra travar', () => {
  it('a saída termina sozinha depois de outMs, se o fim da transição nunca for avisado', () => {
    const { phase, start } = useLogoSwap({ holdMs: 100, outMs: 400 })
    start()
    vi.advanceTimersByTime(100)
    expect(phase.value).toBe('out')
    vi.advanceTimersByTime(399)
    expect(phase.value).toBe('out')
    vi.advanceTimersByTime(1)
    expect(phase.value).toBe('idle')
  })

  it('usa 800 ms por padrão para a saída', () => {
    const { phase, start } = useLogoSwap({ holdMs: 100 })
    start()
    vi.advanceTimersByTime(100)
    vi.advanceTimersByTime(799)
    expect(phase.value).toBe('out')
    vi.advanceTimersByTime(1)
    expect(phase.value).toBe('idle')
  })

  it('o ciclo inteiro pode ser repetido várias vezes sem travar', () => {
    const { phase, start } = useLogoSwap({ holdMs: 100, outMs: 100 })
    for (let i = 0; i < 3; i++) {
      start()
      expect(phase.value).toBe('in')
      vi.advanceTimersByTime(200)
      expect(phase.value).toBe('idle')
    }
  })

  it('finish antes do tempo de segurança cancela esse tempo', () => {
    const { phase, start, finish } = useLogoSwap({ holdMs: 100, outMs: 400 })
    start()
    vi.advanceTimersByTime(100)
    finish()
    start()
    expect(phase.value).toBe('in')
    vi.advanceTimersByTime(399)
    // o tempo de segurança antigo não pode ter derrubado a nova troca
    expect(phase.value).toBe('out')
  })
})

describe('useLogoSwap — o fim da transição de entrada (regressão)', () => {
  it('não cancela a volta agendada: o logo não fica trocado para sempre', () => {
    const { phase, start, finish } = useLogoSwap({ holdMs: 1600 })
    start()
    vi.advanceTimersByTime(650)
    finish() // o navegador também avisa o fim da transição de ENTRADA
    expect(phase.value).toBe('in')
    vi.advanceTimersByTime(950)
    expect(phase.value).toBe('out')
  })

  it('ciclo real: entra, avisa o fim da entrada, espera, sai, avisa o fim da saída e toca de novo', () => {
    const { phase, start, finish } = useLogoSwap({ holdMs: 1600 })
    const seen = []

    start()
    vi.advanceTimersByTime(650)
    finish()
    seen.push(phase.value) // in
    vi.advanceTimersByTime(950)
    seen.push(phase.value) // out
    vi.advanceTimersByTime(650)
    finish()
    seen.push(phase.value) // idle

    start()
    seen.push(phase.value) // in (tocou de novo)
    expect(seen).toEqual(['in', 'out', 'idle', 'in'])
  })

  it('o aviso de fim durante a entrada não impede o tempo de segurança da saída', () => {
    const { phase, start, finish } = useLogoSwap({ holdMs: 1000, outMs: 500 })
    start()
    vi.advanceTimersByTime(650)
    finish()
    vi.advanceTimersByTime(350)
    expect(phase.value).toBe('out')
    vi.advanceTimersByTime(500)
    expect(phase.value).toBe('idle')
  })
})

describe('useLogoSwap — limpeza', () => {
  it('limpa os tempos agendados ao desmontar o componente', () => {
    const clearSpy = vi.spyOn(globalThis, 'clearTimeout')
    const { result, app } = withSetup(() => useLogoSwap({ holdMs: 1000 }))
    result.start()
    app.unmount()
    expect(clearSpy).toHaveBeenCalled()
    clearSpy.mockRestore()
  })
})
