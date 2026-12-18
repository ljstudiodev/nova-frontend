/**
 * Assinatura do usuário no certificado.
 *
 * O backend (`Base64ImageRule`) aceita a imagem como data URI base64 em `signature` e recusa arquivos
 * acima de 200 KB depois de decodificados. A validação do front espelha esse limite para o erro
 * aparecer antes do envio.
 */

/** Limite do backend para a imagem decodificada. */
export const SIGNATURE_MAX_BYTES = 200 * 1024

/** Formatos aceitos no upload (o backend também aceita WebP, mas a tela oferece só PNG e JPG). */
export const SIGNATURE_TYPES = ['image/png', 'image/jpeg']

/** Papéis que assinam certificados (instrutor/supervisor) ou cadastram quem assina. */
export const SIGNATURE_ROLES = ['trainer', 'manager', 'director', 'admin', 'developer']

export const canHaveSignature = (role) => SIGNATURE_ROLES.includes(String(role ?? '').toLowerCase())

/**
 * @param {?File} file
 * @returns {?string} chave i18n do erro, ou `null` quando o arquivo é válido
 */
export function validateSignatureFile(file) {
  if (!file || !SIGNATURE_TYPES.includes(file.type)) return 'signature.error_type'
  if (file.size > SIGNATURE_MAX_BYTES) return 'signature.error_size'
  return null
}

/**
 * Lê o arquivo como data URI base64 (`data:image/png;base64,...`).
 *
 * @param {File} file
 * @returns {Promise<string>}
 */
export function readFileAsDataUri(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(reader.error ?? new Error('read_failed'))
    reader.readAsDataURL(file)
  })
}
