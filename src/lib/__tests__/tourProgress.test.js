import { describe, it, expect, vi, beforeEach } from 'vitest'
import { scheduleTour, isTourPending, completeTour } from '@/lib/tourProgress'

beforeEach(() => {
  localStorage.clear()
  vi.restoreAllMocks()
})

describe('scheduleTour / isTourPending', () => {
  it('nada agendado por padrão', () => {
    expect(isTourPending(1)).toBe(false)
  })

  it('agenda o tutorial para o usuário', () => {
    scheduleTour(1)
    expect(isTourPending(1)).toBe(true)
  })

  it('o agendamento é por usuário', () => {
    scheduleTour(1)
    expect(isTourPending(2)).toBe(false)
  })

  it('não reagenda um tutorial que já foi concluído', () => {
    completeTour(1)
    scheduleTour(1)
    expect(isTourPending(1)).toBe(false)
  })

  it('agendar duas vezes mantém pendente', () => {
    scheduleTour(1)
    scheduleTour(1)
    expect(isTourPending(1)).toBe(true)
  })

  it('ignora usuário ausente', () => {
    scheduleTour(null)
    scheduleTour(undefined)
    expect(isTourPending(null)).toBe(false)
    expect(localStorage.length).toBe(0)
  })
})

describe('completeTour', () => {
  it('conclui o tutorial e some da fila', () => {
    scheduleTour(1)
    completeTour(1)
    expect(isTourPending(1)).toBe(false)
  })

  it('ignora usuário ausente', () => {
    completeTour(null)
    expect(localStorage.length).toBe(0)
  })
})

describe('storage indisponível', () => {
  it('não lança ao ler nem ao gravar', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked')
    })
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('QuotaExceededError')
    })
    expect(() => scheduleTour(1)).not.toThrow()
    expect(() => completeTour(1)).not.toThrow()
    expect(isTourPending(1)).toBe(false)
  })
})
