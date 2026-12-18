import { describe, it, expect } from 'vitest'
import config from '../../../tailwind.config.js'

const zinc = config.theme.extend.colors.zinc

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
const brightness = (hex) => rgb(hex).reduce((a, b) => a + b, 0) / 3

// Valores padrão do Tailwind que ficam em volta dos tons novos.
const DEFAULT = { 900: '#18181b', 800: '#27272a', 700: '#3f3f46', 600: '#52525b' }

describe('tailwind — tons intermediários de zinc para o modo escuro', () => {
  it('define 850, 750 e 650', () => {
    expect(Object.keys(zinc).sort()).toEqual(['650', '750', '850'])
  })

  it.each([
    ['850', '900', '800'],
    ['750', '800', '700'],
    ['650', '700', '600'],
  ])('zinc-%s fica entre o %s (mais escuro) e o %s (mais claro)', (shade, dark, light) => {
    const b = brightness(zinc[shade])
    expect(b).toBeGreaterThan(brightness(DEFAULT[dark]))
    expect(b).toBeLessThan(brightness(DEFAULT[light]))
  })

  it('850 e 650 dividem o salto ao meio', () => {
    const steps = [
      [DEFAULT[900], zinc[850], DEFAULT[800]],
      [DEFAULT[700], zinc[650], DEFAULT[600]],
    ]
    for (const [a, mid, b] of steps) {
      const up = brightness(mid) - brightness(a)
      const down = brightness(b) - brightness(mid)
      expect(Math.abs(up - down)).toBeLessThanOrEqual(1.5)
    }
  })

  it('o 750 fica mais perto do 800 que do 700, mas ainda distinguível do 800', () => {
    const up = brightness(zinc[750]) - brightness(DEFAULT[800])
    const down = brightness(DEFAULT[700]) - brightness(zinc[750])
    expect(up).toBeGreaterThanOrEqual(5)
    expect(up).toBeLessThan(down)
  })

  it('são cores hexadecimais válidas', () => {
    for (const hex of Object.values(zinc)) expect(hex).toMatch(/^#[0-9a-f]{6}$/i)
  })
})
