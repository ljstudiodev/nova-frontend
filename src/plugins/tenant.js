import { useTenantColors } from '@/composables/useTenantColors'

export default {
  install(app) {
    const { primaryColor, secondaryColor } = useTenantColors()

    app.config.globalProperties.$tenant = tenantStore
  },
}
