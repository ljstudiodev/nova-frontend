import { describe, it, expect } from 'vitest'
import { phoneDigits, formatPhone, isValidPhone } from '@/lib/phone'

describe('phoneDigits', () => {
  it('remove tudo o que não é dígito', () => {
    expect(phoneDigits('(11) 98888-7777')).toBe('11988887777')
    expect(phoneDigits('abc12-3x')).toBe('123')
  })

  it('trata null/undefined como vazio', () => {
    expect(phoneDigits(null)).toBe('')
    expect(phoneDigits(undefined)).toBe('')
  })
})

describe('formatPhone', () => {
  it('retorna vazio quando não há dígitos (letras são descartadas)', () => {
    expect(formatPhone('')).toBe('')
    expect(formatPhone('abc')).toBe('')
    expect(formatPhone(null)).toBe('')
  })

  it('aplica a máscara progressivamente', () => {
    expect(formatPhone('1')).toBe('(1')
    expect(formatPhone('11')).toBe('(11')
    expect(formatPhone('119')).toBe('(11) 9')
    expect(formatPhone('119888')).toBe('(11) 9888')
    expect(formatPhone('1198888')).toBe('(11) 9888-8')
  })

  it('formata fixo (10 dígitos) e celular (11 dígitos)', () => {
    expect(formatPhone('1133334444')).toBe('(11) 3333-4444')
    expect(formatPhone('11988887777')).toBe('(11) 98888-7777')
  })

  it('é idempotente sobre um valor já formatado', () => {
    expect(formatPhone('(11) 98888-7777')).toBe('(11) 98888-7777')
  })

  it('misturando letras, mantém só os números', () => {
    expect(formatPhone('1a1b9c8888d7777')).toBe('(11) 98888-7777')
  })

  it('acima de 11 dígitos mostra só os dígitos, limitado a 20', () => {
    expect(formatPhone('5511988887777')).toBe('5511988887777')
    expect(formatPhone('1'.repeat(30))).toBe('1'.repeat(20))
  })
})

describe('isValidPhone', () => {
  it('vazio é válido (opcional)', () => {
    expect(isValidPhone('')).toBe(true)
    expect(isValidPhone(null)).toBe(true)
  })

  it('exige entre 8 e 20 dígitos', () => {
    expect(isValidPhone('1234567')).toBe(false)
    expect(isValidPhone('12345678')).toBe(true)
    expect(isValidPhone('(11) 98888-7777')).toBe(true)
    expect(isValidPhone('1'.repeat(20))).toBe(true)
    expect(isValidPhone('1'.repeat(21))).toBe(false)
  })

  it('só letras contam como vazio (válido)', () => {
    expect(isValidPhone('abc')).toBe(true)
  })
})
