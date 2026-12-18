import { ref, computed } from 'vue'
import authService from '@/services/auth.service'

const MIN_PASSWORD_LENGTH = 8

/**
 * useResetPassword — tela de redefinição de senha (ResetPasswordView).
 *
 * O link enviado por e-mail traz `token` (e `email`) na query string. Sem
 * `token`, o link é considerado inválido e o formulário nem aparece.
 *
 * Mensagens de erro são guardadas como chaves i18n (a view traduz), assim
 * elas re-traduzem sozinhas ao trocar o idioma.
 *
 * O envio vai para `POST /reset-password` (`authService.resetPassword`). Erro 422 é tratado como link
 * inválido ou expirado; qualquer outro erro mostra a mensagem genérica.
 *
 * @param {Object} deps
 * @param {Object} deps.route   Instância de `useRoute()`.
 * @param {Object} deps.router  Instância de `useRouter()`.
 */
export function useResetPassword({ route, router }) {
  const token = computed(() => route.query.token || '')
  const email = computed(() => route.query.email || '')
  const hasValidLink = computed(() => !!token.value)

  const form = ref({ password: '', passwordConfirmation: '' })
  const errors = ref({})
  const submitErrorKey = ref('')
  const isSubmitting = ref(false)
  const isSuccess = ref(false)

  const validate = () => {
    const next = {}

    if (!form.value.password) {
      next.password = 'reset_password.error_password_required'
    } else if (form.value.password.length < MIN_PASSWORD_LENGTH) {
      next.password = 'auth.password_min_error'
    }

    if (form.value.password !== form.value.passwordConfirmation) {
      next.passwordConfirmation = 'auth.passwords_not_match'
    }

    errors.value = next
    return Object.keys(next).length === 0
  }

  const submit = async () => {
    submitErrorKey.value = ''

    if (!hasValidLink.value || !validate()) return false

    isSubmitting.value = true
    try {
      await authService.resetPassword({
        token: token.value,
        email: email.value,
        password: form.value.password,
        password_confirmation: form.value.passwordConfirmation,
      })
      isSuccess.value = true
      return true
    } catch (err) {
      submitErrorKey.value =
        err?.status === 422 ? 'reset_password.error_expired' : 'reset_password.error_generic'
      return false
    } finally {
      isSubmitting.value = false
    }
  }

  const goToLogin = () => router.push({ name: 'login' })

  return {
    form,
    errors,
    submitErrorKey,
    isSubmitting,
    isSuccess,
    hasValidLink,
    submit,
    goToLogin,
  }
}
