import { describe, it, expect } from 'vitest'
import { API_ERROR_STATUS_KEYS, getApiErrorMessageKey } from '@/lib/apiErrorMessages'

describe('getApiErrorMessageKey', () => {
  it.each(Object.entries(API_ERROR_STATUS_KEYS))('mapeia status %s para %s', (status, key) => {
    expect(getApiErrorMessageKey(Number(status))).toBe(key)
  })

  it('retorna a chave de conexão quando status é 0', () => {
    expect(getApiErrorMessageKey(0)).toBe('errors.api.no_connection')
  })

  it('retorna a chave genérica para um status não mapeado', () => {
    expect(getApiErrorMessageKey(418)).toBe('errors.api.unknown')
  })
})
