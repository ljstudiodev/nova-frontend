import {
  LEVELS,
  levelIconClasses,
  levelDotClasses,
  levelGradient,
  levelHexColor,
  blendBackgroundWithLevel,
} from '@/lib/achievementLevels'

describe('achievementLevels — LEVELS', () => {
  it('define os 4 níveis na ordem Bronze→Platina', () => {
    expect(LEVELS).toEqual(['BRONZE', 'SILVER', 'GOLD', 'PLATINUM'])
  })
})

describe('achievementLevels — levelIconClasses', () => {
  it.each(LEVELS)('retorna uma classe de cor de texto para %s', (level) => {
    expect(levelIconClasses(level)).toMatch(/text-/)
  })

  it('bronze usa a paleta orange (mais alaranjada/marrom), não amber/yellow', () => {
    expect(levelIconClasses('BRONZE')).toMatch(/orange/)
  })

  it('platina usa a paleta slate (mais fria/azulada), distinta da zinc de prata', () => {
    expect(levelIconClasses('PLATINUM')).toMatch(/slate/)
    expect(levelIconClasses('PLATINUM')).not.toBe(levelIconClasses('SILVER'))
  })

  it('cai para cor neutra em nível desconhecido', () => {
    expect(levelIconClasses('UNKNOWN')).toBe('text-zinc-400')
  })
})

describe('achievementLevels — levelDotClasses', () => {
  it.each(LEVELS)('retorna uma classe de fundo para o pip de %s', (level) => {
    expect(levelDotClasses(level)).toMatch(/bg-/)
  })

  it('platina usa um pip slate, distinto do pip zinc de prata', () => {
    expect(levelDotClasses('PLATINUM')).toMatch(/slate/)
    expect(levelDotClasses('PLATINUM')).not.toBe(levelDotClasses('SILVER'))
  })

  it('cai para cor neutra em nível desconhecido', () => {
    expect(levelDotClasses('UNKNOWN')).toBe('bg-zinc-400')
  })
})

describe('achievementLevels — levelGradient', () => {
  it.each(LEVELS)('retorna um gradiente CSS válido para %s', (level) => {
    expect(levelGradient(level)).toMatch(/^linear-gradient\(/)
  })

  it('os 4 níveis têm gradientes distintos entre si', () => {
    const gradients = LEVELS.map(levelGradient)
    expect(new Set(gradients).size).toBe(LEVELS.length)
  })

  it('retorna null para nível desconhecido ou vazio', () => {
    expect(levelGradient('UNKNOWN')).toBeNull()
    expect(levelGradient('')).toBeNull()
  })
})

describe('achievementLevels — levelHexColor', () => {
  it.each(LEVELS)('retorna uma cor hexadecimal válida para %s', (level) => {
    expect(levelHexColor(level)).toMatch(/^#[0-9a-f]{6}$/i)
  })

  it('os 4 níveis têm cores distintas entre si', () => {
    const colors = LEVELS.map(levelHexColor)
    expect(new Set(colors).size).toBe(LEVELS.length)
  })

  it('cai para uma cor neutra em nível desconhecido', () => {
    expect(levelHexColor('UNKNOWN')).toBe('#a1a1aa')
  })
})

describe('achievementLevels — blendBackgroundWithLevel', () => {
  it('mistura a cor de fundo com o tom do nível, sem retornar a cor pura', () => {
    const blended = blendBackgroundWithLevel('#2563eb', 'GOLD')
    expect(blended).not.toBe('#2563eb')
    expect(blended).toMatch(/^#[0-9a-f]{6}$/i)
  })

  it('os 4 níveis produzem tons diferentes para a mesma cor de fundo', () => {
    const results = LEVELS.map((level) => blendBackgroundWithLevel('#2563eb', level))
    expect(new Set(results).size).toBe(LEVELS.length)
  })

  it('retorna a cor original quando não há nível reconhecido', () => {
    expect(blendBackgroundWithLevel('#2563eb', 'UNKNOWN')).toBe('#2563eb')
    expect(blendBackgroundWithLevel('#2563eb', '')).toBe('#2563eb')
  })

  it('retorna o valor recebido (falsy) quando não há cor de fundo', () => {
    expect(blendBackgroundWithLevel('', 'GOLD')).toBe('')
    expect(blendBackgroundWithLevel(null, 'GOLD')).toBe(null)
  })
})
