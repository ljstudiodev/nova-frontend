<template>
  <div
    class="lg:bg-zinc-50 dark:lg:bg-zinc-800 min-h-screen flex items-center justify-center p-4 relative overflow-hidden transition-colors duration-300"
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
          <svg
            class="w-3 h-3 text-zinc-500 dark:text-zinc-400 transition-transform"
            :class="{ 'rotate-180': isLangOpen }"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7" />
          </svg>
        </button>
        <div
          v-if="isLangOpen"
          ref="dropdownRef"
          class="absolute right-0 mt-1 bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-lg shadow-lg overflow-hidden min-w-[130px]"
        >
          <button
            v-for="lang in languages"
            :key="lang.code"
            @click="selectLanguage(lang.code)"
            class="w-full flex items-center gap-2 px-3 py-2 text-sm transition-colors"
            :class="
              locale === lang.code
                ? 'bg-zinc-100 dark:bg-zinc-700 text-zinc-900 dark:text-zinc-100 font-semibold'
                : 'text-zinc-600 dark:text-zinc-400 hover:bg-zinc-50 dark:hover:bg-zinc-700'
            "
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
        <svg v-if="!isDark" class="w-5 h-5 text-zinc-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path
            stroke-linecap="round"
            stroke-linejoin="round"
            stroke-width="2"
            d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z"
          />
        </svg>
        <svg v-else class="w-5 h-5 text-yellow-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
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
      class="bg-white dark:bg-zinc-800 shadow-2xl w-full max-w-md flex flex-col p-8 lg:p-10 rounded-sm relative z-10 border border-zinc-100 dark:border-zinc-700 transition-all duration-500"
    >
      <div class="w-full flex flex-col space-y-6">
        <div class="relative text-center">
          <router-link
            to="/login"
            class="absolute top-0 left-0 inline-flex items-center p-1.5 rounded-md text-zinc-400 dark:text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-700 transition-all"
            :aria-label="t('auth.back_to_login')"
            data-testid="auth-shell-back"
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
          <h1 class="text-2xl font-semibold text-zinc-900 dark:text-zinc-100 mt-4">{{ title }}</h1>
          <p v-if="subtitle" class="text-sm text-zinc-500 dark:text-zinc-400 mt-1">{{ subtitle }}</p>
        </div>

        <slot />
      </div>
    </div>
  </div>
</template>

<script setup>
import { useI18n } from 'vue-i18n'
import { useLanguage } from '@/composables/useLanguage'
import { useDarkMode } from '@/composables/useDarkMode'
import { useDropdown } from '@/composables/useDropdown'

/**
 * AuthShell — moldura das telas de autenticação simples (reset de senha,
 * confirmação de e-mail): seletor de idioma, modo escuro, logo, título e um
 * cartão central. O conteúdo de cada tela entra no slot padrão.
 */
defineProps({
  title: { type: String, required: true },
  subtitle: { type: String, default: '' },
})

const { t } = useI18n()
const { locale, languages, currentLanguage, setLanguage } = useLanguage()
const { isDark, toggle: toggleDarkMode } = useDarkMode()
const { isOpen: isLangOpen, triggerRef, dropdownRef, toggle: toggleLang, close: closeLang } = useDropdown()

const selectLanguage = (code) => {
  setLanguage(code)
  closeLang()
}
</script>
