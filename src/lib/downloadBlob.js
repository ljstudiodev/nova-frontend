/**
 * Saves a Blob as a file in the browser by clicking a temporary link.
 *
 * @param {Blob} blob
 * @param {string} filename
 */
export function saveBlob(blob, filename) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}

/**
 * Turns a human name into a safe file name ("Curso de Vue 3!" → "curso-de-vue-3").
 * Falls back to `fallback` when nothing usable is left.
 *
 * @param {string} name
 * @param {string} [fallback]
 */
export function toFileName(name, fallback = 'arquivo') {
  const slug = String(name ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
  return slug || fallback
}
