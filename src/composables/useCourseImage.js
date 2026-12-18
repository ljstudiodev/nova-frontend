import { ref, computed } from 'vue'
import azureBlobService from '@/services/azureBlob.service'
import { useBlobRegistration } from '@/composables/useBlobRegistration'
import { readImageSize, assessThumbnail } from '@/lib/imageDimensions'

export const COURSE_IMAGE_MAX_BYTES = 2 * 1024 * 1024
export const COURSE_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/svg+xml']

const target = (courseId) => ({ origin: 'courses', originId: courseId, inputAlias: 'thumbnail' })

const readAsDataUrl = (file) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result)
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(file)
  })

/**
 * useCourseImage — estado e envio da imagem de capa do curso.
 *
 * A imagem vai direto ao Azure por SAS (`origin=courses`, `input_alias=thumbnail`)
 * e o webhook grava `courses.thumbnail_path`; por isso o curso precisa existir
 * antes do envio. Remover a imagem é feito com `remove_thumbnail: true` no update.
 *
 * Uso nas telas de cadastro/edição:
 *   - `load(course)` ao carregar o curso;
 *   - `select(file)` / `clear()` ligados ao campo de imagem;
 *   - `removePayload()` entra no payload do update;
 *   - `upload(courseId)` depois de salvar o curso.
 */
export function useCourseImage() {
  const blobRegistration = useBlobRegistration()

  const file = ref(null)
  const preview = ref('')
  const current = ref('')
  const removed = ref(false)
  const errorKey = ref('')
  /** Aviso (não bloqueia) sobre proporção/resolução da imagem escolhida: chave i18n ou ''. */
  const warningKey = ref('')
  const uploading = ref(false)

  /** O que mostrar no campo: a escolha recente ou, sem ela, a capa já salva. */
  const displayUrl = computed(() => preview.value || (removed.value ? '' : current.value))

  function load(course) {
    current.value = course?.thumbnail_path || ''
    file.value = null
    preview.value = ''
    removed.value = false
    errorKey.value = ''
    warningKey.value = ''
  }

  async function select(selected) {
    errorKey.value = ''
    warningKey.value = ''
    if (!selected) return false
    if (!COURSE_IMAGE_TYPES.includes(selected.type)) {
      errorKey.value = 'course_image.error_type'
      return false
    }
    if (selected.size > COURSE_IMAGE_MAX_BYTES) {
      errorKey.value = 'course_image.error_size'
      return false
    }

    try {
      preview.value = await readAsDataUrl(selected)
    } catch {
      errorKey.value = 'course_image.error_read'
      return false
    }
    file.value = selected
    removed.value = false
    checkDimensions(selected, preview.value)
    return true
  }

  /** Mede a imagem em segundo plano: só orienta, nunca impede o envio. SVG não é medido. */
  function checkDimensions(selected, src) {
    if (selected.type === 'image/svg+xml') return
    readImageSize(src).then((size) => {
      if (file.value !== selected) return // o usuário já trocou ou removeu
      const result = assessThumbnail(size)
      warningKey.value = result ? 'course_image.warning_' + result : ''
    })
  }

  /** Descarta a escolha recente; se havia capa salva, marca para remover no próximo salvar. */
  function clear() {
    file.value = null
    preview.value = ''
    errorKey.value = ''
    warningKey.value = ''
    if (current.value) removed.value = true
  }

  /** Campos do update que cuidam da remoção (vazio quando não há o que remover). */
  function removePayload() {
    return removed.value && !file.value ? { remove_thumbnail: true } : {}
  }

  /** Depois do update que removeu a capa: ela deixou de existir, não há mais o que remover. */
  function markSaved() {
    if (removed.value) {
      current.value = ''
      removed.value = false
    }
  }

  /**
   * Envia a imagem escolhida e espera o backend registrá-la.
   * @returns {Promise<{ uploaded: boolean, ready: boolean }>}
   */
  async function upload(courseId) {
    if (!file.value || !courseId) return { uploaded: false, ready: true }

    uploading.value = true
    try {
      const selected = file.value
      const previous = await blobRegistration.snapshot(target(courseId))
      const sas = await azureBlobService.requestSasToken({
        mime: selected.type,
        extension: selected.name.split('.').pop().toLowerCase(),
        size: Math.ceil(selected.size / 1024),
        origin: 'courses',
        origin_id: courseId,
        input_alias: 'thumbnail',
      })
      await azureBlobService.uploadToBlob(sas.data.responseUrl, selected)
      const { ready, value } = await blobRegistration.waitForUpload(target(courseId), previous)

      file.value = null
      removed.value = false
      if (ready && value) {
        // O backend já registrou a imagem: ela passa a ser a capa salva (é o que a tela mostra
        // se voltar a esta etapa sem recarregar o curso) e a prévia local sai.
        current.value = value
        preview.value = ''
      }
      // Sem registro ainda (o webhook demora): a prévia fica, para a capa recém-enviada não sumir da
      // tela — nem voltar a mostrar a capa antiga — enquanto o curso não é recarregado.
      return { uploaded: true, ready }
    } finally {
      uploading.value = false
    }
  }

  return { file, displayUrl, errorKey, warningKey, uploading, load, select, clear, removePayload, markSaved, upload }
}
