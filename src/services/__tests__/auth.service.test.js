import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

vi.mock('@/lib/axios', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    delete: vi.fn(),
  },
}))

vi.mock('@/lib/logger', () => ({ default: { error: vi.fn() } }))

vi.mock('jwt-decode', () => ({
  jwtDecode: vi.fn(),
}))

import api from '@/lib/axios'
import { jwtDecode } from 'jwt-decode'
import authService from '@/services/auth.service'

beforeEach(() => {
  vi.clearAllMocks()
  localStorage.clear()
})

// ─── login ────────────────────────────────────────────────────────────────────

describe('login', () => {
  const credentials = { email: 'a@b.com', password: '123' }
  const token = 'tok.en.here'
  const decoded = { sub: 42, name: 'Alice', email: 'a@b.com', role: 'student' }

  it('chama POST /login com email e password', async () => {
    jwtDecode.mockReturnValue(decoded)
    api.post.mockResolvedValue({ data: { access_token: token, expires_in: 3600 } })
    await authService.login(credentials)
    expect(api.post).toHaveBeenCalledWith('/login', { email: 'a@b.com', password: '123' })
  })

  it('persiste auth_token e token_expiry no localStorage', async () => {
    jwtDecode.mockReturnValue(decoded)
    api.post.mockResolvedValue({ data: { access_token: token, expires_in: 7200 } })
    const before = Date.now()
    await authService.login(credentials)
    expect(localStorage.getItem('auth_token')).toBe(token)
    const expiry = parseInt(localStorage.getItem('token_expiry'))
    expect(expiry).toBeGreaterThanOrEqual(before + 7200 * 1000)
  })

  it('persiste user e role derivados do JWT no localStorage', async () => {
    jwtDecode.mockReturnValue(decoded)
    api.post.mockResolvedValue({ data: { access_token: token } })
    await authService.login(credentials)
    const user = JSON.parse(localStorage.getItem('user'))
    expect(user).toEqual({ id: 42, name: 'Alice', email: 'a@b.com', role: 'student', tenant_id: null })
    expect(localStorage.getItem('role')).toBe('student')
  })

  it('usa user_id da resposta quando disponível', async () => {
    jwtDecode.mockReturnValue(decoded)
    api.post.mockResolvedValue({ data: { access_token: token, user_id: 99 } })
    await authService.login(credentials)
    const user = JSON.parse(localStorage.getItem('user'))
    expect(user.id).toBe(99)
  })

  it('persiste has_preferences quando presente na resposta', async () => {
    jwtDecode.mockReturnValue(decoded)
    api.post.mockResolvedValue({ data: { access_token: token, has_preferences: true } })
    await authService.login(credentials)
    expect(localStorage.getItem('has_preferences')).toBe('true')
  })

  it('aceita resposta aninhada em response.data.data', async () => {
    jwtDecode.mockReturnValue(decoded)
    api.post.mockResolvedValue({ data: { data: { access_token: token } } })
    await authService.login(credentials)
    expect(localStorage.getItem('auth_token')).toBe(token)
  })

  it('retorna responseData em caso de sucesso', async () => {
    jwtDecode.mockReturnValue(decoded)
    api.post.mockResolvedValue({ data: { access_token: token, custom: 'x' } })
    const result = await authService.login(credentials)
    expect(result.access_token).toBe(token)
    expect(result.custom).toBe('x')
  })

  it('lança erro formatado em caso de falha da API', async () => {
    api.post.mockRejectedValue({ response: { status: 422, data: { message: 'invalid' } } })
    await expect(authService.login(credentials)).rejects.toMatchObject({ status: 422, message: 'invalid' })
  })

  it('lança erro com status 0 quando não há response', async () => {
    api.post.mockRejectedValue(new Error('network'))
    await expect(authService.login(credentials)).rejects.toMatchObject({ status: 0 })
  })
})

// ─── register ─────────────────────────────────────────────────────────────────

describe('register', () => {
  it('chama POST /register com os campos corretos', async () => {
    api.post.mockResolvedValue({ data: { id: 1 } })
    const userData = { name: 'Bob', email: 'b@b.com', password: '123', user_doc: 'doc', phone: '11', role: 'trainer' }
    await authService.register(userData)
    expect(api.post).toHaveBeenCalledWith('/register', {
      name: 'Bob', email: 'b@b.com', password: '123', user_doc: 'doc', phone: '11', role: 'trainer',
    })
  })

  it('usa role padrão "student" quando não informada', async () => {
    api.post.mockResolvedValue({ data: {} })
    await authService.register({ name: 'X', email: 'x@x.com', password: '1' })
    expect(api.post).toHaveBeenCalledWith('/register', expect.objectContaining({ role: 'student' }))
  })

  it('lança erro formatado em caso de falha', async () => {
    api.post.mockRejectedValue({ response: { status: 409, data: { message: 'exists' } } })
    await expect(authService.register({})).rejects.toMatchObject({ status: 409, message: 'exists' })
  })
})

// ─── logout ───────────────────────────────────────────────────────────────────

describe('logout', () => {
  it('chama POST /logout quando há token', async () => {
    localStorage.setItem('auth_token', 'tok')
    api.post.mockResolvedValue({})
    await authService.logout()
    expect(api.post).toHaveBeenCalledWith('/logout')
  })

  it('não chama POST /logout quando não há token', async () => {
    await authService.logout()
    expect(api.post).not.toHaveBeenCalled()
  })

  it('limpa todos os dados de auth mesmo quando /logout falha', async () => {
    localStorage.setItem('auth_token', 'tok')
    localStorage.setItem('user', '{}')
    api.post.mockRejectedValue(new Error('network'))
    await authService.logout()
    expect(localStorage.getItem('auth_token')).toBeNull()
    expect(localStorage.getItem('user')).toBeNull()
  })
})

// ─── forgotPassword ───────────────────────────────────────────────────────────

describe('forgotPassword', () => {
  it('chama POST /forgot-password só com o e-mail e devolve a mensagem do backend', async () => {
    api.post.mockResolvedValue({ data: { message: 'If the email is registered, we will send a link.' } })
    const result = await authService.forgotPassword('ana@example.com')
    expect(api.post).toHaveBeenCalledWith('/forgot-password', { email: 'ana@example.com' })
    expect(result.message).toContain('link')
  })

  it('propaga o erro do axios (422 e-mail inválido, 429 muitas tentativas)', async () => {
    const error = { response: { status: 429 } }
    api.post.mockRejectedValue(error)
    await expect(authService.forgotPassword('ana@example.com')).rejects.toBe(error)
  })
})

// ─── resetPassword ────────────────────────────────────────────────────────────

describe('resetPassword', () => {
  const payload = { token: 'tok', email: 'ana@example.com', password: 'NovaSenha1', password_confirmation: 'NovaSenha1' }

  it('chama POST /reset-password com token, e-mail e senhas e devolve a mensagem', async () => {
    api.post.mockResolvedValue({ data: { message: 'Password reset successfully.' } })
    const result = await authService.resetPassword(payload)
    expect(api.post).toHaveBeenCalledWith('/reset-password', payload)
    expect(result.message).toBe('Password reset successfully.')
  })

  it('só envia os quatro campos do contrato, ignorando extras', async () => {
    api.post.mockResolvedValue({ data: {} })
    await authService.resetPassword({ ...payload, extra: 'x' })
    expect(api.post.mock.calls[0][1]).toEqual(payload)
  })

  it('422 vira { status, message } com a mensagem do backend', async () => {
    api.post.mockRejectedValue({ response: { status: 422, data: { message: 'Invalid or expired token.' } } })
    await expect(authService.resetPassword(payload)).rejects.toEqual({ status: 422, message: 'Invalid or expired token.' })
  })

  it('erro sem resposta do servidor vira status 0 com a mensagem do erro', async () => {
    api.post.mockRejectedValue(new Error('network'))
    await expect(authService.resetPassword(payload)).rejects.toEqual({ status: 0, message: 'network' })
  })
})

// ─── refreshToken ─────────────────────────────────────────────────────────────

describe('refreshToken', () => {
  it('persiste novo token e retorna-o', async () => {
    api.post.mockResolvedValue({ data: { access_token: 'new.tok', expires_in: 1800 } })
    const tok = await authService.refreshToken()
    expect(tok).toBe('new.tok')
    expect(localStorage.getItem('auth_token')).toBe('new.tok')
  })

  it('lê o token no formato embrulhado { data: { access_token } } (resposta atual do backend)', async () => {
    api.post.mockResolvedValue({ data: { data: { access_token: 'wrapped.tok', expires_in: 1200 } } })
    const tok = await authService.refreshToken()
    expect(tok).toBe('wrapped.tok')
    expect(localStorage.getItem('auth_token')).toBe('wrapped.tok')
    const expiry = Number(localStorage.getItem('token_expiry'))
    expect(expiry).toBeGreaterThan(Date.now() + 1100 * 1000)
    expect(expiry).toBeLessThan(Date.now() + 1300 * 1000)
  })

  it('lança erro quando resposta não tem access_token', async () => {
    api.post.mockResolvedValue({ data: {} })
    await expect(authService.refreshToken()).rejects.toThrow('No access token')
  })
})

// ─── isTokenExpired / getTimeUntilExpiry ──────────────────────────────────────

describe('isTokenExpired', () => {
  it('retorna true quando não há token_expiry', () => {
    expect(authService.isTokenExpired()).toBe(true)
  })

  it('retorna true quando expirou', () => {
    localStorage.setItem('token_expiry', (Date.now() - 1000).toString())
    expect(authService.isTokenExpired()).toBe(true)
  })

  it('retorna false quando ainda não expirou', () => {
    localStorage.setItem('token_expiry', (Date.now() + 60000).toString())
    expect(authService.isTokenExpired()).toBe(false)
  })
})

describe('getTimeUntilExpiry', () => {
  it('retorna 0 quando não há token_expiry', () => {
    expect(authService.getTimeUntilExpiry()).toBe(0)
  })

  it('retorna 0 quando já expirou', () => {
    localStorage.setItem('token_expiry', (Date.now() - 5000).toString())
    expect(authService.getTimeUntilExpiry()).toBe(0)
  })

  it('retorna valor positivo quando não expirou', () => {
    localStorage.setItem('token_expiry', (Date.now() + 30000).toString())
    expect(authService.getTimeUntilExpiry()).toBeGreaterThan(0)
  })
})

// ─── clearAuthData ────────────────────────────────────────────────────────────

describe('clearAuthData', () => {
  it('remove todas as 6 chaves do localStorage', () => {
    const keys = ['auth_token', 'user', 'role', 'token_expiry', 'last_activity', 'has_preferences']
    keys.forEach((k) => localStorage.setItem(k, 'x'))
    authService.clearAuthData()
    keys.forEach((k) => expect(localStorage.getItem(k)).toBeNull())
  })
})

// ─── hasPreferences / setHasPreferences ──────────────────────────────────────

describe('hasPreferences', () => {
  it('retorna true quando localStorage tem "true"', () => {
    localStorage.setItem('has_preferences', 'true')
    expect(authService.hasPreferences()).toBe(true)
  })

  it('retorna false quando ausente ou outro valor', () => {
    expect(authService.hasPreferences()).toBe(false)
    localStorage.setItem('has_preferences', 'false')
    expect(authService.hasPreferences()).toBe(false)
  })
})

describe('setHasPreferences', () => {
  it('persiste o valor como string', () => {
    authService.setHasPreferences(true)
    expect(localStorage.getItem('has_preferences')).toBe('true')
    authService.setHasPreferences(false)
    expect(localStorage.getItem('has_preferences')).toBe('false')
  })
})

// ─── isAuthenticated ──────────────────────────────────────────────────────────

describe('isAuthenticated', () => {
  it('retorna false quando não há token', () => {
    expect(authService.isAuthenticated()).toBe(false)
  })

  it('retorna false e limpa dados quando token expirado', () => {
    localStorage.setItem('auth_token', 'tok')
    localStorage.setItem('token_expiry', (Date.now() - 1000).toString())
    localStorage.setItem('user', '{}')
    expect(authService.isAuthenticated()).toBe(false)
    expect(localStorage.getItem('user')).toBeNull()
  })

  it('retorna true quando token válido', () => {
    localStorage.setItem('auth_token', 'tok')
    localStorage.setItem('token_expiry', (Date.now() + 60000).toString())
    expect(authService.isAuthenticated()).toBe(true)
  })
})

// ─── getToken / getUser / getRole ─────────────────────────────────────────────

describe('getToken', () => {
  it('retorna null quando ausente', () => {
    expect(authService.getToken()).toBeNull()
  })

  it('retorna o token armazenado', () => {
    localStorage.setItem('auth_token', 'my-token')
    expect(authService.getToken()).toBe('my-token')
  })
})

describe('getUser', () => {
  it('retorna null quando ausente', () => {
    expect(authService.getUser()).toBeNull()
  })

  it('retorna o objeto parseado', () => {
    localStorage.setItem('user', JSON.stringify({ id: 1, name: 'Alice' }))
    expect(authService.getUser()).toEqual({ id: 1, name: 'Alice' })
  })

  it('retorna null quando JSON inválido', () => {
    localStorage.setItem('user', 'not-json')
    expect(authService.getUser()).toBeNull()
  })
})

describe('getRole', () => {
  it('retorna a role do localStorage diretamente', () => {
    localStorage.setItem('role', 'admin')
    expect(authService.getRole()).toBe('admin')
  })

  it('faz fallback para user.role quando "role" ausente', () => {
    localStorage.setItem('user', JSON.stringify({ id: 1, role: 'trainer' }))
    expect(authService.getRole()).toBe('trainer')
  })

  it('retorna null quando nem role nem user estão presentes', () => {
    expect(authService.getRole()).toBeNull()
  })
})

// ─── verifyEmail ──────────────────────────────────────────────────────────────

describe('verifyEmail', () => {
  const link = { id: '7', hash: 'abc123', expires: '1767225600', signature: 'sig==' }

  it('chama GET /email/verify/{id}/{hash} com expires e signature e devolve a resposta', async () => {
    api.get.mockResolvedValue({ data: { message: 'Email verified successfully.' } })

    await expect(authService.verifyEmail(link)).resolves.toEqual({ message: 'Email verified successfully.' })

    expect(api.get).toHaveBeenCalledWith('/email/verify/7/abc123', {
      params: { expires: '1767225600', signature: 'sig==' },
    })
  })

  it('envia expires antes de signature (a ordem da query faz parte da assinatura)', async () => {
    api.get.mockResolvedValue({ data: {} })
    await authService.verifyEmail(link)
    const { params } = api.get.mock.calls[0][1]
    expect(Object.keys(params)).toEqual(['expires', 'signature'])
  })

  it.each([403, 404, 500])('erro HTTP %i vira { status, message } com a mensagem da API', async (status) => {
    api.get.mockRejectedValue({ response: { status, data: { message: 'Mensagem da API' } }, message: 'axios' })
    await expect(authService.verifyEmail(link)).rejects.toEqual({ status, message: 'Mensagem da API' })
  })

  it('erro sem corpo usa a mensagem do axios', async () => {
    api.get.mockRejectedValue({ response: { status: 403 }, message: 'Request failed with status code 403' })
    await expect(authService.verifyEmail(link)).rejects.toEqual({
      status: 403,
      message: 'Request failed with status code 403',
    })
  })

  it('sem resposta do servidor (rede) o status é 0', async () => {
    api.get.mockRejectedValue(new Error('Network Error'))
    await expect(authService.verifyEmail(link)).rejects.toEqual({ status: 0, message: 'Network Error' })
  })
})
