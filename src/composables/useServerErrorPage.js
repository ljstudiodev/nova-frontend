import { computed } from 'vue'
import { safeInternalPath, SERVER_ERROR_PATH } from '@/lib/errorHandling'

/**
 * useServerErrorPage — ações da tela de erro genérico (ServerErrorView).
 *
 * A tela recebe em `?from=` a rota que o usuário estava abrindo quando algo
 * falhou. "Tentar novamente" recarrega essa rota por inteiro (carga completa
 * da página, não navegação do router), porque a causa mais comum é um arquivo
 * da aplicação que não baixou ou ficou desatualizado, e só um reload resolve.
 * Sem `from` válido, não há o que tentar de novo e o botão não aparece.
 *
 * @param {Object} deps
 * @param {Object} deps.route      Instância de `useRoute()`.
 * @param {Object} deps.router     Instância de `useRouter()`.
 * @param {Object} [deps.location] `window.location` (injetável pra teste).
 */
export function useServerErrorPage({ route, router, location = window.location }) {
  const retryPath = computed(() => {
    const path = safeInternalPath(route.query.from)
    // Nunca "tentar de novo" a própria tela de erro: seria um loop.
    return path.split(/[?#]/)[0] === SERVER_ERROR_PATH ? '' : path
  })

  const canRetry = computed(() => retryPath.value !== '')

  const retry = () => {
    if (canRetry.value) location.assign(retryPath.value)
  }

  const goHome = () => router.push({ name: 'home' })

  return { canRetry, retry, goHome }
}
