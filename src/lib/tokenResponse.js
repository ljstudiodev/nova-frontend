/**
 * Dados do token numa resposta de `/login` ou `/refresh`.
 *
 * O backend embrulha a resposta em `{ data: { access_token, expires_in, ... } }`; versões antigas
 * mandavam os campos soltos na raiz. Aceitamos os dois formatos.
 *
 * @param {{ data?: any }} response  Resposta do axios.
 * @returns {{ access_token: ?string, expires_in: ?number }}
 */
export function readTokenPayload(response) {
  const body = response?.data
  const payload = body && typeof body === 'object' && body.data && typeof body.data === 'object' ? body.data : body
  return {
    access_token: payload?.access_token ?? null,
    expires_in: payload?.expires_in ?? null,
  }
}
