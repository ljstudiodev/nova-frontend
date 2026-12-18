import { watch } from 'vue'
import { useTenantStore } from '@/stores/tenant.store'
import { useBlobImage } from '@/composables/useBlobImage'

/**
 * useTenantFavicon — aplica o ícone do tenant como favicon quando ele foi gravado
 * pelo webhook do Azure (container privado: o valor do banco não é uma URL
 * carregável, então usa a URL de leitura). Ícones que já são URL continuam sendo
 * aplicados pelo `tenant.store`.
 */
export function useTenantFavicon() {
  const tenantStore = useTenantStore()

  const { url } = useBlobImage({
    stored: () => tenantStore.tenantIcon,
    originId: () => tenantStore.tenantId,
    origin: 'tenants',
    inputAlias: 'icon',
    fallback: () => '', // valores que não são do Azure: o tenant.store aplica
  })

  watch(
    url,
    (href) => {
      if (!href) return
      let favicon = document.querySelector('link[rel="icon"]')
      if (!favicon) {
        favicon = document.createElement('link')
        favicon.rel = 'icon'
        document.head.appendChild(favicon)
      }
      favicon.href = href
    },
    { immediate: true },
  )
}
