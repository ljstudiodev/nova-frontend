import { computed } from 'vue'
import { useI18n } from 'vue-i18n'

const languages = [
  { code: 'pt', label: 'Português', countryCode: 'br', flag: '🇧🇷' },
  { code: 'en', label: 'English', countryCode: 'us', flag: '🇺🇸' },
  { code: 'es', label: 'Español', countryCode: 'es', flag: '🇪🇸' },
]

export function useLanguage() {
  const { locale } = useI18n()

  const currentLanguage = computed(() => languages.find((l) => l.code === locale.value) ?? languages[0])

  function setLanguage(code) {
    locale.value = code
    localStorage.setItem('locale', code)
    document.documentElement.setAttribute('lang', code)
  }

  return {
    locale,
    languages,
    currentLanguage,
    setLanguage,
  }
}
