import { describe, it, expect } from 'vitest'
import { recolorSvg, svgToDataUrl } from '@/lib/svgRecolor'

describe('recolorSvg', () => {
  it('troca a cor em todas as ocorrências', () => {
    const svg = '<path fill="#b91c1c"/><rect style="fill:#b91c1c"/>'
    expect(recolorSvg(svg, [{ from: '#b91c1c', to: '#0c4394' }])).toBe(
      '<path fill="#0c4394"/><rect style="fill:#0c4394"/>',
    )
  })

  it('ignora maiúsculas e minúsculas ao procurar', () => {
    expect(recolorSvg('<path fill="#B91C1C"/>', [{ from: '#b91c1c', to: '#112233' }])).toBe(
      '<path fill="#112233"/>',
    )
  })

  it('não mexe em outras cores', () => {
    const svg = '<path fill="#263238"/><path fill="#fff"/>'
    expect(recolorSvg(svg, [{ from: '#b91c1c', to: '#0c4394' }])).toBe(svg)
  })

  it('não troca uma cor que é só o começo de outra maior', () => {
    const svg = '<path fill="#b91c1caa"/>'
    expect(recolorSvg(svg, [{ from: '#b91c1c', to: '#0c4394' }])).toBe(svg)
  })

  it('aplica várias trocas de uma vez', () => {
    const svg = '<a fill="#b91c1c"/><b fill="#8e0000"/>'
    expect(
      recolorSvg(svg, [
        { from: '#b91c1c', to: '#111111' },
        { from: '#8e0000', to: '#222222' },
      ]),
    ).toBe('<a fill="#111111"/><b fill="#222222"/>')
  })

  it('devolve o texto igual quando não há trocas', () => {
    expect(recolorSvg('<svg/>', [])).toBe('<svg/>')
  })

  it('trata texto vazio ou nulo sem lançar', () => {
    expect(recolorSvg(null, [{ from: '#b91c1c', to: '#000000' }])).toBe('')
    expect(recolorSvg(undefined, [])).toBe('')
  })
})

describe('svgToDataUrl', () => {
  it('gera uma URL data: de SVG', () => {
    expect(svgToDataUrl('<svg/>')).toMatch(/^data:image\/svg\+xml;charset=utf-8,/)
  })

  it('codifica caracteres especiais para caber na URL', () => {
    const url = svgToDataUrl('<svg fill="#0c4394"/>')
    expect(url).not.toContain('#')
    expect(url).not.toContain('<')
    expect(decodeURIComponent(url.split(',')[1])).toBe('<svg fill="#0c4394"/>')
  })
})
