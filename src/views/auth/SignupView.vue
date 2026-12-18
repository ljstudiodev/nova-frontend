<template>
  <div
    class="signup-body lg:bg-zinc-50 dark:lg:bg-zinc-800 min-h-screen flex items-center justify-center p-4 relative overflow-hidden transition-colors duration-300"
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
      class="bg-white dark:bg-zinc-800 shadow-2xl w-full lg:w-[65%] lg:max-w-4xl flex flex-col p-8 lg:p-10 rounded-sm relative z-10 border border-zinc-100 dark:border-zinc-700 transition-all duration-500 hover:dark:shadow-[0_0_60px_5px_rgba(127,29,29,0.8),0_0_100px_0px_rgba(153,27,27,0.7),0_0_130px_-5px_rgba(185,28,28,0.6),0_0_170px_-10px_rgba(220,38,38,0.5)] focus-within:dark:shadow-[0_0_60px_5px_rgba(127,29,29,0.8),0_0_100px_0px_rgba(153,27,27,0.7),0_0_130px_-5px_rgba(185,28,28,0.6),0_0_170px_-10px_rgba(220,38,38,0.5)]"
    >
      <div class="w-full flex flex-col space-y-6">
        <div class="relative text-center">
          <router-link
            to="/login"
            class="absolute top-0 left-0 inline-flex items-center p-1.5 rounded-md text-zinc-400 dark:text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-700 transition-all"
            :aria-label="t('auth.back_to_login')"
          >
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7" />
            </svg>
          </router-link>

          <img
            v-if="!isDark"
            src="/images/app/logo-light.png"
            alt="Logo"
            class="mx-auto h-10 w-auto mb-2"
          />
          <img v-else src="/images/nova/logo.png" alt="Logo" class="mx-auto h-10 w-auto mb-2" />
          <h1 class="text-2xl font-semibold text-zinc-900 dark:text-zinc-100 mt-4">{{ t('auth.create_account') }}</h1>
          <p class="text-sm text-zinc-500 dark:text-zinc-400 mt-1">
            {{ t('auth.signup_subtitle') }}
          </p>
        </div>

        <form @submit.prevent="handleSignup" class="space-y-5">
          <div class="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <div class="space-y-4">
              <div>
                <label class="block text-sm font-semibold text-zinc-700 dark:text-zinc-300 mb-2"
                  >{{ t('auth.full_name') }}</label
                >
                <input
                  ref="nameInput"
                  v-model="signupForm.fullName"
                  type="text"
                  required
                  class="w-full px-4 py-2.5 border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 rounded-sm focus:ring-2 focus:ring-red-800/70 dark:focus:ring-red-600/70 focus:border-red-700 dark:focus:border-red-600 transition-all outline-none text-sm placeholder:text-zinc-400 dark:placeholder:text-zinc-500"
                  placeholder=""
                />
              </div>

              <div>
                <label class="block text-sm font-semibold text-zinc-700 dark:text-zinc-300 mb-2"
                  >{{ t('auth.email') }}</label
                >
                <input
                  v-model="signupForm.email"
                  type="email"
                  required
                  class="w-full px-4 py-2.5 border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 rounded-sm focus:ring-2 focus:ring-red-800/70 dark:focus:ring-red-600/70 focus:border-red-700 dark:focus:border-red-600 transition-all outline-none text-sm placeholder:text-zinc-400 dark:placeholder:text-zinc-500"
                  placeholder=""
                />
              </div>
            </div>

            <div class="space-y-4">
              <div class="grid grid-cols-2 gap-4">
                <div>
                  <label class="block text-sm font-semibold text-zinc-700 dark:text-zinc-300 mb-2"
                    >CPF</label
                  >
                  <input
                    v-model="signupForm.user_doc"
                    v-maska
                    data-maska="###.###.###-##"
                    type="text"
                    required
                    class="w-full px-4 py-2.5 border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 rounded-sm focus:ring-2 focus:ring-red-800/70 dark:focus:ring-red-600/70 focus:border-red-700 dark:focus:border-red-600 transition-all outline-none text-sm placeholder:text-zinc-400 dark:placeholder:text-zinc-500"
                    placeholder="000.000.000-00"
                  />
                </div>

                <div>
                  <label class="block text-sm font-semibold text-zinc-700 dark:text-zinc-300 mb-2"
                    >{{ t('auth.phone') }}</label
                  >
                  <input
                    v-model="signupForm.phone"
                    v-maska
                    data-maska="(##) #####-####"
                    type="text"
                    required
                    class="w-full px-4 py-2.5 border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 rounded-sm focus:ring-2 focus:ring-red-800/70 dark:focus:ring-red-600/70 focus:border-red-700 dark:focus:border-red-600 transition-all outline-none text-sm placeholder:text-zinc-400 dark:placeholder:text-zinc-500"
                    placeholder="(11) 99999-9999"
                  />
                </div>
              </div>

              <div class="grid grid-cols-2 gap-4">
                <div>
                  <label class="block text-sm font-semibold text-zinc-700 dark:text-zinc-300 mb-2"
                    >{{ t('auth.password') }}</label
                  >
                  <input
                    v-model="signupForm.password"
                    type="password"
                    required
                    class="w-full px-4 py-2.5 border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 rounded-sm focus:ring-2 focus:ring-red-800/70 dark:focus:ring-red-600/70 focus:border-red-700 dark:focus:border-red-600 transition-all outline-none text-sm"
                    placeholder="••••••••"
                  />
                  <p class="text-xs text-zinc-500 dark:text-zinc-400 mt-1">{{ t('auth.password_min') }}</p>
                </div>

                <div>
                  <label class="block text-sm font-semibold text-zinc-700 dark:text-zinc-300 mb-2"
                    >{{ t('auth.confirm_password') }}</label
                  >
                  <input
                    v-model="signupForm.confirmPassword"
                    type="password"
                    required
                    class="w-full px-4 py-2.5 border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 rounded-sm focus:ring-2 focus:ring-red-800/70 dark:focus:ring-red-600/70 focus:border-red-700 dark:focus:border-red-600 transition-all outline-none text-sm"
                    placeholder="••••••••"
                  />
                </div>
              </div>
            </div>
          </div>

          <div class="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <div class="space-y-4">
              <div>
                <label class="flex items-start gap-2 cursor-pointer group">
                  <input
                    v-model="signupForm.agreeTerms"
                    type="checkbox"
                    required
                    class="w-4 h-4 mt-0.5 rounded border-zinc-300 dark:border-zinc-700 text-red-700 dark:text-red-600 focus:ring-red-500/30 cursor-pointer bg-white dark:bg-zinc-800"
                  />
                  <span
                    class="text-sm text-zinc-600 dark:text-zinc-400 group-hover:text-zinc-900 dark:group-hover:text-zinc-200 transition select-none"
                  >
                    {{ t('auth.terms_agree') }}
                    <RouterLink
                      :to="{ name: 'terms' }"
                      target="_blank"
                      rel="noopener"
                      data-testid="signup-terms-link"
                      class="text-red-700 dark:text-red-500 hover:text-red-800 dark:hover:text-red-400 font-semibold"
                    >
                      {{ t('auth.terms_of_use') }}
                    </RouterLink>
                    {{ t('auth.terms_and') }}
                    <RouterLink
                      :to="{ name: 'privacy' }"
                      target="_blank"
                      rel="noopener"
                      data-testid="signup-privacy-link"
                      class="text-red-700 dark:text-red-500 hover:text-red-800 dark:hover:text-red-400 font-semibold"
                    >
                      {{ t('auth.privacy_policy') }}
                    </RouterLink>
                  </span>
                </label>
              </div>

              <button
                type="submit"
                :disabled="loading"
                class="w-full bg-gradient-to-r from-red-700 to-red-800 dark:from-red-600 dark:to-red-700 text-white py-2.5 px-4 rounded-sm hover:from-red-800 hover:to-red-900 dark:hover:from-red-700 dark:hover:to-red-800 disabled:opacity-50 disabled:cursor-not-allowed transition-all font-medium shadow-md hover:shadow-lg border border-red-900/20 dark:border-red-800/20"
              >
                {{ loading ? t('auth.creating_account') : t('auth.create_account') }}
              </button>
            </div>

            <div class="space-y-4">
              <div class="relative flex items-center gap-3">
                <div class="flex-1 border-t border-zinc-300 dark:border-zinc-700"></div>
                <span class="text-xs text-zinc-500 dark:text-zinc-400">{{ t('auth.or') }}</span>
                <div class="flex-1 border-t border-zinc-300 dark:border-zinc-700"></div>
              </div>

              <button
                type="button"
                @click="handleGoogleSignup"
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
                {{ t('auth.signup_with_google') }}
              </button>

            </div>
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
        </form>
      </div>
    </div>
  </div>
</template>

<script setup>
import { useAuthStore } from '@/stores/auth.store'
import { useRouter, useRoute } from 'vue-router'
import { ref, computed, onMounted } from 'vue'
import { useI18n } from 'vue-i18n'
import { useLanguage } from '@/composables/useLanguage'
import { useDarkMode } from '@/composables/useDarkMode'
import { useDropdown } from '@/composables/useDropdown'
import { vMaska } from 'maska/vue'
import { useApiError } from '@/composables/useApiError'
import { ApiErrorAlert } from '@/components/feedback'

const router = useRouter()
const route = useRoute()
const authStore = useAuthStore()
const { t } = useI18n()
const { locale, languages, currentLanguage, setLanguage } = useLanguage()
const { isDark, toggle: toggleDarkMode } = useDarkMode()
const { isOpen: isLangOpen, triggerRef, dropdownRef, toggle: toggleLang, close: closeLang } = useDropdown()

const { apiError, parseError, clearError } = useApiError()
const nameInput = ref(null)
const loading = ref(false)
const frontendError = ref('')
const successMessage = ref('')

const displayError = computed(() => {
  if (frontendError.value) return { friendly: frontendError.value, raw: null }
  return apiError.value
})

function clearDisplayError() {
  frontendError.value = ''
  clearError()
}

const signupForm = ref({
  fullName: '',
  email: '',
  user_doc: '',
  phone: '',
  password: '',
  confirmPassword: '',
  agreeTerms: false,
})

function selectLanguage(code) {
  setLanguage(code)
  closeLang()
}

onMounted(() => {
  // Prefill from the homepage's quick-start hero card (HeroSection.vue),
  // which only collects name/email and hands off here for the rest.
  if (route.query.name) signupForm.value.fullName = String(route.query.name)
  if (route.query.email) signupForm.value.email = String(route.query.email)

  if (route.query.google) {
    handleGoogleSignup()
    return
  }

  nameInput.value?.focus()
})

async function handleSignup() {
  loading.value = true
  frontendError.value = ''
  clearError()
  successMessage.value = ''

  try {
    if (!signupForm.value.fullName || !signupForm.value.email || !signupForm.value.password) {
      frontendError.value = t('auth.all_fields_required')
      return
    }

    if (signupForm.value.password.length < 8) {
      frontendError.value = t('auth.password_min_error')
      return
    }

    if (signupForm.value.password !== signupForm.value.confirmPassword) {
      frontendError.value = t('auth.passwords_not_match')
      return
    }

    if (!signupForm.value.agreeTerms) {
      frontendError.value = t('auth.must_agree_terms')
      return
    }

    const cleanDoc = signupForm.value.user_doc.replace(/[.-]/g, '')
    const cleanPhone = signupForm.value.phone.replace(/[()\s-]/g, '')

    const userData = {
      name: signupForm.value.fullName,
      email: signupForm.value.email,
      password: signupForm.value.password,
      user_doc: cleanDoc,
      phone: cleanPhone,
      role: 'student',
    }

    await authStore.register(userData)

    successMessage.value = t('auth.signup_success', { name: signupForm.value.fullName })

    signupForm.value = {
      fullName: '',
      email: '',
      user_doc: '',
      phone: '',
      password: '',
      confirmPassword: '',
      agreeTerms: false,
    }

    setTimeout(() => {
      router.push({ name: 'login' })
    }, 2000)
  } catch (err) {
    parseError(err)
  } finally {
    loading.value = false
  }
}

async function handleGoogleSignup() {
  loading.value = true
  frontendError.value = ''
  clearError()
  successMessage.value = ''

  try {
    await new Promise((resolve) => setTimeout(resolve, 1200))

    successMessage.value = t('auth.google_signup_success')

    setTimeout(() => {
      router.push({ name: 'home' })
    }, 1500)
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

.signup-body {
  overflow: hidden;
}

.noise-bg {
  background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 400 400' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='3.5' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)'/%3E%3C/svg%3E");
  background-repeat: repeat;
  background-size: 200px 200px;
}
</style>
