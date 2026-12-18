<template>
  <div
    class="login-body lg:bg-zinc-50 dark:lg:bg-zinc-800 min-h-screen flex items-center justify-center p-4 relative overflow-hidden transition-colors duration-300"
  >
    <div class="fixed top-4 right-4 flex items-center gap-2 z-20">
      <div class="relative">
        <button
          ref="triggerRef"
          @click="toggleLang"
          class="p-2.5 rounded-lg bg-zinc-100 dark:bg-zinc-700 hover:bg-zinc-200 dark:hover:bg-zinc-600 transition-all shadow-md flex items-center gap-1.5"
          :aria-label="t('auth.language')"
        >
          <span :class="`fi fi-${currentLanguage.countryCode}`" style="font-size: 1rem;"></span>
          <svg class="w-3 h-3 text-zinc-500 dark:text-zinc-400 transition-transform" :class="{ 'rotate-180': isLangOpen }" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7" />
          </svg>
        </button>
        <div v-if="isLangOpen" ref="dropdownRef" class="absolute right-0 mt-1 bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-lg shadow-lg overflow-hidden min-w-[130px]">
          <button
            v-for="lang in languages"
            :key="lang.code"
            @click="selectLanguage(lang.code)"
            class="w-full flex items-center gap-2 px-3 py-2 text-sm transition-colors"
            :class="locale === lang.code
              ? 'bg-zinc-100 dark:bg-zinc-700 text-zinc-900 dark:text-zinc-100 font-semibold'
              : 'text-zinc-600 dark:text-zinc-400 hover:bg-zinc-50 dark:hover:bg-zinc-700'"
          >
            <span :class="`fi fi-${lang.countryCode}`" style="font-size: 1rem;"></span>
            {{ lang.label }}
          </button>
        </div>
      </div>

      <button
        @click="toggleDarkMode"
        class="p-2.5 rounded-lg bg-zinc-100 dark:bg-zinc-700 hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-all shadow-md"
        aria-label="Toggle dark mode"
      >
        <svg
          v-if="!isDark"
          class="w-5 h-5 text-zinc-700"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            stroke-linecap="round"
            stroke-linejoin="round"
            stroke-width="2"
            d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z"
          />
        </svg>
        <svg
          v-else
          class="w-5 h-5 text-yellow-400"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            stroke-linecap="round"
            stroke-linejoin="round"
            stroke-width="2"
            d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z"
          />
        </svg>
      </button>
    </div>

    <div
      class="bg-white dark:bg-zinc-800 shadow-2xl w-full lg:w-[28%] lg:max-w-md flex flex-col p-8 lg:p-10 rounded-sm relative z-10 border border-zinc-100 dark:border-zinc-700 transition-all duration-500 hover:dark:shadow-[0_0_60px_5px_rgba(127,29,29,0.6),0_0_100px_0px_rgba(153,27,27,0.5),0_0_130px_-5px_rgba(185,28,28,0.4),0_0_170px_-10px_rgba(220,38,38,0.5)] focus-within:dark:shadow-[0_0_60px_5px_rgba(127,29,29,0.8),0_0_100px_0px_rgba(153,27,27,0.7),0_0_130px_-5px_rgba(185,28,28,0.6),0_0_170px_-10px_rgba(220,38,38,0.5)]"
    >
      <div class="w-full flex flex-col space-y-6">
        <div class="text-center">
          <img
            v-if="!isDark"
            src="/images/app/logo-light.png"
            alt="Logo"
            class="mx-auto h-10 w-auto mb-2"
          />
          <img v-else src="/images/nova/logo.png" alt="Logo" class="mx-auto h-10 w-auto mb-2" />
          <h1 v-if="isLogin" class="text-2xl font-semibold text-zinc-900 dark:text-zinc-100 mt-4">
            {{ t('auth.welcome_back') }}
          </h1>
          <h1 v-if="isForgot" class="text-2xl font-semibold text-zinc-900 dark:text-zinc-100 mt-4">
            {{ recoverySent ? t('auth.check_your_email') : t('auth.recover_password') }}
          </h1>
          <p v-if="isLogin" class="text-sm text-zinc-500 dark:text-zinc-400 mt-1">
            {{ t('auth.login_subtitle') }}
          </p>
          <p v-if="isForgot && !recoverySent" class="text-sm text-zinc-500 dark:text-zinc-400 mt-1">
            {{ t('auth.forgot_subtitle') }}
          </p>
        </div>

        <div v-if="isLogin" class="space-y-5">
          <div class="space-y-4">
            <div>
              <label class="block text-sm font-semibold text-zinc-700 dark:text-zinc-300 mb-2"
                >{{ t('auth.email') }}</label
              >
              <input
                ref="emailInput"
                v-model="credentials.email"
                type="email"
                required
                class="w-full px-4 py-2.5 border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 rounded-sm focus:ring-2 focus:ring-red-800/70 dark:focus:ring-red-600/70 focus:border-red-700 dark:focus:border-red-600 transition-all outline-none text-sm placeholder:text-zinc-400 dark:placeholder:text-zinc-500"
                placeholder=""
                @keyup.enter="handleLogin"
              />
            </div>

            <div>
              <label class="block text-sm font-semibold text-zinc-700 dark:text-zinc-300 mb-2"
                >{{ t('auth.password') }}</label
              >
              <input
                ref="passwordInput"
                v-model="credentials.password"
                type="password"
                required
                class="w-full px-4 py-2.5 border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 rounded-sm focus:ring-2 focus:ring-red-800/70 dark:focus:ring-red-600/70 focus:border-red-700 dark:focus:border-red-600 transition-all outline-none text-sm"
                placeholder="••••••••"
                @keyup.enter="handleLogin"
              />
            </div>
          </div>

          <div class="flex items-center justify-between text-sm">
            <label class="flex items-center gap-2 cursor-pointer group">
              <input
                v-model="credentials.remember"
                type="checkbox"
                class="w-4 h-4 rounded border-zinc-300 dark:border-zinc-700 text-red-700 dark:text-red-600 focus:ring-red-500/30 cursor-pointer bg-white dark:bg-zinc-800"
              />
              <span
                class="text-zinc-600 dark:text-zinc-400 group-hover:text-zinc-900 dark:group-hover:text-zinc-200 transition select-none"
                >{{ t('auth.remember_me') }}</span
              >
            </label>
            <button
              type="button"
              @click="switchTab('forgot')"
              class="text-red-700 dark:text-red-500 hover:text-red-800 dark:hover:text-red-400 font-semibold transition"
            >
              {{ t('auth.forgot_password') }}
            </button>
          </div>

          <button
            @click="handleLogin"
            :disabled="loading"
            class="w-full bg-gradient-to-r from-red-700 to-red-800 dark:from-red-600 dark:to-red-700 text-white py-2.5 px-4 rounded-sm hover:from-red-800 hover:to-red-900 dark:hover:from-red-700 dark:hover:to-red-800 disabled:opacity-50 disabled:cursor-not-allowed transition-all font-medium shadow-md hover:shadow-lg border border-red-900/20 dark:border-red-800/20"
          >
            {{ loading ? t('auth.logging_in') : t('auth.login') }}
          </button>

          <div class="relative flex items-center gap-3">
            <div class="flex-1 border-t border-zinc-300 dark:border-zinc-700"></div>
            <span class="text-xs text-zinc-500 dark:text-zinc-400">{{ t('auth.or') }}</span>
            <div class="flex-1 border-t border-zinc-300 dark:border-zinc-700"></div>
          </div>

          <button
            type="button"
            @click="handleGoogleLogin"
            :disabled="loading"
            class="w-full flex items-center justify-center gap-3 bg-white dark:bg-zinc-800 border-2 border-zinc-300 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 py-2.5 px-4 rounded-sm hover:bg-zinc-50 dark:hover:bg-zinc-750 hover:border-zinc-400 dark:hover:border-zinc-600 disabled:opacity-50 disabled:cursor-not-allowed transition-all font-medium group hover:shadow-md"
          >
            <svg class="w-5 h-5 group-hover:scale-110 transition-transform" viewBox="0 0 24 24">
              <path
                fill="#4285F4"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              />
              <path
                fill="#34A853"
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              />
              <path
                fill="#FBBC05"
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
              />
              <path
                fill="#EA4335"
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
              />
            </svg>
            Google
          </button>

          <div class="text-center">
            <p class="text-sm text-zinc-600 dark:text-zinc-400">
              {{ t('auth.no_account') }}
              <router-link
                to="/signup"
                class="text-red-700 dark:text-red-500 hover:text-red-800 dark:hover:text-red-400 font-semibold tracking-tight transition ml-1"
              >
                {{ t('auth.create_account') }}
              </router-link>
            </p>
          </div>

          <ApiErrorAlert :error="displayError" @dismiss="clearDisplayError" />
          <div v-if="successMessage" class="animate-fadeIn">
            <div
              class="text-green-700 dark:text-green-400 text-sm text-center p-3 bg-green-50 dark:bg-green-950/30 rounded-sm border border-green-200 dark:border-green-900/50 font-medium flex items-center justify-center gap-2"
            >
              <svg class="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                <path
                  fill-rule="evenodd"
                  d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                  clip-rule="evenodd"
                />
              </svg>
              {{ successMessage }}
            </div>
          </div>
        </div>

        <!-- Confirmação: depois de enviar, a tela inteira troca — sem formulário. -->
        <div v-if="isForgot && recoverySent" class="space-y-5 animate-fadeIn">
          <div class="flex justify-center">
            <div class="w-14 h-14 rounded-full bg-green-50 dark:bg-green-950/30 flex items-center justify-center">
              <svg class="w-7 h-7 text-green-700 dark:text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="2"
                  d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
                />
              </svg>
            </div>
          </div>
          <p class="text-sm text-center text-zinc-600 dark:text-zinc-400 leading-relaxed">
            {{ t('auth.recovery_sent_description', { email: sentEmail }) }}
          </p>

          <button
            type="button"
            @click="handleForgotPassword"
            :disabled="loading"
            class="w-full bg-gradient-to-r from-red-700 to-red-800 dark:from-red-600 dark:to-red-700 text-white py-2.5 px-4 rounded-sm hover:from-red-800 hover:to-red-900 dark:hover:from-red-700 dark:hover:to-red-800 disabled:opacity-50 disabled:cursor-not-allowed transition-all font-medium shadow-md hover:shadow-lg border border-red-900/20 dark:border-red-800/20"
          >
            {{ loading ? t('auth.sending') : t('auth.resend_recovery_email') }}
          </button>

          <button
            type="button"
            @click="switchTab('login')"
            class="w-full text-red-700 dark:text-red-500 py-2.5 px-4 rounded-sm hover:bg-red-50 dark:hover:bg-red-950/30 transition-all font-medium border-2 border-zinc-300 dark:border-zinc-700 hover:border-red-300 dark:hover:border-red-800"
          >
            {{ t('auth.back_to_login') }}
          </button>

          <ApiErrorAlert :error="displayError" @dismiss="clearDisplayError" />
          <div v-if="successMessage" class="animate-fadeIn">
            <div
              class="text-green-700 dark:text-green-400 text-sm text-center p-3 bg-green-50 dark:bg-green-950/30 rounded-sm border border-green-200 dark:border-green-900/50 font-medium"
            >
              {{ successMessage }}
            </div>
          </div>
        </div>

        <div v-else-if="isForgot" class="space-y-5">
          <div
            class="bg-gradient-to-br from-red-50 to-orange-50 dark:from-red-950/20 dark:to-orange-950/20 border border-red-200 dark:border-red-900/50 rounded-sm p-4"
          >
            <div class="flex items-start gap-3">
              <div class="flex-shrink-0 mt-0.5">
                <svg
                  class="w-5 h-5 text-red-700 dark:text-red-500"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    stroke-width="2"
                    d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                  ></path>
                </svg>
              </div>
              <div>
                <h3 class="text-sm font-semibold text-red-900 dark:text-red-400 mb-1">
                  {{ t('auth.password_recovery_title') }}
                </h3>
                <p class="text-xs text-red-800 dark:text-red-500 leading-relaxed">
                  {{ t('auth.forgot_description') }}
                </p>
              </div>
            </div>
          </div>

          <div>
            <label class="block text-sm font-semibold text-zinc-700 dark:text-zinc-300 mb-2"
              >{{ t('auth.email') }}</label
            >
            <input
              ref="forgotEmailInput"
              v-model="forgotForm.email"
              type="email"
              required
              class="w-full px-4 py-2.5 border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 rounded-sm focus:ring-2 focus:ring-red-800/70 dark:focus:ring-red-600/70 focus:border-red-700 dark:focus:border-red-600 transition-all outline-none text-sm placeholder:text-zinc-400 dark:placeholder:text-zinc-500"
              placeholder=""
              @keyup.enter="handleForgotPassword"
            />
          </div>

          <button
            @click="handleForgotPassword"
            :disabled="loading"
            class="w-full bg-gradient-to-r from-red-700 to-red-800 dark:from-red-600 dark:to-red-700 text-white py-2.5 px-4 rounded-sm hover:from-red-800 hover:to-red-900 dark:hover:from-red-700 dark:hover:to-red-800 disabled:opacity-50 disabled:cursor-not-allowed transition-all font-medium shadow-md hover:shadow-lg border border-red-900/20 dark:border-red-800/20"
          >
            {{ loading ? t('auth.sending') : t('auth.send_recovery_link') }}
          </button>

          <button
            type="button"
            @click="switchTab('login')"
            class="w-full text-red-700 dark:text-red-500 py-2.5 px-4 rounded-sm hover:bg-red-50 dark:hover:bg-red-950/30 transition-all font-medium border-2 border-zinc-300 dark:border-zinc-700 hover:border-red-300 dark:hover:border-red-800"
          >
            {{ t('auth.back_to_login') }}
          </button>

          <ApiErrorAlert :error="displayError" @dismiss="clearDisplayError" />
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { useAuthStore } from '@/stores/auth.store'
import authService from '@/services/auth.service'
import { useRouter } from 'vue-router'
import { ref, computed, onMounted, watch, nextTick } from 'vue'
import { useI18n } from 'vue-i18n'
import { useLanguage } from '@/composables/useLanguage'
import { useDarkMode } from '@/composables/useDarkMode'
import { useDropdown } from '@/composables/useDropdown'
import { useApiError } from '@/composables/useApiError'
import { ApiErrorAlert } from '@/components/feedback'

const router = useRouter()
const authStore = useAuthStore()
const { t } = useI18n()
const { locale, languages, currentLanguage, setLanguage } = useLanguage()
const { isDark, toggle: toggleDarkMode } = useDarkMode()
const { isOpen: isLangOpen, triggerRef, dropdownRef, toggle: toggleLang, close: closeLang } = useDropdown()

const { apiError, parseError, clearError } = useApiError()

const isLogin = ref(true)
const isForgot = ref(false)
const emailInput = ref(null)
const passwordInput = ref(null)
const forgotEmailInput = ref(null)
const loading = ref(false)
const frontendErrorKey = ref('')  // stores i18n key so the message re-translates on locale change
const successMessage = ref('')
const recoverySent = ref(false)
const sentEmail = ref('')

const displayError = computed(() => {
  // Reading locale.value explicitly registers it as a reactive dependency,
  // so this computed re-runs whenever the language changes and the message re-translates.
  // eslint-disable-next-line no-unused-expressions
  locale.value
  if (frontendErrorKey.value) return { friendly: t(frontendErrorKey.value), raw: null }
  return apiError.value
})

function clearDisplayError() {
  frontendErrorKey.value = ''
  clearError()
}

// "Lembrar e-mail" only ever remembers the email — never the password.
// That's the browser's own (encrypted, XSS-proof) password manager's job.
const rememberedEmail = authService.getRememberedEmail()
const credentials = ref({
  email: rememberedEmail,
  password: '',
  remember: !!rememberedEmail,
})

const forgotForm = ref({
  email: '',
})

function selectLanguage(code) {
  setLanguage(code)
  closeLang()
}

onMounted(() => {
  if (credentials.value.email) {
    passwordInput.value?.focus()
  } else {
    emailInput.value?.focus()
  }
})

watch(isForgot, async (newValue) => {
  if (newValue) {
    await nextTick()
    forgotEmailInput.value?.focus()
  }
})

watch(isLogin, async (newValue) => {
  if (newValue) {
    await nextTick()
    emailInput.value?.focus()
  }
})

function switchTab(tab) {
  isLogin.value = tab === 'login'
  isForgot.value = tab === 'forgot'
  frontendErrorKey.value = ''
  clearError()
  successMessage.value = ''
  recoverySent.value = false
  sentEmail.value = ''
}

async function handleLogin() {
  loading.value = true
  frontendErrorKey.value = ''
  clearError()
  successMessage.value = ''

  try {
    if (!credentials.value.email || !credentials.value.password) {
      frontendErrorKey.value = 'auth.email_password_required'
      return
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(credentials.value.email)) {
      frontendErrorKey.value = 'auth.invalid_email_format'
      return
    }

    await authStore.login(credentials.value)

    authService.setRememberedEmail(credentials.value.remember ? credentials.value.email : '')

    successMessage.value = t('auth.login_success')

    // Sem preferências ainda, o usuário passa por /preferences primeiro — o
    // redirect original vai junto na query pra usePreferences.js mandar ele
    // pra lá (não pra home) depois de preencher ou pular essa etapa.
    const pendingRedirect = router.currentRoute.value.query.redirect

    // `hasPreferences` já vem desembrulhado pelo Pinia (não usar `.value`).
    const redirectTo = authStore.hasPreferences
      ? pendingRedirect || '/'
      : { path: '/preferences', query: pendingRedirect ? { redirect: pendingRedirect } : {} }

    setTimeout(() => {
      router.push(redirectTo)
    }, 1000)
  } catch (err) {
    // 401 on the login page means wrong credentials, not an expired session
    if (err?.status === 401) {
      frontendErrorKey.value = 'auth.invalid_credentials'
    } else {
      parseError(err)
    }
  } finally {
    loading.value = false
  }
}

async function handleForgotPassword() {
  loading.value = true
  frontendErrorKey.value = ''
  clearError()
  successMessage.value = ''

  try {
    // No reenvio o formulário já não existe: usa o e-mail guardado no envio.
    const email = recoverySent.value ? sentEmail.value : forgotForm.value.email
    if (!email) {
      frontendErrorKey.value = 'auth.email_required'
      return
    }

    await authService.forgotPassword(email)

    if (recoverySent.value) {
      successMessage.value = t('auth.recovery_email_resent', { email })
    } else {
      sentEmail.value = email
      recoverySent.value = true
    }
    forgotForm.value.email = ''
  } catch (err) {
    parseError(err)
  } finally {
    loading.value = false
  }
}

async function handleGoogleLogin() {
  loading.value = true
  frontendErrorKey.value = ''
  clearError()
  successMessage.value = ''

  try {
    await new Promise((resolve) => setTimeout(resolve, 1200))

    successMessage.value = t('auth.google_login_success')
  } catch (err) {
    parseError(err)
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
@keyframes shake {
  0%,
  100% {
    transform: translateX(0);
  }
  25% {
    transform: translateX(-10px);
  }
  75% {
    transform: translateX(10px);
  }
}

@keyframes fadeIn {
  from {
    opacity: 0;
    transform: translateY(-10px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.animate-shake {
  animation: shake 0.5s ease-in-out;
}

.animate-fadeIn {
  animation: fadeIn 0.5s ease-out;
}

.login-body {
  overflow: hidden;
}

.noise-bg {
  background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 400 400' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='3.5' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)'/%3E%3C/svg%3E");
  background-repeat: repeat;
  background-size: 200px 200px;
}
</style>
