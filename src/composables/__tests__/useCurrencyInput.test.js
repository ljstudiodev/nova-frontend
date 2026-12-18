import { describe, it, expect, beforeEach } from 'vitest'
import { useCurrencyInput } from '@/composables/useCurrencyInput'

function makeInputEvent(value) {
  const input = { value }
  return { target: input }
}

describe('useCurrencyInput', () => {
  let composable

  beforeEach(() => {
    composable = useCurrencyInput(0)
  })

  // ─── Estado inicial ────────────────────────────────────────────────────────

  it('inicia numericValue em 0 quando initialValue não informado', () => {
    expect(composable.numericValue.value).toBe(0)
  })

  it('aplica initialValue ao inicializar', () => {
    const { numericValue } = useCurrencyInput(99.9)
    expect(numericValue.value).toBe(99.9)
  })

  // ─── formatCurrency ────────────────────────────────────────────────────────

  it('formata número inteiro com duas casas decimais pt-BR', () => {
    expect(composable.formatCurrency(10)).toBe('10,00')
  })

  it('formata número com centavos', () => {
    expect(composable.formatCurrency(1234.56)).toBe('1.234,56')
  })

  it('formata zero como "0,00"', () => {
    expect(composable.formatCurrency(0)).toBe('0,00')
  })

  it('formata valor inválido como "0,00"', () => {
    expect(composable.formatCurrency(NaN)).toBe('0,00')
    expect(composable.formatCurrency(undefined)).toBe('0,00')
  })

  // ─── setValue ─────────────────────────────────────────────────────────────

  it('setValue atualiza numericValue', () => {
    composable.setValue(49.99)
    expect(composable.numericValue.value).toBe(49.99)
  })

  it('setValue com NaN define numericValue como 0', () => {
    composable.setValue(NaN)
    expect(composable.numericValue.value).toBe(0)
  })

  it('setValue com string numérica converte para número', () => {
    composable.setValue('25.5')
    expect(composable.numericValue.value).toBe(25.5)
  })

  // ─── reset ────────────────────────────────────────────────────────────────

  it('reset zera numericValue', () => {
    composable.setValue(100)
    composable.reset()
    expect(composable.numericValue.value).toBe(0)
  })

  // ─── getDisplayValue ──────────────────────────────────────────────────────

  it('getDisplayValue retorna string vazia quando valor é 0', () => {
    expect(composable.getDisplayValue()).toBe('')
  })

  it('getDisplayValue retorna valor formatado quando diferente de 0', () => {
    composable.setValue(1500)
    expect(composable.getDisplayValue()).toBe('1.500,00')
  })

  // ─── handleInput ──────────────────────────────────────────────────────────

  it('handleInput converte dígitos para valor em reais (ex: "150" → 1.50)', () => {
    const event = makeInputEvent('150')
    composable.handleInput(event)
    expect(composable.numericValue.value).toBe(1.5)
    expect(event.target.value).toBe('1,50')
  })

  it('handleInput com valor formatado "1.234,56" extrai 123456 dígitos → 1234.56', () => {
    const event = makeInputEvent('1.234,56')
    composable.handleInput(event)
    // unformatCurrency remove não-dígitos → "123456"; 123456 / 100 = 1234.56
    expect(composable.numericValue.value).toBeCloseTo(1234.56, 2)
  })

  it('handleInput limita a 8 dígitos', () => {
    const event = makeInputEvent('123456789')
    composable.handleInput(event)
    // 8 dígitos = 12345678 → 123456.78
    expect(composable.numericValue.value).toBeCloseTo(123456.78, 2)
  })

  it('handleInput com input vazio define numericValue como 0', () => {
    const event = makeInputEvent('')
    composable.handleInput(event)
    expect(composable.numericValue.value).toBe(0)
  })

  // ─── handleBlur ───────────────────────────────────────────────────────────

  it('handleBlur limpa o campo quando valor é 0', () => {
    const event = makeInputEvent('0,00')
    composable.handleBlur(event)
    expect(event.target.value).toBe('')
  })

  it('handleBlur formata o campo quando valor é maior que 0', () => {
    composable.setValue(42.5)
    const event = makeInputEvent('qualquer coisa')
    composable.handleBlur(event)
    expect(event.target.value).toBe('42,50')
  })
})
