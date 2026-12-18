/**
 * Adaptadores das respostas da API.
 *
 * O backend devolve as imagens de entidade e tenant só em `logo_path` e
 * `icon_path` (já como URL pública, ou `null` quando a imagem ainda não está no
 * container público). O app inteiro lê `logo` e `icon`; em vez de trocar cada
 * tela, a resposta é adaptada uma vez, na borda (interceptor do axios).
 */

const MEDIA_ALIASES = { logo_path: 'logo', icon_path: 'icon' }

const isPlainObject = (value) => {
  if (value === null || typeof value !== 'object') return false
  const proto = Object.getPrototypeOf(value)
  return proto === Object.prototype || proto === null
}

/**
 * Copia o dado da resposta (em qualquer nível de aninhamento) acrescentando
 * `logo` a partir de `logo_path` e `icon` a partir de `icon_path`. Um `logo` /
 * `icon` que a API já mande é mantido. Valores que não são JSON (Blob, FormData,
 * texto) passam intactos.
 *
 * @template T
 * @param {T} value
 * @returns {T}
 */
export function aliasMediaFields(value) {
  if (Array.isArray(value)) return value.map(aliasMediaFields)
  if (!isPlainObject(value)) return value

  const result = {}
  for (const [key, item] of Object.entries(value)) result[key] = aliasMediaFields(item)

  for (const [from, to] of Object.entries(MEDIA_ALIASES)) {
    if (from in result && !(to in result)) result[to] = result[from]
  }
  return result
}
