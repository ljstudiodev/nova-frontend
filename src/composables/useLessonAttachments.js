import { ref, getCurrentScope, onScopeDispose } from 'vue'
import azureBlobService from '@/services/azureBlob.service'
import lessonService from '@/services/lesson.service'
import { waitForRegistration, unwrapRecord } from '@/lib/blobRegistration'

/**
 * Tipos e tamanho máximo definidos pelo backend (UploadAttachmentRequest).
 * Extensões: pdf, zip — Mimes: application/pdf, application/zip — Tamanho: até 2 MB
 */
const ALLOWED_MIME = {
  pdf: 'application/pdf',
  zip: 'application/zip',
}
const MAX_SIZE_KB = 2048

/**
 * useLessonAttachments — gerencia upload e remoção de anexos de uma lesson.
 *
 * Fluxo de upload:
 *   1. Valida extensão e tamanho de cada arquivo
 *   2. Solicita SAS token ao backend (POST /azure-sas-validator/attachment)
 *   3. Faz PUT direto na responseUrl do Azure
 *   4. Adiciona otimisticamente à lista local (webhook cria o registro no DB)
 *   5. Em segundo plano, consulta a aula até o webhook registrar o anexo e troca o
 *      item otimista pelo registro real (com `id`, que habilita a remoção)
 *
 * Fluxo de remoção:
 *   1. Solicita SAS de delete ao backend (POST /azure-sas-validator/delete)
 *   2. Faz DELETE direto na responseUrl assinada do Azure
 *   3. Webhook BlobDeleted remove o registro no DB
 *
 * @param {import('vue').Ref<number|string>} lessonIdRef - ref reativa com o id da lesson
 */
export function useLessonAttachments(lessonIdRef) {
  const attachments = ref([])
  const isUploading = ref(false)
  const uploadErrors = ref([])

  // Interrompe a conferência em segundo plano quando a tela é fechada
  let disposed = false
  if (getCurrentScope()) onScopeDispose(() => { disposed = true })

  // ── Inicialização ─────────────────────────────────────────────────────────

  /**
   * Popula a lista a partir dos dados vindos do endpoint (lesson.attachments).
   * @param {Array} list
   */
  function setAttachments(list) {
    attachments.value = list ? [...list] : []
  }

  // ── Helpers ───────────────────────────────────────────────────────────────

  function _getExtension(file) {
    return file.name.split('.').pop().toLowerCase()
  }

  function _validate(files) {
    const errors = []
    for (const file of files) {
      const ext = _getExtension(file)
      if (!ALLOWED_MIME[ext]) {
        errors.push(`"${file.name}": tipo não permitido (apenas PDF e ZIP)`)
        continue
      }
      const sizeKb = Math.ceil(file.size / 1024)
      if (sizeKb > MAX_SIZE_KB) {
        errors.push(`"${file.name}": excede o limite de 2 MB`)
      }
    }
    return errors
  }

  // ── Conferência do webhook ────────────────────────────────────────────────

  /**
   * Espera o webhook registrar o anexo e troca o item otimista (sem id) pelo
   * registro real. Se não registrar a tempo, o item segue "processando" até a lista ser recarregada.
   */
  async function reconcilePending(lessonId, blobPath) {
    const { ready, value } = await waitForRegistration({
      fetch: async () => unwrapRecord(await lessonService.show(lessonId)),
      isReady: (lesson) => !!lesson?.attachments?.some((a) => a.file_path?.endsWith(blobPath)),
      isCancelled: () => disposed,
    })
    if (!ready) return
    const real = value.attachments.find((a) => a.file_path?.endsWith(blobPath))
    attachments.value = attachments.value.map((a) => (a._pending && a.file_path === blobPath ? real : a))
  }

  // ── Upload ────────────────────────────────────────────────────────────────

  /**
   * Valida e faz upload de uma lista de arquivos para a lesson.
   * Arquivos são enviados sequencialmente para não sobrecarregar o Azure.
   *
   * @param {FileList|File[]} files
   * @returns {Promise<{ success: boolean, errors?: string[] }>}
   */
  async function uploadAttachments(files) {
    uploadErrors.value = []
    const fileList = Array.from(files)

    const validationErrors = _validate(fileList)
    if (validationErrors.length) {
      uploadErrors.value = validationErrors
      return { success: false, errors: validationErrors }
    }

    isUploading.value = true
    try {
      for (const file of fileList) {
        const ext = _getExtension(file)
        const sizeKb = Math.ceil(file.size / 1024)

        const sasResponse = await azureBlobService.requestAttachmentSasTokens({
          mime: ALLOWED_MIME[ext],
          extension: ext,
          size: sizeKb,
          origin_id: lessonIdRef.value,
          quantity: 1,
        })

        // Backend retorna coleção — pegar primeiro item (quantity = 1)
        const [sasData] = sasResponse.data

        await azureBlobService.uploadToBlob(sasData.responseUrl, file)

        // Adiciona otimisticamente enquanto o webhook processa o BlobCreated
        attachments.value.push({
          id: null,
          lesson_id: lessonIdRef.value,
          name: file.name,
          file_path: sasData.blobPath,
          created_at: null,
          updated_at: null,
          _pending: true,  // marcador: registro ainda não confirmado pelo webhook
        })
        reconcilePending(lessonIdRef.value, sasData.blobPath)
      }

      return { success: true }
    } catch (err) {
      uploadErrors.value = [err.message || 'Erro ao fazer upload do arquivo']
      throw err
    } finally {
      isUploading.value = false
    }
  }

  // ── Delete ────────────────────────────────────────────────────────────────

  /**
   * Remove um anexo: pede um SAS de delete pro backend (o path armazenado no
   * registro, não o que o cliente manda), deleta o blob no Azure com ele
   * (webhook BlobDeleted limpa o DB) e remove da lista local.
   *
   * @param {{ id: number, file_path: string }} attachment
   */
  async function deleteAttachment(attachment) {
    const { data: sasData } = await azureBlobService.requestDeleteSasToken({
      origin: 'lesson_attachments',
      origin_id: attachment.id,
      input_alias: 'attachments',
    })
    await azureBlobService.deleteBlob(sasData.responseUrl)
    attachments.value = attachments.value.filter((a) => a.file_path !== attachment.file_path)
  }

  // ── Utilitários ───────────────────────────────────────────────────────────

  /**
   * Retorna o nome do arquivo extraído do blobPath para exibição.
   * Ex: "lessons/9/lesson_attachments/attachments_2024-01-01-12-00-000.pdf" → "attachments_2024-01-01-12-00-000.pdf"
   */
  function getDisplayName(attachment) {
    if (attachment.name) return attachment.name
    return attachment.file_path?.split('/').pop() ?? 'arquivo'
  }

  return {
    attachments,
    isUploading,
    uploadErrors,
    setAttachments,
    uploadAttachments,
    deleteAttachment,
    getDisplayName,
  }
}
