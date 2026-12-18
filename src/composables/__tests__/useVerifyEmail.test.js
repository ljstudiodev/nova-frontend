import { describe, it, expect, vi, beforeEach } from 'vitest'
import { useVerifyEmail } from '@/composables/useVerifyEmail'

vi.mock('@/services/auth.service', () => ({
  default: { verifyEmail: vi.fn() },
}))
import authService from '@/services/auth.service'

const validQuery = { id: '7', hash: 'abc123', expires: '1767225600', signature: 'sig==' }

function make({ query = validQuery, isAuthenticated = false } = {}) {
  const router = { push: vi.fn() }
  const authStore = { isAuthenticated }
  const composable = useVerifyEmail({ route: { query }, router, authStore })
  return { ...composable, router }
}

beforeEach(() => vi.clearAllMocks())

describe('useVerifyEmail — estado inicial', () => {
  it('começa em verifying, sem erro', () => {
    const { status, errorKind, errorKey } = make()
    expect(status.value).toBe('verifying')
    expect(errorKind.value).toBeNull()
    expect(errorKey.value).toBe('')
  })
})

describe('useVerifyEmail — verify', () => {
  it('sucesso: chama o service com id, hash, expires e signature e vai pra success', async () => {
    authService.verifyEmail.mockResolvedValue({})
    const c = make()

    const ok = await c.verify()

    expect(ok).toBe(true)
    expect(authService.verifyEmail).toHaveBeenCalledWith(validQuery)
    expect(c.status.value).toBe('success')
    expect(c.errorKind.value).toBeNull()
  })

  it.each(['id', 'hash', 'expires', 'signature'])('sem %s na query: erro "missing" sem chamar o service', async (field) => {
    const query = { ...validQuery }
    delete query[field]
    const c = make({ query })

    const ok = await c.verify()

    expect(ok).toBe(false)
    expect(authService.verifyEmail).not.toHaveBeenCalled()
    expect(c.status.value).toBe('error')
    expect(c.errorKind.value).toBe('missing')
    expect(c.errorKey.value).toBe('verify_email.error_missing')
  })

  it.each([403, 404, 422])('%i: link inválido ou vencido', async (status) => {
    authService.verifyEmail.mockRejectedValue({ status })
    const c = make()

    expect(await c.verify()).toBe(false)
    expect(c.status.value).toBe('error')
    expect(c.errorKind.value).toBe('invalid')
    expect(c.errorKey.value).toBe('verify_email.error_invalid')
  })

  it('410: link expirado', async () => {
    authService.verifyEmail.mockRejectedValue({ status: 410 })
    const c = make()

    await c.verify()
    expect(c.errorKind.value).toBe('expired')
  })

  it('qualquer outro erro: mensagem genérica', async () => {
    authService.verifyEmail.mockRejectedValue({ status: 500 })
    const c = make()

    await c.verify()
    expect(c.errorKind.value).toBe('generic')
  })

  it('sem resposta do servidor também cai na mensagem genérica', async () => {
    authService.verifyEmail.mockRejectedValue(undefined)
    const c = make()

    await c.verify()
    expect(c.errorKind.value).toBe('generic')
  })

  it('volta pra verifying e limpa o erro ao verificar de novo', async () => {
    authService.verifyEmail.mockRejectedValueOnce({ status: 403 }).mockResolvedValueOnce({})
    const c = make()

    await c.verify()
    expect(c.status.value).toBe('error')

    const second = c.verify()
    expect(c.status.value).toBe('verifying')
    expect(c.errorKind.value).toBeNull()
    await second
    expect(c.status.value).toBe('success')
  })
})

describe('useVerifyEmail — navegação', () => {
  it('usuário deslogado continua pro login', () => {
    const c = make({ isAuthenticated: false })
    expect(c.continueLabelKey.value).toBe('verify_email.go_to_login')
    c.continueFlow()
    expect(c.router.push).toHaveBeenCalledWith({ name: 'login' })
  })

  it('usuário logado continua pra home', () => {
    const c = make({ isAuthenticated: true })
    expect(c.continueLabelKey.value).toBe('verify_email.go_to_home')
    c.continueFlow()
    expect(c.router.push).toHaveBeenCalledWith({ name: 'home' })
  })

  it('goToLogin sempre leva pro login', () => {
    const c = make({ isAuthenticated: true })
    c.goToLogin()
    expect(c.router.push).toHaveBeenCalledWith({ name: 'login' })
  })
})
