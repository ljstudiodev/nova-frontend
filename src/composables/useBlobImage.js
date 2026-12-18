import { ref, watch, toValue } from 'vue'
import { useBlobReadUrl } from '@/composables/useBlobReadUrl'
import { isBlobSubject, hasAuthToken } from '@/lib/blobSubject'

export { isBlobSubject }

/**
 * useBlobImage — URL carregável (reativa) de uma imagem guardada no Azure Blob.
 *
 * Valores gravados pelo webhook (ver `isBlobSubject`) são trocados por uma URL de
 * leitura pedida ao backend (cache compartilhado do app, renovada antes de
 * expirar). Qualquer outro valor (URL completa, caminho antigo) passa por
 * `fallback`, sem requisição.
 *
 * A leitura exige usuário logado: sem login (ou sem o id do registro), valores do
 * Azure ficam sem URL e nenhuma requisição é feita (use `enabled` para mudar essa regra).
 *
 * @param {Object} params
 * @param {import('vue').MaybeRefOrGetter<string|null|undefined>} params.stored  Valor gravado no banco.
 * @param {import('vue').MaybeRefOrGetter<number|string|null|undefined>} params.originId  Id do registro.
 * @param {string} params.origin      'entities' | 'tenants' | 'newsletters' | …
 * @param {string} params.inputAlias  'logo' | 'icon' | 'media' | …
 * @param {(value: string) => string} [params.fallback]  Como exibir valores que não são do Azure.
 * @param {import('vue').MaybeRefOrGetter<boolean>} [params.enabled]  Permite pedir a URL de leitura (padrão: há usuário logado).
 * @param {{ resolve: Function }} [params.blobReader]  Resolvedor de URLs (padrão: compartilhado do app).
 * @returns {{ url: import('vue').Ref<string>, loading: import('vue').Ref<boolean>, failed: import('vue').Ref<boolean> }}
 */
export function useBlobImage({
  stored,
  originId,
  origin,
  inputAlias,
  fallback = (value) => value,
  enabled = hasAuthToken,
  blobReader = useBlobReadUrl(),
}) {
  const url = ref('')
  const loading = ref(false)
  const failed = ref(false)
  let latest = 0 // descarta respostas de valores que já foram trocados

  watch(
    () => [toValue(stored), toValue(originId), toValue(enabled)],
    async ([value, id, canRead]) => {
      const current = ++latest
      failed.value = false

      if (!value) {
        url.value = ''
        loading.value = false
        return
      }
      if (!isBlobSubject(value)) {
        url.value = fallback(value) ?? ''
        loading.value = false
        return
      }
      if (!canRead || id == null) {
        url.value = ''
        loading.value = false
        return
      }

      url.value = ''
      loading.value = true
      try {
        const resolved = await blobReader.resolve({ stored: value, origin, originId: id, inputAlias })
        if (current === latest) url.value = resolved
      } catch {
        if (current === latest) failed.value = true
      } finally {
        if (current === latest) loading.value = false
      }
    },
    { immediate: true },
  )

  return { url, loading, failed }
}
