import { describe, it, expect } from 'vitest'
import { readTokenPayload } from '@/lib/tokenResponse'

describe('readTokenPayload', () => {
  it('lê o formato embrulhado { data: { access_token, expires_in } } (backend atual)', () => {
    expect(readTokenPayload({ data: { data: { access_token: 'tok', expires_in: 1800 } } })).toEqual({
      access_token: 'tok',
      expires_in: 1800,
    })
  })

  it('lê o formato antigo, com os campos na raiz', () => {
    expect(readTokenPayload({ data: { access_token: 'tok', expires_in: 900 } })).toEqual({
      access_token: 'tok',
      expires_in: 900,
    })
  })

  it('sem expires_in devolve nulo (quem chama escolhe o padrão)', () => {
    expect(readTokenPayload({ data: { data: { access_token: 'tok' } } })).toEqual({
      access_token: 'tok',
      expires_in: null,
    })
  })

  it('resposta sem token devolve nulo, sem lançar', () => {
    expect(readTokenPayload({ data: {} })).toEqual({ access_token: null, expires_in: null })
    expect(readTokenPayload({ data: { data: {} } })).toEqual({ access_token: null, expires_in: null })
    expect(readTokenPayload({ data: '' })).toEqual({ access_token: null, expires_in: null })
    expect(readTokenPayload({})).toEqual({ access_token: null, expires_in: null })
    expect(readTokenPayload(undefined)).toEqual({ access_token: null, expires_in: null })
  })

  it('o envelope tem prioridade sobre campos soltos na raiz', () => {
    expect(
      readTokenPayload({ data: { access_token: 'raiz', data: { access_token: 'envelope' } } }).access_token,
    ).toBe('envelope')
  })
})
