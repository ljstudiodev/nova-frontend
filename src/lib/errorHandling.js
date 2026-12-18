import logger from '@/lib/logger'

export const SERVER_ERROR_ROUTE_NAME = 'server-error'
export const SERVER_ERROR_PATH = '/error'

/**
 * Fases do ciclo de vida de um componente em que uma exceção deixa a tela
 * inutilizável (não dá nem pra renderizar). Erros em handlers de evento,
 * watchers, etc. NÃO entram aqui: a página segue de pé e quem chamou decide
 * como avisar o usuário (toast, alerta), como já acontece hoje.
 */
const FATAL_COMPONENT_PHASES = new Set([
  'setup function',
  'render function',
  'created hook',
  'beforeMount hook',
  'mounted hook',
])

/**
 * O erro, capturado por `app.config.errorHandler`, ocorreu numa fase em que a
 * tela não consegue ser exibida?
 *
 * @param {string} info  O `info` que o Vue passa ao errorHandler.
 */
export const isFatalComponentError = (info) => FATAL_COMPONENT_PHASES.has(info)

/**
 * Aceita só caminhos internos do app ("/cursos?x=1"). Descarta URLs absolutas e
 * protocol-relative ("//site.com"), pra o parâmetro `from` da tela de erro não
 * virar um open redirect. Devolve '' quando o valor não é seguro.
 *
 * @param {unknown} value
 * @returns {string}
 */
export const safeInternalPath = (value) => {
  if (typeof value !== 'string') return ''
  if (!value.startsWith('/') || value.startsWith('//') || value.startsWith('/\\')) return ''
  return value
}

/**
 * Cria a função que leva o usuário à tela de erro, guardando de onde ele veio
 * (`from`) pra o botão "Tentar novamente".
 *
 * Não redireciona se o usuário já está na tela de erro: sem isso, uma falha
 * dentro dela mesma entraria em loop.
 *
 * @param {import('vue-router').Router} router
 * @returns {(fromPath?: string) => boolean}  true se redirecionou.
 */
export function createServerErrorRedirect(router) {
  return (fromPath) => {
    const current = router.currentRoute.value
    if (current.name === SERVER_ERROR_ROUTE_NAME) return false

    const from = safeInternalPath(fromPath ?? current.fullPath)

    Promise.resolve(
      router.replace({ name: SERVER_ERROR_ROUTE_NAME, query: from ? { from } : {} }),
    ).catch((error) => logger.error('❌ Não foi possível abrir a tela de erro:', error))

    return true
  }
}

/**
 * Liga o tratamento global de falhas da aplicação à tela de erro:
 *
 * - `app.config.errorHandler`: loga todo erro não tratado e, se foi na hora de
 *   montar/renderizar a tela, leva o usuário à tela de erro.
 * - `router.onError`: falha ao navegar, como o download do chunk de uma rota
 *   que falhou (típico logo após um deploy, com o navegador ainda com o app
 *   antigo em cache) ou uma exceção num guard. O `from` é a rota que ele
 *   tentava abrir.
 *
 * Erros de API (5xx) NÃO passam por aqui: seguem tratados por quem fez a
 * chamada, que mostra toast/alerta sem tirar o usuário da página.
 *
 * @param {Object} deps
 * @param {import('vue').App} deps.app
 * @param {import('vue-router').Router} deps.router
 * @param {{ error: Function }} [deps.log]
 */
export function installErrorHandling({ app, router, log = logger }) {
  const redirect = createServerErrorRedirect(router)

  app.config.errorHandler = (error, _instance, info) => {
    log.error('❌ Erro não tratado na aplicação:', info, error)
    if (isFatalComponentError(info)) redirect()
  }

  router.onError((error, to) => {
    log.error('❌ Falha ao navegar:', error)
    redirect(to?.fullPath)
  })
}
