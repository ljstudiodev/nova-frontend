import { ACHIEVEMENT_BACKGROUND_PALETTE, DEFAULT_BACKGROUND_COLOR } from '@/lib/achievementColors'

describe('achievementColors — ACHIEVEMENT_BACKGROUND_PALETTE', () => {
  it('contém uma lista não vazia de cores hexadecimais válidas', () => {
    expect(ACHIEVEMENT_BACKGROUND_PALETTE.length).toBeGreaterThan(0)
    ACHIEVEMENT_BACKGROUND_PALETTE.forEach((color) => {
      expect(color).toMatch(/^#[0-9a-f]{6}$/i)
    })
  })

  it('não tem cores duplicadas', () => {
    const unique = new Set(ACHIEVEMENT_BACKGROUND_PALETTE)
    expect(unique.size).toBe(ACHIEVEMENT_BACKGROUND_PALETTE.length)
  })
})

describe('achievementColors — DEFAULT_BACKGROUND_COLOR', () => {
  it('é uma cor hexadecimal válida', () => {
    expect(DEFAULT_BACKGROUND_COLOR).toMatch(/^#[0-9a-f]{6}$/i)
  })
})
