import azureBlobService from '@/services/azureBlob.service'

/** Renew the SAS URL when less than this is left before it expires. */
const EXPIRY_MARGIN_MS = 5 * 60 * 1000
/** Used when the backend does not say when the SAS URL expires (it lasts 1 hour). */
const DEFAULT_TTL_MS = 55 * 60 * 1000

export const isAbsoluteUrl = (value) => /^https?:\/\//i.test(String(value ?? ''))

/**
 * Builds a resolver that turns the path stored in the database for a blob
 * (`lessons.video_path`, `lesson_attachments.file_path`…) into a URL the browser
 * can load.
 *
 * The webhook stores the Event Grid `subject`
 * (`/blobServices/default/containers/<container>/blobs/<path>`) and the
 * container is private, so a stored value is not loadable by itself: the backend
 * (`POST /azure-sas-validator/read`) derives the blob from `origin` +
 * `origin_id` + `input_alias` and returns a 1-hour read SAS URL. A stored value
 * that is already a full http(s) URL (seeds, older data) is used as it is.
 *
 * @param {Object}   [deps]
 * @param {Object}   [deps.service]  `requestReadSasToken({ origin, origin_id, input_alias })`.
 * @param {Function} [deps.now]      () => ms timestamp (injectable for tests).
 */
export function createBlobReadUrl({ service = azureBlobService, now = Date.now } = {}) {
  const cache = new Map() // key → { url, expiresAt }
  const inFlight = new Map() // key → Promise<string>

  /**
   * @param {Object} params
   * @param {string} params.stored      Value stored in the database.
   * @param {string} params.origin      'lessons' | 'lesson_attachments' | …
   * @param {number} params.originId    Record id.
   * @param {string} params.inputAlias  'video' | 'attachments' | …
   * @returns {Promise<string>} A loadable URL, or '' when nothing is stored.
   */
  const resolve = async ({ stored, origin, originId, inputAlias }) => {
    if (!stored) return ''
    if (isAbsoluteUrl(stored)) return stored

    const key = `${origin}:${originId}:${inputAlias}:${stored}`

    const cached = cache.get(key)
    if (cached && cached.expiresAt - now() > EXPIRY_MARGIN_MS) return cached.url

    if (inFlight.has(key)) return inFlight.get(key)

    const request = service
      .requestReadSasToken({ origin, origin_id: originId, input_alias: inputAlias })
      .then((data) => {
        const parsed = Date.parse(data?.expiresAt)
        cache.set(key, {
          url: data.responseUrl,
          expiresAt: Number.isNaN(parsed) ? now() + DEFAULT_TTL_MS : parsed,
        })
        return data.responseUrl
      })
      .finally(() => inFlight.delete(key))

    inFlight.set(key, request)
    return request
  }

  const clear = () => cache.clear()

  return { resolve, clear }
}

// One shared cache for the whole app.
const shared = createBlobReadUrl()

/** The app-wide resolver (shared cache). */
export function useBlobReadUrl() {
  return shared
}
