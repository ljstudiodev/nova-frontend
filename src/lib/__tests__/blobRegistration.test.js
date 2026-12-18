import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import {
  waitForRegistration,
  blobPathChanged,
  unwrapRecord,
  defaultDelayMs,
  quickDelayMs,
  DEFAULT_MAX_ATTEMPTS,
  QUICK_MAX_ATTEMPTS,
} from '@/lib/blobRegistration'

beforeEach(() => vi.useFakeTimers())
afterEach(() => vi.useRealTimers())

describe('atrasos entre consultas', () => {
  it('defaultDelayMs começa em 3 s, cresce 1 s por tentativa e para em 15 s', () => {
    expect(defaultDelayMs(0)).toBe(3000)
    expect(defaultDelayMs(1)).toBe(4000)
    expect(defaultDelayMs(12)).toBe(15000)
    expect(defaultDelayMs(30)).toBe(15000)
  })

  it('quickDelayMs começa em 1,5 s, cresce 0,5 s e para em 4 s', () => {
    expect(quickDelayMs(0)).toBe(1500)
    expect(quickDelayMs(1)).toBe(2000)
    expect(quickDelayMs(10)).toBe(4000)
  })

  it('defaultDelayMs soma ~4,7 min nas tentativas padrão; quickDelayMs ~25 s', () => {
    const total = (fn, n) => Array.from({ length: n }, (_, i) => fn(i)).reduce((a, b) => a + b, 0)
    expect(total(defaultDelayMs, DEFAULT_MAX_ATTEMPTS)).toBe(282_000)
    expect(total(quickDelayMs, QUICK_MAX_ATTEMPTS)).toBe(24_500)
  })
})

describe('unwrapRecord', () => {
  it('desembrulha { data } e aceita o registro direto', () => {
    expect(unwrapRecord({ data: { id: 1 } })).toEqual({ id: 1 })
    expect(unwrapRecord({ id: 1 })).toEqual({ id: 1 })
    expect(unwrapRecord(undefined)).toBeUndefined()
  })
})

describe('blobPathChanged', () => {
  it('pronto só com caminho preenchido e diferente do anterior', () => {
    const isReady = blobPathChanged('old.png')
    expect(isReady('new.png')).toBe(true)
    expect(isReady('old.png')).toBe(false)
    expect(isReady('')).toBe(false)
    expect(isReady(null)).toBe(false)
  })

  it('sem caminho anterior, qualquer caminho preenchido serve', () => {
    expect(blobPathChanged()('a.png')).toBe(true)
    expect(blobPathChanged('')('')).toBe(false)
  })
})

describe('waitForRegistration', () => {
  it('devolve assim que isReady for verdadeiro', async () => {
    const fetch = vi.fn().mockResolvedValueOnce(null).mockResolvedValueOnce('ok')
    const promise = waitForRegistration({ fetch, isReady: Boolean, delayMs: () => 1000 })

    await vi.advanceTimersByTimeAsync(1000)
    expect(fetch).toHaveBeenCalledTimes(1)
    await vi.advanceTimersByTimeAsync(1000)

    await expect(promise).resolves.toEqual({ ready: true, value: 'ok', cancelled: false })
    expect(fetch).toHaveBeenCalledTimes(2)
  })

  it('esperando antes de cada consulta, nunca consulta de imediato', async () => {
    const fetch = vi.fn().mockResolvedValue('ok')
    const promise = waitForRegistration({ fetch, isReady: Boolean, delayMs: () => 500 })
    expect(fetch).not.toHaveBeenCalled()
    await vi.advanceTimersByTimeAsync(500)
    await promise
    expect(fetch).toHaveBeenCalledTimes(1)
  })

  it('esgotadas as tentativas, devolve ready=false', async () => {
    const fetch = vi.fn().mockResolvedValue(null)
    const promise = waitForRegistration({ fetch, isReady: Boolean, maxAttempts: 3, delayMs: () => 100 })
    await vi.advanceTimersByTimeAsync(300)
    await expect(promise).resolves.toEqual({ ready: false, value: null, cancelled: false })
    expect(fetch).toHaveBeenCalledTimes(3)
  })

  it('falha na consulta não interrompe a espera', async () => {
    const fetch = vi.fn().mockRejectedValueOnce(new Error('rede')).mockResolvedValueOnce('ok')
    const promise = waitForRegistration({ fetch, isReady: Boolean, delayMs: () => 100 })
    await vi.advanceTimersByTimeAsync(200)
    await expect(promise).resolves.toMatchObject({ ready: true, value: 'ok' })
  })

  it('isCancelled interrompe sem consultar mais', async () => {
    let cancelled = false
    const fetch = vi.fn().mockResolvedValue(null)
    const promise = waitForRegistration({ fetch, isReady: Boolean, delayMs: () => 100, isCancelled: () => cancelled })
    await vi.advanceTimersByTimeAsync(100)
    expect(fetch).toHaveBeenCalledTimes(1)

    cancelled = true
    await vi.advanceTimersByTimeAsync(100)
    await expect(promise).resolves.toEqual({ ready: false, value: null, cancelled: true })
    expect(fetch).toHaveBeenCalledTimes(1)
  })

  it('usa 24 tentativas e atrasos de vídeo por padrão', async () => {
    const fetch = vi.fn().mockResolvedValue(null)
    const promise = waitForRegistration({ fetch, isReady: Boolean })
    await vi.advanceTimersByTimeAsync(282_000)
    await promise
    expect(fetch).toHaveBeenCalledTimes(24)
  })
})
