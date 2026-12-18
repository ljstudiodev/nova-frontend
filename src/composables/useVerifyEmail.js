import { ref, computed } from 'vue'
import authService from '@/services/auth.service'

/**
 * useVerifyEmail — tela de confirmação de e-mail (VerifyEmailView).
 *
 * O link enviado por e-mail traz `id`, `hash`, `expires` e `signature` na query
 * string (os mesmos da rota assinada do backend). A verificação roda uma vez ao
 * abrir a tela (a view chama `verify` no mount) e passa por três estados:
 * `verifying` → `success` | `error`.
 *
 * Quando dá erro, `errorKey` aponta a mensagem (i18n) conforme o motivo: link
 * incompleto, inválido ou vencido (403/404/422), expirado (410) ou erro genérico.
 *
 * @param {Object} deps
 * @param {Object} deps.route      Instância de `useRoute()`.
 * @param {Object} deps.router     Instância de `useRouter()`.
 * @param {Object} deps.authStore  Pinia auth store (`isAuthenticated`).
 */
export function useVerifyEmail({ route, router, authStore }) {
  const status = ref('verifying')
  const errorKind = ref(null)

  const errorKey = computed(() => (errorKind.value ? `verify_email.error_${errorKind.value}` : ''))

  const verify = async () => {
    status.value = 'verifying'
    errorKind.value = null

    const { id, hash, expires, signature } = route.query
    if (!id || !hash || !expires || !signature) {
      status.value = 'error'
      errorKind.value = 'missing'
      return false
    }

    try {
      await authService.verifyEmail({ id, hash, expires, signature })
      status.value = 'success'
      return true
    } catch (err) {
      status.value = 'error'
      if (err?.status === 410) errorKind.value = 'expired'
      else if ([403, 404, 422].includes(err?.status)) errorKind.value = 'invalid'
      else errorKind.value = 'generic'
      return false
    }
  }

  // Quem já está logado continua pra home; os demais, pro login.
  const continueTo = computed(() => (authStore.isAuthenticated ? { name: 'home' } : { name: 'login' }))
  const continueLabelKey = computed(() =>
    authStore.isAuthenticated ? 'verify_email.go_to_home' : 'verify_email.go_to_login',
  )

  const goToLogin = () => router.push({ name: 'login' })
  const continueFlow = () => router.push(continueTo.value)

  return { status, errorKind, errorKey, continueLabelKey, verify, continueFlow, goToLogin }
}
