import { describe, it, expect, beforeEach } from 'vitest'
import { createApp } from 'vue'
import { createI18n } from 'vue-i18n'
import { useApiError } from '@/composables/useApiError'
import ptMessages from '@/i18n/pt.json'

// useI18n() requires being called inside a Vue component's setup() (with
// the i18n plugin installed) — calling useApiError() directly here throws.
// withSetup() mounts a throwaway component so the composable gets that
// context; using the real i18n plugin (not a stubbed `t`) keeps these
// tests asserting the actual translated message, not just an i18n key.
function withSetup(composable) {
  let result
  const i18n = createI18n({ legacy: false, locale: 'pt', messages: { pt: ptMessages } })
  const app = createApp({
    setup() {
      result = composable()
      return () => {}
    },
  })
  app.use(i18n)
  app.mount(document.createElement('div'))
  return result
}

describe('useApiError', () => {
  let apiError, parseError, clearError

  beforeEach(() => {
    ;({ apiError, parseError, clearError } = withSetup(useApiError))
  })

  // ─── Estado inicial ────────────────────────────────────────────────────────

  it('inicia com apiError null', () => {
    expect(apiError.value).toBeNull()
  })

  // ─── clearError ────────────────────────────────────────────────────────────

  it('clearError limpa apiError', () => {
    parseError({ response: { status: 500, data: {} } })
    clearError()
    expect(apiError.value).toBeNull()
  })

  // ─── normalização — erro axios bruto (com .response) ──────────────────────

  it('define mensagem friendly para status 400', () => {
    parseError({ response: { status: 400, data: {} } })
    expect(apiError.value.friendly).toBe('Os dados enviados são inválidos.')
  })

  it('define mensagem friendly para status 401', () => {
    parseError({ response: { status: 401, data: {} } })
    expect(apiError.value.friendly).toBe('Sessão expirada. Faça login novamente.')
  })

  it('define mensagem friendly para status 403', () => {
    parseError({ response: { status: 403, data: {} } })
    expect(apiError.value.friendly).toBe('Você não tem permissão para realizar esta ação.')
  })

  it('define mensagem friendly para status 404', () => {
    parseError({ response: { status: 404, data: {} } })
    expect(apiError.value.friendly).toBe('O recurso solicitado não foi encontrado.')
  })

  it('define mensagem friendly para status 422', () => {
    parseError({ response: { status: 422, data: {} } })
    expect(apiError.value.friendly).toBe('Corrija os campos destacados antes de continuar.')
  })

  it('define mensagem friendly para status 500', () => {
    parseError({ response: { status: 500, data: {} } })
    expect(apiError.value.friendly).toBe('Erro no servidor. Tente novamente em instantes.')
  })

  it('define mensagem friendly genérica para status desconhecido', () => {
    parseError({ response: { status: 418, data: {} } })
    expect(apiError.value.friendly).toBe('Ocorreu um erro inesperado. Tente novamente.')
  })

  it('define friendly de conexão quando status é 0', () => {
    parseError({ message: 'Network Error' })
    expect(apiError.value.friendly).toBe(
      'Não foi possível conectar ao servidor. Verifique sua conexão.',
    )
  })

  it('expõe raw quando a mensagem do backend adiciona informação', () => {
    parseError({ response: { status: 400, data: { message: 'CPF já cadastrado' } } })
    expect(apiError.value.raw).toBe('CPF já cadastrado')
  })

  it('raw é null quando mensagem do backend é igual à friendly', () => {
    const friendly = 'Os dados enviados são inválidos.'
    parseError({ response: { status: 400, data: { message: friendly } } })
    expect(apiError.value.raw).toBeNull()
  })

  it('raw é null quando o backend não envia mensagem', () => {
    parseError({ response: { status: 500, data: {} } })
    expect(apiError.value.raw).toBeNull()
  })

  // ─── erros pré-processados (service jogou error.response?.data) ────────────

  it('normaliza erro pré-processado com message e errors', () => {
    parseError({ message: 'Unprocessable', errors: { email: ['Email inválido'] }, status: 422 })
    expect(apiError.value.friendly).toBe('Corrija os campos destacados antes de continuar.')
  })

  it('normaliza erro pré-processado sem status — usa 422 quando há field errors', () => {
    parseError({ errors: { name: ['Obrigatório'] } })
    expect(apiError.value.friendly).toBe('Corrija os campos destacados antes de continuar.')
  })

  // ─── fieldErrors ──────────────────────────────────────────────────────────

  it('retorna fieldErrors do backend', () => {
    const { fieldErrors } = parseError({
      response: {
        status: 422,
        data: { errors: { email: ['Email inválido'], name: ['Obrigatório'] } },
      },
    })
    expect(fieldErrors).toEqual({ email: 'Email inválido', name: 'Obrigatório' })
  })

  it('pega apenas o primeiro item quando erros são arrays', () => {
    const { fieldErrors } = parseError({
      response: {
        status: 422,
        data: { errors: { email: ['Erro 1', 'Erro 2'] } },
      },
    })
    expect(fieldErrors.email).toBe('Erro 1')
  })

  it('não duplica fieldErrors já cobertos pelo form', () => {
    const currentFormErrors = { email: 'Já preenchido pelo frontend' }
    const { fieldErrors } = parseError(
      { response: { status: 422, data: { errors: { email: ['Email inválido'] } } } },
      currentFormErrors,
    )
    expect(fieldErrors.email).toBeUndefined()
  })

  it('suprime apiError quando todos os field errors já estão cobertos pelo form', () => {
    const currentFormErrors = { email: 'Já preenchido' }
    parseError(
      { response: { status: 422, data: { errors: { email: ['Email inválido'] } } } },
      currentFormErrors,
    )
    expect(apiError.value).toBeNull()
  })

  it('retorna fieldErrors vazio quando não há erros de campo', () => {
    const { fieldErrors } = parseError({ response: { status: 500, data: {} } })
    expect(fieldErrors).toEqual({})
  })

  // ─── instâncias independentes ─────────────────────────────────────────────

  it('instâncias distintas têm apiError independentes', () => {
    const a = withSetup(useApiError)
    const b = withSetup(useApiError)
    a.parseError({ response: { status: 500, data: {} } })
    expect(a.apiError.value).not.toBeNull()
    expect(b.apiError.value).toBeNull()
  })
})
