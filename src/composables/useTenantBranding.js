import { ref, computed, watch } from 'vue'
import { useTenantStore } from '@/stores/tenant.store'
import { useTenantColors } from '@/composables/useTenantColors'
import { useBlobImage } from '@/composables/useBlobImage'
import { useDarkMode } from '@/composables/useDarkMode'

// The Nova logos, one per theme: used by the default tenant, and by tenants without a logo
// (or whose logo cannot be read).
const LOGO_FOR_LIGHT = '/images/app/logo-light.png'
const LOGO_FOR_DARK = '/images/nova/logo.png'
// The app's own mark (Nova), shown small above the logo of tenants that are not the default one
const APP_BRAND_FOR_LIGHT = '/images/app/logo-all-black.svg'
const APP_BRAND_FOR_DARK = '/images/app/logo-all-white.svg'
const FALLBACK_NAME = 'Nova Training'
const FALLBACK_COLOR = '#ef4444'

/**
 * useTenantBranding — logo and color variables of the logged-in user's tenant,
 * ready for screens that carry the tenant's identity (e.g. the preferences flow).
 *
 * - `logoUrl`: the tenant's uploaded logo (readable URL). The default tenant, and tenants without a
 *   logo, get the Nova logo of the current theme.
 *   Empty while the tenant logo is still being resolved, so the fallback never flashes.
 * - `brandStyle`: CSS variables to bind on the screen root — `--brand` (main color),
 *   `--brand-hover` (darker), `--brand-strong` (readable text accent for the current theme)
 *   and `--brand-secondary`. Styles then use `var(--brand)` instead of fixed colors.
 *
 * @returns {{
 *   logoUrl: import('vue').ComputedRef<string>,
 *   logoAlt: import('vue').ComputedRef<string>,
 *   logoVisible: import('vue').ComputedRef<boolean>,
 *   usesTenantLogo: import('vue').ComputedRef<boolean>,
 *   showAppBrand: import('vue').ComputedRef<boolean>,
 *   appBrandLogo: import('vue').ComputedRef<string>,
 *   brandStyle: import('vue').ComputedRef<Record<string, string>>,
 *   onLogoError: () => void,
 * }}
 */
export function useTenantBranding() {
  const tenantStore = useTenantStore()
  const { isDark } = useDarkMode()
  const { primaryColor, secondaryColor, primaryLighter, primaryDarker } = useTenantColors()

  // The logo written by the Azure webhook is not loadable as is: ask for a read URL (logged-in users only)
  const { url: tenantLogoUrl, loading: logoLoading } = useBlobImage({
    // No read URL needed for the default tenant: it never shows an uploaded logo
    stored: () => (tenantStore.isDefaultTenant ? null : tenantStore.tenantLogo),
    originId: () => tenantStore.tenantId,
    origin: 'tenants',
    inputAlias: 'logo',
  })

  const logoFailed = ref(false)
  watch(
    () => tenantStore.tenantLogo,
    () => {
      logoFailed.value = false
    },
  )

  // True when an uploaded logo is on screen: those are made for dark backgrounds (see logo-on-light)
  const usesTenantLogo = computed(
    () => !tenantStore.isDefaultTenant && !!tenantLogoUrl.value && !logoFailed.value,
  )
  const logoVisible = computed(() => !logoLoading.value)

  const logoUrl = computed(() => {
    if (logoLoading.value) return ''
    if (usesTenantLogo.value) return tenantLogoUrl.value
    return isDark.value ? LOGO_FOR_DARK : LOGO_FOR_LIGHT
  })

  const logoAlt = computed(() => tenantStore.tenantName || FALLBACK_NAME)

  // The Nova mark above the tenant's own logo: only once the tenant is loaded, and never on the
  // default tenant (Nova itself, whose own logo is already the mark)
  const showAppBrand = computed(() => !!tenantStore.tenantId && !tenantStore.isDefaultTenant)
  // Black on the light theme, white on the dark one (a black mark would vanish on a dark background)
  const appBrandLogo = computed(() => (isDark.value ? APP_BRAND_FOR_DARK : APP_BRAND_FOR_LIGHT))

  const onLogoError = () => {
    logoFailed.value = true
  }

  const brandStyle = computed(() => {
    // Tenant not loaded yet (or without colors): keep the Nova red instead of black/undefined
    if (!tenantStore.dominantColor) {
      return {
        '--brand': FALLBACK_COLOR,
        '--brand-hover': '#dc2626',
        '--brand-strong': isDark.value ? '#f87171' : '#b91c1c',
        '--brand-secondary': tenantStore.secondaryColor ? secondaryColor.value : FALLBACK_COLOR,
      }
    }

    return {
      '--brand': primaryColor.value,
      '--brand-hover': primaryDarker.value,
      '--brand-strong': isDark.value ? primaryLighter.value : primaryDarker.value,
      '--brand-secondary': tenantStore.secondaryColor ? secondaryColor.value : primaryColor.value,
    }
  })

  return {
    logoUrl,
    logoAlt,
    logoVisible,
    usesTenantLogo,
    showAppBrand,
    appBrandLogo,
    brandStyle,
    onLogoError,
  }
}
