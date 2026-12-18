import { describe, it, expect, vi, beforeEach } from 'vitest'
import { useResetPassword } from '@/composables/useResetPassword'

vi.mock('@/services/auth.service', () => ({
  default: { resetPassword: vi.fn() },
}))
import authService from '@/services/auth.service'

function make(query = { token: 'abc', email: 'aluno@test.com' }) {
  const router = { push: vi.fn() }
  const composable = useResetPassword({ route: { query }, router })
  return { ...composable, router }
}

const fill = (composable, password = 'senha1234', confirmation = password) => {
  composable.form.value.password = password
  composable.form.value.passwordConfirmation = confirmation
}

beforeEach(() => vi.clearAllMocks())

describe('useResetPassword — estado inicial', () => {
  it('formulário vazio, sem erros e sem sucesso', () => {
    const { form, errors, submitErrorKey, isSubmitting, isSuccess } = make()
    expect(form.value).toEqual({ password: '', passwordConfirmation: '' })
    expect(errors.value).toEqual({})
    expect(submitErrorKey.value).toBe('')
    expect(isSubmitting.value).toBe(false)
    expect(isSuccess.value).toBe(false)
  })

  it('o link é válido quando há token na query', () => {
    expect(make({ token: 'abc' }).hasValidLink.value).toBe(true)
  })

  it('o link é inválido sem token', () => {
    expect(make({}).hasValidLink.value).toBe(false)
  })
})

describe('useResetPassword — validação', () => {
  it('exige a nova senha', async () => {
    const c = make()
    const ok = await c.submit()
    expect(ok).toBe(false)
    expect(c.errors.value.password).toBe('reset_password.error_password_required')
    expect(authService.resetPassword).not.toHaveBeenCalled()
  })

  it('exige no mínimo 8 caracteres', async () => {
    const c = make()
    fill(c, 'curta12')
    await c.submit()
    expect(c.errors.value.password).toBe('auth.password_min_error')
    expect(authService.resetPassword).not.toHaveBeenCalled()
  })

  it('aceita exatamente 8 caracteres', async () => {
    authService.resetPassword.mockResolvedValue({})
    const c = make()
    fill(c, '12345678')
    expect(await c.submit()).toBe(true)
    expect(c.errors.value.password).toBeUndefined()
  })

  it('exige a confirmação igual à senha', async () => {
    const c = make()
    fill(c, 'senha1234', 'outra1234')
    await c.submit()
    expect(c.errors.value.passwordConfirmation).toBe('auth.passwords_not_match')
    expect(c.errors.value.password).toBeUndefined()
    expect(authService.resetPassword).not.toHaveBeenCalled()
  })

  it('limpa os erros antigos quando o formulário passa a ser válido', async () => {
    authService.resetPassword.mockResolvedValue({})
    const c = make()
    await c.submit()
    expect(c.errors.value.password).toBeTruthy()
    fill(c)
    await c.submit()
    expect(c.errors.value).toEqual({})
  })
})

describe('useResetPassword — envio', () => {
  it('sucesso: chama o service com token, e-mail e senhas e marca isSuccess', async () => {
    authService.resetPassword.mockResolvedValue({})
    const c = make()
    fill(c)

    const ok = await c.submit()

    expect(ok).toBe(true)
    expect(authService.resetPassword).toHaveBeenCalledWith({
      token: 'abc',
      email: 'aluno@test.com',
      password: 'senha1234',
      password_confirmation: 'senha1234',
    })
    expect(c.isSuccess.value).toBe(true)
    expect(c.submitErrorKey.value).toBe('')
    expect(c.isSubmitting.value).toBe(false)
  })

  it('e-mail ausente na query vai como string vazia', async () => {
    authService.resetPassword.mockResolvedValue({})
    const c = make({ token: 'abc' })
    fill(c)
    await c.submit()
    expect(authService.resetPassword.mock.calls[0][0].email).toBe('')
  })

  it('isSubmitting fica true enquanto a chamada está em andamento', async () => {
    let resolve
    authService.resetPassword.mockReturnValue(new Promise((r) => (resolve = r)))
    const c = make()
    fill(c)

    const pending = c.submit()
    expect(c.isSubmitting.value).toBe(true)
    resolve({})
    await pending
    expect(c.isSubmitting.value).toBe(false)
  })

  it('erro 422 (link expirado): expõe a mensagem de link expirado e não marca sucesso', async () => {
    authService.resetPassword.mockRejectedValue({ status: 422 })
    const c = make()
    fill(c)

    const ok = await c.submit()

    expect(ok).toBe(false)
    expect(c.submitErrorKey.value).toBe('reset_password.error_expired')
    expect(c.isSuccess.value).toBe(false)
    expect(c.isSubmitting.value).toBe(false)
  })

  it('outro erro: expõe a mensagem genérica', async () => {
    authService.resetPassword.mockRejectedValue(new Error('rede'))
    const c = make()
    fill(c)
    await c.submit()
    expect(c.submitErrorKey.value).toBe('reset_password.error_generic')
  })

  it('não chama o service quando o link não tem token', async () => {
    const c = make({})
    fill(c)
    expect(await c.submit()).toBe(false)
    expect(authService.resetPassword).not.toHaveBeenCalled()
  })

  it('limpa o erro de envio anterior ao tentar de novo', async () => {
    authService.resetPassword.mockRejectedValueOnce({ status: 422 }).mockResolvedValueOnce({})
    const c = make()
    fill(c)
    await c.submit()
    expect(c.submitErrorKey.value).toBeTruthy()
    await c.submit()
    expect(c.submitErrorKey.value).toBe('')
  })
})

describe('useResetPassword — navegação', () => {
  it('goToLogin leva pra rota de login', () => {
    const c = make()
    c.goToLogin()
    expect(c.router.push).toHaveBeenCalledWith({ name: 'login' })
  })
})
