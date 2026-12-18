import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import api from '@/lib/axios'

// Troca só o transporte do axios: os interceptors reais (src/lib/axios.js) continuam rodando.
const originalAdapter = api.defaults.adapter

const respond = (config, status, data = {}, headers = {}) => {
  const response = { data, status, statusText: String(status), headers, config }
  if (status >= 200 && status < 300) return Promise.resolve(response)
  const error = new Error(`Request failed with status code ${status}`)
  error.config = config
  error.response = response
  return Promise.reject(error)
}

describe('axios — renovação do token em 401', () => {
  let calls

  beforeEach(() => {
    localStorage.clear()
    localStorage.setItem('auth_token', 'old.tok')
    calls = []
  })

  afterEach(() => {
    api.defaults.adapter = originalAdapter
    delete api.defaults.headers.common.Authorization
  })

  it('renova a sessão lendo o formato real { data: { access_token } } e refaz a requisição', async () => {
    let protectedHits = 0
    api.defaults.adapter = (config) => {
      calls.push({ url: config.url, auth: config.headers.Authorization })
      if (config.url === '/refresh') {
        return respond(config, 200, { data: { access_token: 'new.tok', expires_in: 1800 } })
      }
      protectedHits += 1
      return protectedHits === 1 ? respond(config, 401) : respond(config, 200, { ok: true })
    }
    const onTokenUpdated = vi.fn()
    window.addEventListener('token-updated', onTokenUpdated)

    const response = await api.get('/courses/list')

    window.removeEventListener('token-updated', onTokenUpdated)
    expect(response.data.ok).toBe(true)
    expect(localStorage.getItem('auth_token')).toBe('new.tok')
    expect(Number(localStorage.getItem('token_expiry'))).toBeGreaterThan(Date.now() + 1700 * 1000)
    expect(calls.map((c) => c.url)).toEqual(['/courses/list', '/refresh', '/courses/list'])
    expect(calls[2].auth).toBe('Bearer new.tok')
    expect(onTokenUpdated).toHaveBeenCalledTimes(1)
  })

  it('renova também quando o refresh vem no formato antigo, com o token na raiz', async () => {
    let protectedHits = 0
    api.defaults.adapter = (config) => {
      if (config.url === '/refresh') return respond(config, 200, { access_token: 'flat.tok' })
      protectedHits += 1
      return protectedHits === 1 ? respond(config, 401) : respond(config, 200, { ok: true })
    }

    await api.get('/users/1')

    expect(localStorage.getItem('auth_token')).toBe('flat.tok')
  })

  it('usa 3600s de validade quando o refresh não informa expires_in', async () => {
    let protectedHits = 0
    api.defaults.adapter = (config) => {
      if (config.url === '/refresh') return respond(config, 200, { data: { access_token: 'new.tok' } })
      protectedHits += 1
      return protectedHits === 1 ? respond(config, 401) : respond(config, 200, {})
    }

    await api.get('/users/1')

    expect(Number(localStorage.getItem('token_expiry'))).toBeGreaterThan(Date.now() + 3500 * 1000)
  })

  it('refresh sem token na resposta limpa a sessão e rejeita', async () => {
    api.defaults.adapter = (config) =>
      config.url === '/refresh' ? respond(config, 200, { data: {} }) : respond(config, 401)
    const originalLocation = window.location
    Object.defineProperty(window, 'location', {
      configurable: true,
      value: { pathname: '/login', search: '', href: '' },
    })

    await expect(api.get('/users/1')).rejects.toThrow('No access token')

    Object.defineProperty(window, 'location', { configurable: true, value: originalLocation })
    expect(localStorage.getItem('auth_token')).toBeNull()
  })

  it('várias requisições em 401 ao mesmo tempo disparam um único /refresh', async () => {
    const hits = {}
    api.defaults.adapter = (config) => {
      if (config.url === '/refresh') {
        hits.refresh = (hits.refresh || 0) + 1
        return respond(config, 200, { data: { access_token: 'new.tok', expires_in: 1800 } })
      }
      hits[config.url] = (hits[config.url] || 0) + 1
      return hits[config.url] === 1 ? respond(config, 401) : respond(config, 200, {})
    }

    await Promise.all([api.get('/a'), api.get('/b')])

    expect(hits.refresh).toBe(1)
  })
})
