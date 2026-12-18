import { describe, it, expect } from 'vitest'
import { formIcons } from '@/config/formIcons'

describe('formIcons', () => {
  it('exporta caminhos SVG não vazios para cada ícone', () => {
    const entries = Object.entries(formIcons)
    expect(entries.length).toBeGreaterThan(0)
    for (const [, path] of entries) {
      expect(typeof path).toBe('string')
      expect(path.length).toBeGreaterThan(0)
      expect(path.startsWith('M')).toBe(true)
    }
  })
})
