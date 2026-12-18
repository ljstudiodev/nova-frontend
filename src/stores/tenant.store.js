import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import tenantService from '@/services/tenant.service'
import authService from '@/services/auth.service'
import { isBlobSubject } from '@/lib/blobSubject'

// Nome do produto: é o título padrão da página (index.html) e vem depois do nome do tenant
const APP_TITLE = 'Nova Training'

/** Título da aba: "<tenant> - Nova Training". O tenant que já se chama assim não repete o nome. */
export const pageTitleFor = (tenantName) => {
  const name = String(tenantName ?? '').trim()
  if (!name || name.toLowerCase() === APP_TITLE.toLowerCase()) return APP_TITLE
  return `${name} - ${APP_TITLE}`
}

export const useTenantStore = defineStore('tenant', () => {
  const currentTenant = ref(null)
  const isLoading = ref(false)
  const error = ref(null)

  const tenantId = computed(() => currentTenant.value?.id)
  const tenantName = computed(() => currentTenant.value?.name)
  const tenantLogo = computed(() => currentTenant.value?.logo)
  const tenantIcon = computed(() => currentTenant.value?.icon)
  // The default tenant (Nova) uses the static Nova logos, one per theme, instead of an uploaded one
  const isDefaultTenant = computed(() => !!currentTenant.value?.is_default)
  const tenantTheme = computed(() => currentTenant.value?.theme || {})
  const dominantColor = computed(() => currentTenant.value?.dominant_color)
  const secondaryColor = computed(() => currentTenant.value?.secondary_color)

  async function loadTenant() {
    const authToken = localStorage.getItem('auth_token')
    const storedUser = localStorage.getItem('user')

    isLoading.value = true
    error.value = null

    try {
      // Sem autenticação: sem usuário/tenant próprio pra buscar, mas o
      // endpoint público `/tenant/default` (tenantService.getDefault) ainda
      // dá branding de verdade — logo, nome, cor — pro visitante em vez de
      // deixar currentTenant nulo (o que forçava todo componente a cair no
      // fallback hardcoded do próprio Nova). LoginView/SignupView não são
      // afetadas: elas usam seus próprios logos estáticos, não o tenantStore.
      if (!authToken || !storedUser || authService.isTokenExpired()) {
        await loadDefaultTenant()
      } else {
        await loadAuthenticatedUserTenant()
      }

      applyTheme()
    } finally {
      isLoading.value = false
    }
  }

  async function loadAuthenticatedUserTenant() {
    const tenant = await tenantService.getMyTenant()
    currentTenant.value = tenant
    localStorage.setItem('tenant_id', tenant.id)
    return tenant
  }

  async function loadDefaultTenant() {
    try {
      const tenant = await tenantService.getDefault()

      currentTenant.value = tenant
      localStorage.setItem('tenant_id', tenant.id)

      return tenant
    } catch (err) {
      error.value = 'Não foi possível carregar o tema da aplicação'
      throw err
    }
  }

  async function reloadTenant() {
    await loadTenant()
  }

  function setTenant(tenant) {
    currentTenant.value = tenant
    localStorage.setItem('tenant_id', tenant.id)
    applyTheme()
  }

  function applyTheme() {
    if (!currentTenant.value) return

    const root = document.documentElement
    const theme = currentTenant.value.theme

    if (theme?.primary) {
      root.style.setProperty('--color-primary', theme.primary)
    }
    if (theme?.secondary) {
      root.style.setProperty('--color-secondary', theme.secondary)
    }

    // Ícone gravado pelo webhook do Azure precisa de URL de leitura: useTenantFavicon cuida dele
    if (currentTenant.value.icon && !isBlobSubject(currentTenant.value.icon)) {
      let favicon = document.querySelector('link[rel="icon"]')

      if (!favicon) {
        favicon = document.createElement('link')
        favicon.rel = 'icon'
        document.head.appendChild(favicon)
      }

      favicon.href = currentTenant.value.icon
    }

    if (currentTenant.value.name) {
      document.title = pageTitleFor(currentTenant.value.name)
    }

  }

  /**
   * Limpa estado do tenant (usado no logout)
   */
  function clearTenant() {
    currentTenant.value = null
    localStorage.removeItem('tenant_id')
    error.value = null
  }

  return {
    currentTenant,
    isLoading,
    error,

    tenantId,
    tenantName,
    tenantLogo,
    tenantIcon,
    isDefaultTenant,
    tenantTheme,
    dominantColor,
    secondaryColor,

    loadTenant,
    loadAuthenticatedUserTenant,
    loadDefaultTenant,
    reloadTenant,
    setTenant,
    applyTheme,
    clearTenant,
  }
})
