import { ref, watch } from 'vue'

const savedTheme = localStorage.getItem('theme')
const isDark = ref(
  savedTheme === 'dark' ||
  (savedTheme === null &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-color-scheme: dark)').matches),
)

export function useDarkMode() {
  const toggle = () => {
    isDark.value = !isDark.value
  }

  watch(
    isDark,
    (value) => {
      if (value) {
        document.documentElement.classList.add('dark')
        localStorage.setItem('theme', 'dark')
      } else {
        document.documentElement.classList.remove('dark')
        localStorage.setItem('theme', 'light')
      }
    },
    { immediate: true },
  )

  return {
    isDark,
    toggle,
  }
}
