import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { isBlobSubject, hasAuthToken } from '@/lib/blobSubject'

describe('isBlobSubject', () => {
  it('reconhece o subject gravado pelo webhook do Azure', () => {
    expect(
      isBlobSubject('/blobServices/default/containers/nova/blobs/entities/7/logo_2026-01-01-10-00-00.png'),
    ).toBe(true)
  })

  it('não considera URL completa, caminho antigo, data URL ou vazio', () => {
    expect(isBlobSubject('https://acc.blob.core.windows.net/c/blobs/x.png')).toBe(false)
    expect(isBlobSubject('HTTP://acc.example.com/blobs/x.png')).toBe(false)
    expect(isBlobSubject('/storage/logos/a.png')).toBe(false)
    expect(isBlobSubject('data:image/png;base64,AAA')).toBe(false)
    expect(isBlobSubject('')).toBe(false)
    expect(isBlobSubject(null)).toBe(false)
    expect(isBlobSubject(undefined)).toBe(false)
  })
})

describe('hasAuthToken', () => {
  beforeEach(() => localStorage.removeItem('auth_token'))
  afterEach(() => {
    localStorage.removeItem('auth_token')
    vi.restoreAllMocks()
  })

  it('verdadeiro só com token gravado', () => {
    expect(hasAuthToken()).toBe(false)
    localStorage.setItem('auth_token', 'abc')
    expect(hasAuthToken()).toBe(true)
  })

  it('falso quando o localStorage não está disponível', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementationOnce(() => {
      throw new Error('SecurityError')
    })
    expect(hasAuthToken()).toBe(false)
  })
})
