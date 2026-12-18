import newsletterService from '@/services/newsletter.service'
import azureBlobService from '@/services/azureBlob.service'
import { useBlobRegistration } from '@/composables/useBlobRegistration'
import { useAuthStore } from '@/stores/auth.store'

const ALLOWED_EXTENSIONS = ['jpeg', 'jpg', 'png', 'svg']

/**
 * useNewslettersManage — API calls for the newsletters management screen.
 *
 * State lives in the `useListManager` instance in the view; the refs
 * are injected here so this composable can update them without owning
 * a second copy.
 */
export function useNewslettersManage({ newsletters, isLoading, error, toast, t }) {
  const authStore = useAuthStore()
  const blobRegistration = useBlobRegistration()

  // ─── Fetch ────────────────────────────────────────────────────────────────
  const fetchNewsletters = async () => {
    isLoading.value = true
    error.value = ''
    try {
      const response = await newsletterService.list()
      newsletters.value = response.data?.data || response.data || []
    } catch {
      error.value = t('newsletters_manage.error_load')
    } finally {
      isLoading.value = false
    }
  }

  // ─── Create ───────────────────────────────────────────────────────────────
  const createNewsletter = async (payload) => {
    const response = await newsletterService.create({
      user_id: authStore.user?.id,
      ...payload,
    })
    // NewsletterResource wraps in { data: { id, ... } }
    return response.data
  }

  // ─── Update ───────────────────────────────────────────────────────────────
  const updateNewsletter = async (id, payload) => {
    const response = await newsletterService.update(id, payload)
    return response.data
  }

  // ─── Upload media via Azure Blob SAS ──────────────────────────────────────
  const uploadMedia = async (newsletterId, file) => {
    const extension = file.name.split('.').pop().toLowerCase()
    if (!ALLOWED_EXTENSIONS.includes(extension)) {
      toast.error(t('newsletters_manage.error_upload_type'))
      throw new Error('invalid_type')
    }

    const target = { origin: 'newsletters', originId: newsletterId, inputAlias: 'media' }
    const previous = await blobRegistration.snapshot(target)

    const sizekb = Math.ceil(file.size / 1024)
    const sasResponse = await azureBlobService.requestSasToken({
      mime: file.type,
      extension,
      size: sizekb,
      origin: 'newsletters',
      origin_id: newsletterId,
      input_alias: 'media',
    })

    // Response shape: { data: { responseUrl, blobPath, expiresAt } }
    const { responseUrl } = sasResponse.data
    await azureBlobService.uploadToBlob(responseUrl, file)

    // The webhook writes media_path a moment later — wait so the list refetched after
    // saving already has the new image.
    await blobRegistration.waitForUpload(target, previous)
  }

  // ─── Save (create or update) + optional media upload ─────────────────────
  /**
   * Orchestrates the full save flow as a strict chain: each step only runs
   * if all previous steps succeeded. On create, if the media upload fails the
   * newsletter record is deleted (rollback) so no orphan is left in the DB.
   *
   *   CREATE (with file):  create → upload → toast.success
   *   CREATE (no file):    create → toast.success
   *   UPDATE (with file):  update → upload → toast.success
   *   UPDATE (no file):    update → toast.success
   */
  const saveNewsletter = async (payload, id, file) => {
    try {
      if (id) {
        // ── UPDATE ──────────────────────────────────────────────────────────
        await updateNewsletter(id, payload)
        if (file) await uploadMedia(id, file)
        toast.success(t('newsletters_manage.success_update'))
      } else {
        // ── CREATE ──────────────────────────────────────────────────────────
        const created = await createNewsletter(payload)
        const newsletterId = created?.id

        if (file && newsletterId) {
          try {
            await uploadMedia(newsletterId, file)
          } catch (uploadErr) {
            // Rollback: remove the record so the DB stays clean
            await newsletterService.delete(newsletterId).catch(() => {})
            throw uploadErr
          }
        }

        toast.success(t('newsletters_manage.success_create'))
      }
    } catch (err) {
      if (err.message === 'invalid_type') return // already toasted by uploadMedia
      toast.error(id ? t('newsletters_manage.error_update') : t('newsletters_manage.error_create'))
      throw err
    }
  }

  // ─── Delete ───────────────────────────────────────────────────────────────
  const deleteNewsletter = async (id) => {
    try {
      await newsletterService.delete(id)
    } catch {
      toast.error(t('newsletters_manage.error_delete'))
      throw new Error('delete_failed')
    }
  }

  return { fetchNewsletters, saveNewsletter, deleteNewsletter }
}
