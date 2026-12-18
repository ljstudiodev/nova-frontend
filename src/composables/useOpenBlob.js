import { ref } from 'vue'
import { useBlobReadUrl } from '@/composables/useBlobReadUrl'

/**
 * useOpenBlob — opens a stored blob (lesson video, lesson attachment) in a new
 * tab through its read SAS URL, for the places that only show a plain link.
 *
 * @param {Object}   deps
 * @param {Function} deps.toast        Needs `error(message)`.
 * @param {Function} deps.t            vue-i18n translate function.
 * @param {{ resolve: Function }} [deps.blobReader]  Defaults to the shared resolver.
 * @param {Function} [deps.openUrl]    (url) => void; defaults to `window.open` in a new tab.
 */
export function useOpenBlob({
  toast,
  t,
  blobReader = useBlobReadUrl(),
  openUrl = (url) => window.open(url, '_blank', 'noopener,noreferrer'),
}) {
  const openingKey = ref(null)

  const isOpening = (key) => openingKey.value === key

  /**
   * @param {Object} params
   * @param {string} params.key         Any identifier of the item (to show a loading state).
   * @param {string} params.stored      Value stored in the database.
   * @param {string} params.origin      'lessons' | 'lesson_attachments'
   * @param {number} params.originId
   * @param {string} params.inputAlias  'video' | 'attachments'
   * @returns {Promise<boolean>} true when it was opened.
   */
  const open = async ({ key, stored, origin, originId, inputAlias }) => {
    if (openingKey.value !== null) return false

    openingKey.value = key
    try {
      const url = await blobReader.resolve({ stored, origin, originId, inputAlias })
      if (!url) {
        toast.error(t('lesson_details.media_error'))
        return false
      }
      openUrl(url)
      return true
    } catch {
      toast.error(t('lesson_details.media_error'))
      return false
    } finally {
      openingKey.value = null
    }
  }

  return { openingKey, isOpening, open }
}
