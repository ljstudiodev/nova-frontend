/**
 * Medidas de imagem para orientar o envio de capas.
 * A proporção padrão das thumbnails é 16:9 (recomendado 1280×720).
 */

export const THUMBNAIL_RATIO = 16 / 9
/** Quanto a proporção pode fugir de 16:9 antes de avisar (8%). */
export const THUMBNAIL_RATIO_TOLERANCE = 0.08
export const THUMBNAIL_MIN_WIDTH = 640
export const THUMBNAIL_MIN_HEIGHT = 360

/**
 * Lê a largura e a altura de uma imagem (data URL ou URL de objeto).
 * @returns {Promise<{ width: number, height: number } | null>} null se a imagem não carregar.
 */
export function readImageSize(src) {
  return new Promise((resolve) => {
    if (typeof Image === 'undefined' || !src) return resolve(null)
    const img = new Image()
    img.onload = () => resolve({ width: img.naturalWidth, height: img.naturalHeight })
    img.onerror = () => resolve(null)
    img.src = src
  })
}

/**
 * Avalia as medidas de uma thumbnail. Nunca bloqueia: devolve só a chave do aviso (ou '').
 *
 * @param {{ width: number, height: number } | null} size
 * @returns {'ratio' | 'small' | ''}
 */
export function assessThumbnail(size) {
  if (!size || !size.width || !size.height) return ''
  const ratio = size.width / size.height
  if (Math.abs(ratio - THUMBNAIL_RATIO) / THUMBNAIL_RATIO > THUMBNAIL_RATIO_TOLERANCE) return 'ratio'
  if (size.width < THUMBNAIL_MIN_WIDTH || size.height < THUMBNAIL_MIN_HEIGHT) return 'small'
  return ''
}
