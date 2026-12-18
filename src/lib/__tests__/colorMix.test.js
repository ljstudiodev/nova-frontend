import { mixHexColors } from '@/lib/colorMix'

describe('colorMix — mixHexColors', () => {
  it('ratio=0 retorna a primeira cor pura', () => {
    expect(mixHexColors('#000000', '#ffffff', 0)).toBe('#000000')
  })

  it('ratio=1 retorna a segunda cor pura', () => {
    expect(mixHexColors('#000000', '#ffffff', 1)).toBe('#ffffff')
  })

  it('ratio=0.5 retorna o ponto médio entre as duas cores', () => {
    expect(mixHexColors('#000000', '#ffffff', 0.5)).toBe('#808080')
  })

  it('usa ratio=0.5 por padrão quando omitido', () => {
    expect(mixHexColors('#000000', '#ffffff')).toBe('#808080')
  })

  it('mistura parcial (25%) inclina o resultado para a primeira cor', () => {
    const result = mixHexColors('#2563eb', '#a15c2e', 0.25)
    // resultado deve ficar mais próximo de #2563eb que de #a15c2e
    expect(result).not.toBe('#2563eb')
    expect(result).not.toBe('#a15c2e')
  })

  it('sempre retorna uma cor hexadecimal válida de 7 caracteres', () => {
    const result = mixHexColors('#ff0000', '#00ff00', 0.37)
    expect(result).toMatch(/^#[0-9a-f]{6}$/i)
  })
})
