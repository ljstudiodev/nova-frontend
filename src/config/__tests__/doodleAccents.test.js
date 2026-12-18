import { describe, it, expect } from 'vitest'
import { readFileSync, existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { DOODLE_ACCENTS } from '@/config/doodleAccents'

const publicFile = (path) => resolve(process.cwd(), 'public', path.replace(/^\//, ''))

describe('DOODLE_ACCENTS', () => {
  const entries = Object.entries(DOODLE_ACCENTS)

  it('lista as ilustrações vermelhas do carrossel', () => {
    expect(entries.length).toBeGreaterThanOrEqual(4)
  })

  it.each(entries)('%s existe em public/', (path) => {
    expect(existsSync(publicFile(path))).toBe(true)
  })

  it.each(entries)('%s contém a cor de destaque que será trocada', (path, accents) => {
    const svg = readFileSync(publicFile(path), 'utf8').toLowerCase()
    for (const { from } of accents) {
      expect(svg).toContain(from.toLowerCase())
    }
  })

  it.each(entries)('%s usa cores hex válidas e escurecimento entre 0 e 100', (path, accents) => {
    for (const { from, darken } of accents) {
      expect(from).toMatch(/^#[0-9a-f]{6}$/i)
      expect(darken).toBeGreaterThanOrEqual(0)
      expect(darken).toBeLessThan(100)
    }
  })
})
