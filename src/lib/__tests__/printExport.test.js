import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { printCurrentPage } from '@/lib/printExport'

beforeEach(() => {
  document.documentElement.classList.remove('dark')
  vi.spyOn(window, 'print').mockImplementation(() => {})
})

afterEach(() => {
  document.documentElement.classList.remove('dark')
  vi.restoreAllMocks()
})

describe('printCurrentPage — tema escuro ativo', () => {
  it('remove a classe dark do <html> antes de imprimir', () => {
    document.documentElement.classList.add('dark')
    printCurrentPage()
    expect(document.documentElement.classList.contains('dark')).toBe(false)
  })

  it('chama window.print()', () => {
    document.documentElement.classList.add('dark')
    printCurrentPage()
    expect(window.print).toHaveBeenCalledTimes(1)
  })

  it('restaura a classe dark quando o evento afterprint dispara', () => {
    document.documentElement.classList.add('dark')
    printCurrentPage()
    expect(document.documentElement.classList.contains('dark')).toBe(false)

    window.dispatchEvent(new Event('afterprint'))
    expect(document.documentElement.classList.contains('dark')).toBe(true)
  })

  it('não deixa o listener de afterprint acumulando entre chamadas (remove após restaurar)', () => {
    document.documentElement.classList.add('dark')
    printCurrentPage()
    window.dispatchEvent(new Event('afterprint'))

    // Uma segunda rodada de afterprint (sem um novo printCurrentPage) não
    // deve re-adicionar/mexer na classe outra vez — o listener já foi
    // removido depois de restaurar.
    document.documentElement.classList.remove('dark')
    window.dispatchEvent(new Event('afterprint'))
    expect(document.documentElement.classList.contains('dark')).toBe(false)
  })
})

describe('printCurrentPage — tema claro ativo', () => {
  it('não mexe na classe dark (já ausente) e chama window.print()', () => {
    printCurrentPage()
    expect(document.documentElement.classList.contains('dark')).toBe(false)
    expect(window.print).toHaveBeenCalledTimes(1)
  })

  it('não adiciona a classe dark ao disparar afterprint (nunca esteve escuro)', () => {
    printCurrentPage()
    window.dispatchEvent(new Event('afterprint'))
    expect(document.documentElement.classList.contains('dark')).toBe(false)
  })
})
