import { describe, it, expect, vi, afterEach } from 'vitest'
import { assessThumbnail, readImageSize, THUMBNAIL_MIN_WIDTH } from '@/lib/imageDimensions'

describe('assessThumbnail', () => {
  it('1280×720 (16:9) não gera aviso', () => {
    expect(assessThumbnail({ width: 1280, height: 720 })).toBe('')
  })

  it('1920×1080 também está ok', () => {
    expect(assessThumbnail({ width: 1920, height: 1080 })).toBe('')
  })

  it('quadrada avisa a proporção', () => {
    expect(assessThumbnail({ width: 800, height: 800 })).toBe('ratio')
  })

  it('vertical avisa a proporção', () => {
    expect(assessThumbnail({ width: 720, height: 1280 })).toBe('ratio')
  })

  it('4:3 avisa a proporção (fora da tolerância)', () => {
    expect(assessThumbnail({ width: 1200, height: 900 })).toBe('ratio')
  })

  it('proporção perto de 16:9 dentro da tolerância passa', () => {
    expect(assessThumbnail({ width: 1280, height: 700 })).toBe('')
  })

  it('16:9 mas pequena avisa a resolução', () => {
    expect(assessThumbnail({ width: 320, height: 180 })).toBe('small')
    expect(assessThumbnail({ width: THUMBNAIL_MIN_WIDTH - 16, height: 351 })).toBe('small')
  })

  it('a proporção tem prioridade sobre a resolução', () => {
    expect(assessThumbnail({ width: 100, height: 100 })).toBe('ratio')
  })

  it('sem medidas válidas não avisa', () => {
    expect(assessThumbnail(null)).toBe('')
    expect(assessThumbnail({ width: 0, height: 0 })).toBe('')
    expect(assessThumbnail({})).toBe('')
  })
})

describe('readImageSize', () => {
  const RealImage = globalThis.Image
  afterEach(() => {
    globalThis.Image = RealImage
    vi.unstubAllGlobals()
  })

  it('resolve com as medidas quando a imagem carrega', async () => {
    globalThis.Image = class {
      set src(_v) {
        this.naturalWidth = 1280
        this.naturalHeight = 720
        queueMicrotask(() => this.onload())
      }
    }
    expect(await readImageSize('data:image/png;base64,xx')).toEqual({ width: 1280, height: 720 })
  })

  it('resolve null quando a imagem falha', async () => {
    globalThis.Image = class {
      set src(_v) {
        queueMicrotask(() => this.onerror())
      }
    }
    expect(await readImageSize('data:image/png;base64,xx')).toBeNull()
  })

  it('resolve null sem origem', async () => {
    expect(await readImageSize('')).toBeNull()
  })

  it('resolve null quando não há Image no ambiente', async () => {
    vi.stubGlobal('Image', undefined)
    expect(await readImageSize('data:x')).toBeNull()
  })
})
