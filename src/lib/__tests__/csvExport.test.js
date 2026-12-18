import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { rowsToCsv, sectionsToCsv, downloadTextFile } from '@/lib/csvExport'

describe('rowsToCsv', () => {
  it('junta header + linhas com vírgula e CRLF', () => {
    const csv = rowsToCsv(['Nome', 'Idade'], [['Ana', 30], ['Bia', 25]])
    expect(csv).toBe('Nome,Idade\r\nAna,30\r\nBia,25')
  })

  it('funciona com nenhuma linha (só o header)', () => {
    expect(rowsToCsv(['Nome', 'Idade'], [])).toBe('Nome,Idade')
  })

  it('trata null/undefined como campo vazio', () => {
    expect(rowsToCsv(['A', 'B'], [[null, undefined]])).toBe('A,B\r\n,')
  })

  it('coloca entre aspas um valor que contém vírgula', () => {
    expect(rowsToCsv(['Curso'], [['Vendas, Nível 1']])).toBe('Curso\r\n"Vendas, Nível 1"')
  })

  it('coloca entre aspas e dobra aspas internas', () => {
    expect(rowsToCsv(['Curso'], [['Curso "Avançado"']])).toBe('Curso\r\n"Curso ""Avançado"""')
  })

  it('coloca entre aspas um valor com quebra de linha', () => {
    expect(rowsToCsv(['Nota'], [['linha1\nlinha2']])).toBe('Nota\r\n"linha1\nlinha2"')
  })

  it('não coloca entre aspas um valor simples', () => {
    expect(rowsToCsv(['Total'], [[42]])).toBe('Total\r\n42')
  })
})

describe('sectionsToCsv', () => {
  it('concatena várias seções com um comentário "# heading" entre elas', () => {
    const csv = sectionsToCsv([
      { heading: 'Pessoas', headers: ['Métrica', 'Valor'], rows: [['Usuários', 12]] },
      { heading: 'Cursos', headers: ['Métrica', 'Valor'], rows: [['Total', 18]] },
    ])
    expect(csv).toBe(
      '# Pessoas\r\nMétrica,Valor\r\nUsuários,12\r\n\r\n# Cursos\r\nMétrica,Valor\r\nTotal,18',
    )
  })

  it('funciona com uma lista vazia de seções', () => {
    expect(sectionsToCsv([])).toBe('')
  })
})

describe('downloadTextFile', () => {
  let createObjectURLSpy
  let revokeObjectURLSpy
  let clickSpy
  let appendSpy
  let removeSpy

  beforeEach(() => {
    createObjectURLSpy = vi.fn(() => 'blob:http://localhost/mock-url')
    revokeObjectURLSpy = vi.fn()
    global.URL.createObjectURL = createObjectURLSpy
    global.URL.revokeObjectURL = revokeObjectURLSpy

    clickSpy = vi.fn()
    const realCreateElement = document.createElement.bind(document)
    vi.spyOn(document, 'createElement').mockImplementation((tag) => {
      const el = realCreateElement(tag)
      if (tag === 'a') el.click = clickSpy
      return el
    })
    appendSpy = vi.spyOn(document.body, 'appendChild')
    removeSpy = vi.spyOn(document.body, 'removeChild')
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('cria um Blob, um link temporário, dispara o clique e limpa tudo depois', () => {
    downloadTextFile('relatorio.csv', 'a,b\r\n1,2', 'text/csv;charset=utf-8;')

    expect(createObjectURLSpy).toHaveBeenCalledTimes(1)
    const [blobArg] = createObjectURLSpy.mock.calls[0]
    expect(blobArg.type).toBe('text/csv;charset=utf-8;')

    expect(appendSpy).toHaveBeenCalledTimes(1)
    const link = appendSpy.mock.calls[0][0]
    expect(link.href).toContain('blob:http://localhost/mock-url')
    expect(link.download).toBe('relatorio.csv')

    expect(clickSpy).toHaveBeenCalledTimes(1)
    expect(removeSpy).toHaveBeenCalledTimes(1)
    expect(revokeObjectURLSpy).toHaveBeenCalledWith('blob:http://localhost/mock-url')
  })

  it('usa text/csv como mimeType padrão quando não informado', () => {
    downloadTextFile('x.csv', 'a,b')
    const [blobArg] = createObjectURLSpy.mock.calls[0]
    expect(blobArg.type).toBe('text/csv;charset=utf-8;')
  })
})
