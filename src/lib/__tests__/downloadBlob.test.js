import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { saveBlob, toFileName } from '@/lib/downloadBlob'

describe('saveBlob', () => {
  let clickSpy

  beforeEach(() => {
    URL.createObjectURL = vi.fn(() => 'blob:fake')
    URL.revokeObjectURL = vi.fn()
    clickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
  })

  afterEach(() => {
    clickSpy.mockRestore()
  })

  it('cria um link temporário com o nome do arquivo, clica e remove', () => {
    const blob = new Blob(['x'], { type: 'application/pdf' })
    saveBlob(blob, 'certificado.pdf')

    expect(URL.createObjectURL).toHaveBeenCalledWith(blob)
    expect(clickSpy).toHaveBeenCalledTimes(1)
    expect(document.querySelector('a[download]')).toBeNull()
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:fake')
  })

  it('usa o nome informado no atributo download', () => {
    let captured
    clickSpy.mockImplementation(function () {
      captured = { href: this.href, download: this.download }
    })
    saveBlob(new Blob(['x']), 'meu-arquivo.pdf')
    expect(captured).toEqual({ href: 'blob:fake', download: 'meu-arquivo.pdf' })
  })
})

describe('toFileName', () => {
  it('remove acentos, pontuação e espaços', () => {
    expect(toFileName('Curso de Vue 3: Avançado!')).toBe('curso-de-vue-3-avancado')
  })

  it('apara hífens nas pontas', () => {
    expect(toFileName('  --Olá, mundo--  ')).toBe('ola-mundo')
  })

  it('usa o fallback quando não sobra nada (ou entrada vazia)', () => {
    expect(toFileName('!!!', 'certificado')).toBe('certificado')
    expect(toFileName(null, 'certificado')).toBe('certificado')
    expect(toFileName(undefined)).toBe('arquivo')
  })
})
