import { ref, computed, unref, watch } from 'vue'
import { useBlobReadUrl, isAbsoluteUrl } from '@/composables/useBlobReadUrl'

const IMAGE_EXTENSIONS = ['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg']

/**
 * Extrai a extensão (minúscula, sem ponto) de um nome ou URL, ignorando
 * query string (ex.: token SAS) e fragmento.
 *
 * @param {string} value
 * @returns {string} extensão, ou '' quando não há.
 */
export const getExtension = (value) => {
  if (!value) return ''
  const path = String(value).split(/[?#]/)[0]
  const fileName = path.split('/').pop() || ''
  const dot = fileName.lastIndexOf('.')
  return dot > 0 ? fileName.slice(dot + 1).toLowerCase() : ''
}

/**
 * Classifica a extensão pra decidir como o anexo é exibido.
 *
 * @param {string} extension
 * @returns {'pdf'|'image'|'other'}
 */
export const getAttachmentKind = (extension) => {
  if (extension === 'pdf') return 'pdf'
  if (IMAGE_EXTENSIONS.includes(extension)) return 'image'
  return 'other'
}

/**
 * useAttachmentPreview — normaliza os anexos de uma lesson (`file_path`,
 * `name`) pra exibição pro aluno: nome, URL, extensão e tipo
 * (pdf/imagem/outro), e controla qual anexo está selecionado pra
 * pré-visualização.
 *
 * O `file_path` gravado pelo webhook é o `subject` do Azure, que não é uma URL
 * carregável (o container é privado). Para o anexo selecionado, a URL de
 * leitura (SAS) é pedida ao backend; `selected.url` fica vazio enquanto
 * `loading` for verdadeiro, e `error` indica que a URL não pôde ser obtida.
 * Valores que já são URLs http(s) são usados como estão.
 *
 * Não confundir com `useLessonAttachments`, que cuida do upload/remoção
 * de anexos na tela de admin.
 *
 * @param {import('vue').Ref<Array>|Array} attachments  Lista `lesson.attachments`.
 * @param {Object} [deps]
 * @param {{ resolve: Function }} [deps.blobReader]  Resolvedor de URLs (padrão: compartilhado do app).
 */
export function useAttachmentPreview(attachments, { blobReader = useBlobReadUrl() } = {}) {
  const selectedKey = ref(null)
  const resolved = ref({}) // key → loadable URL
  const loading = ref(false)
  const error = ref(false)

  const items = computed(() =>
    (unref(attachments) || []).map((attachment, index) => {
      const url = attachment.file_path || ''
      const name = attachment.name || url.split(/[?#]/)[0].split('/').pop() || ''
      const extension = getExtension(name) || getExtension(url)

      return {
        key: attachment.id ?? `${url}-${index}`,
        name,
        url,
        extension,
        kind: getAttachmentKind(extension),
      }
    }),
  )

  const baseSelected = computed(
    () => items.value.find((item) => item.key === selectedKey.value) ?? items.value[0] ?? null,
  )

  // The selected item with a URL the browser can actually load.
  const selected = computed(() => {
    const item = baseSelected.value
    if (!item) return null
    if (!item.url || isAbsoluteUrl(item.url)) return item
    return { ...item, url: resolved.value[item.key] ?? '' }
  })

  const loadSelected = async (item) => {
    error.value = false
    loading.value = false
    if (!item || !item.url || isAbsoluteUrl(item.url) || resolved.value[item.key]) return

    const attachment = (unref(attachments) || []).find((a, i) => (a.id ?? `${a.file_path || ''}-${i}`) === item.key)
    loading.value = true
    try {
      const url = await blobReader.resolve({
        stored: item.url,
        origin: 'lesson_attachments',
        originId: attachment?.id,
        inputAlias: 'attachments',
      })
      resolved.value = { ...resolved.value, [item.key]: url }
    } catch {
      error.value = true
    } finally {
      loading.value = false
    }
  }

  watch(baseSelected, loadSelected, { immediate: true })

  const select = (item) => {
    selectedKey.value = item.key
  }

  return { items, selected, select, loading, error }
}
