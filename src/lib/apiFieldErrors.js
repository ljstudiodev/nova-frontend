/**
 * Erros de validação (422) por campo, venham como vierem.
 *
 * O Laravel padrão responde `{ message, errors: { campo: [msgs] } }`. Este backend, com o log de
 * exceções ligado, responde `{ data: { ..., error: { campo: [msgs] } } }`. Aceitamos os dois.
 *
 * @param {*} err  Erro lançado pelo axios.
 * @returns {Record<string, string>}  Primeira mensagem de cada campo. Vazio se não houver.
 */
export function getFieldErrors(err) {
  const body = err?.response?.data
  const source = body?.errors ?? body?.data?.error
  if (!source || typeof source !== 'object' || Array.isArray(source)) return {}

  const result = {}
  for (const [field, messages] of Object.entries(source)) {
    const first = Array.isArray(messages) ? messages[0] : messages
    if (typeof first === 'string' && first) result[field] = first
  }
  return result
}
