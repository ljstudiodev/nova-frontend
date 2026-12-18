// O backend valida `phone` como `digits_between:8,20` (só dígitos), então o campo aceita
// apenas números, mostra a máscara brasileira ao digitar e envia só os dígitos.
export const PHONE_MIN_DIGITS = 8
export const PHONE_MAX_DIGITS = 20

/** Remove tudo o que não for dígito. */
export function phoneDigits(value) {
  return String(value ?? '').replace(/\D/g, '')
}

/**
 * Máscara progressiva: (11) 9999-9999 até 10 dígitos e (11) 99999-9999 com 11.
 * Passou de 11 dígitos (número internacional) mostra só os dígitos, até o limite do backend.
 */
export function formatPhone(value) {
  const digits = phoneDigits(value).slice(0, PHONE_MAX_DIGITS)
  if (digits.length === 0) return ''
  if (digits.length > 11) return digits
  if (digits.length <= 2) return `(${digits}`
  if (digits.length <= 6) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`
  if (digits.length <= 10) return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`
  return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`
}

/** Vazio é válido (campo opcional); preenchido precisa ter entre 8 e 20 dígitos. */
export function isValidPhone(value) {
  const digits = phoneDigits(value)
  if (digits.length === 0) return true
  return digits.length >= PHONE_MIN_DIGITS && digits.length <= PHONE_MAX_DIGITS
}
