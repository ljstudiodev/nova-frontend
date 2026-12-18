import './assets/main.css'
import 'flag-icons/css/flag-icons.min.css'

import { createApp } from 'vue'
import { createPinia } from 'pinia'

import App from './App.vue'
import router from './router'
import i18n from './i18n'
import VueMask from '@devindex/vue-mask'
import PhosphorIcons from '@phosphor-icons/vue'

import { library } from '@fortawesome/fontawesome-svg-core'
import { FontAwesomeIcon } from '@fortawesome/vue-fontawesome'
import { fas } from '@fortawesome/free-solid-svg-icons'
import { far } from '@fortawesome/free-regular-svg-icons'
import { fab } from '@fortawesome/free-brands-svg-icons'

import { useAuthStore } from './stores/auth.store'
import { useTenantStore } from './stores/tenant.store'
import logger from './lib/logger'
import { installErrorHandling } from './lib/errorHandling'
import { useDarkMode } from './composables/useDarkMode'

library.add(fas, far, fab)

// Aplica o tema salvo (classe `dark` no <html>) já na inicialização: sem isso, páginas sem layout
// (como /preferences) abertas direto ou recarregadas ficavam claras com o modo escuro ativo, porque
// só os componentes que usam useDarkMode() aplicavam o tema.
useDarkMode()

const app = createApp(App)
const pinia = createPinia()

app.use(pinia)
app.use(router)
installErrorHandling({ app, router })
app.use(i18n)
app.use(VueMask)
app.use(PhosphorIcons)
app.component('font-awesome-icon', FontAwesomeIcon)

/**
 * Inicializa aplicação:
 * 1. Carrega tenant apropriado (autenticado ou padrão)
 * 2. Verifica autenticação
 * 3. Inicia monitoramento de atividade se autenticado
 * 4. Monta aplicação
 */
async function initializeApp() {
  const authStore = useAuthStore()
  const tenantStore = useTenantStore()

  try {
    await tenantStore.loadTenant()

    authStore.checkAuth()

    if (authStore.isAuthenticated) {
      authStore.initActivityMonitoring()
      authStore.startRefreshTimers()
    } else {
    }
  } catch (error) {
    logger.error('❌ Erro ao inicializar aplicação:', error)
  } finally {
    app.mount('#app')
  }
}

initializeApp()
