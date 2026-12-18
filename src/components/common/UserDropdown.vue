<template>
  <div class="relative z-[100]" ref="dropdownRef">
    <button
      @click.stop="toggleDropdown"
      class="flex items-center justify-center w-10 h-10 text-zinc-50 hover:text-zinc-400 transition-colors"
      aria-label="Menu do usuário"
    >
      <div
        class="w-10 h-10 rounded-lg bg-zinc-700 flex items-center justify-center text-sm font-bold hover:bg-zinc-600 transition-colors"
      >
        {{ userInitials }}
      </div>
    </button>

    <Transition name="dropdown">
      <div
        v-if="isOpen"
        @click.stop
        class="absolute right-0 mt-2 w-72 bg-zinc-800 border border-zinc-700 rounded-lg shadow-2xl overflow-hidden z-[100]"
      >
        <div class="p-4 bg-gradient-to-br from-zinc-800 to-zinc-900 border-b border-zinc-700">
          <div class="flex items-center gap-3">
            <div
              class="w-12 h-12 rounded-lg bg-zinc-700 flex items-center justify-center text-base font-bold text-zinc-50"
            >
              {{ userInitials }}
            </div>
            <div class="flex-1 min-w-0">
              <p class="text-sm font-semibold text-zinc-50 truncate">{{ userName }}</p>
              <p class="text-xs text-zinc-400 truncate">{{ userEmail }}</p>
            </div>
          </div>
        </div>

        <div class="py-2">
          <RouterLink
            to="/profile"
            @click="closeDropdown"
            class="flex items-center gap-3 px-4 py-2.5 text-sm text-zinc-300 hover:bg-zinc-700 hover:text-zinc-50 transition-colors"
          >
            <font-awesome-icon :icon="['fas', 'user']" class="w-4 h-4 text-zinc-400" />
            <span>{{ t('user_menu.my_profile') }}</span>
          </RouterLink>

          <RouterLink
            to="/my-courses"
            @click="closeDropdown"
            class="flex items-center gap-3 px-4 py-2.5 text-sm text-zinc-300 hover:bg-zinc-700 hover:text-zinc-50 transition-colors"
          >
            <font-awesome-icon :icon="['fas', 'book-open']" class="w-4 h-4 text-zinc-400" />
            <span>{{ t('nav.my_courses') }}</span>
          </RouterLink>

          <RouterLink
            to="/achievements"
            @click="closeDropdown"
            class="flex items-center gap-3 px-4 py-2.5 text-sm text-zinc-300 hover:bg-zinc-700 hover:text-zinc-50 transition-colors"
          >
            <font-awesome-icon :icon="['fas', 'award']" class="w-4 h-4 text-zinc-400" />
            <span>{{ t('user_menu.achievements') }}</span>
          </RouterLink>

          <RouterLink
            to="/my-certificates"
            @click="closeDropdown"
            class="flex items-center gap-3 px-4 py-2.5 text-sm text-zinc-300 hover:bg-zinc-700 hover:text-zinc-50 transition-colors"
          >
            <font-awesome-icon :icon="['fas', 'certificate']" class="w-4 h-4 text-zinc-400" />
            <span>{{ t('nav.certificates') }}</span>
          </RouterLink>

          <RouterLink
            to="/my-exam-attempts"
            @click="closeDropdown"
            class="flex items-center gap-3 px-4 py-2.5 text-sm text-zinc-300 hover:bg-zinc-700 hover:text-zinc-50 transition-colors"
          >
            <font-awesome-icon :icon="['fas', 'clipboard-check']" class="w-4 h-4 text-zinc-400" />
            <span>{{ t('nav.exam_history') }}</span>
          </RouterLink>

          <RouterLink
            to="/wishlist"
            @click="closeDropdown"
            class="flex items-center gap-3 px-4 py-2.5 text-sm text-zinc-300 hover:bg-zinc-700 hover:text-zinc-50 transition-colors"
          >
            <font-awesome-icon :icon="['fas', 'bookmark']" class="w-4 h-4 text-zinc-400" />
            <span>{{ t('user_menu.wishlist') }}</span>
          </RouterLink>

          <div class="my-2 border-t border-zinc-700"></div>

          <div class="flex items-center justify-between px-4 py-2.5">
            <div class="flex items-center gap-3">
              <font-awesome-icon :icon="['fas', 'moon']" class="w-4 h-4 text-zinc-400" />
              <span class="text-sm text-zinc-300">{{ t('user_menu.dark_mode') }}</span>
            </div>
            <ToggleSwitch v-model="isDark" />
          </div>

          <div class="relative" ref="langMenuRef">
            <button
              @click.stop="isLangOpen = !isLangOpen"
              class="w-full flex items-center justify-between px-4 py-2.5 text-sm text-zinc-300 hover:bg-zinc-700 hover:text-zinc-50 transition-colors"
            >
              <div class="flex items-center gap-3">
                <span :class="`fi fi-${currentLanguage.countryCode}`" style="font-size: 1.1rem;"></span>
                <span>{{ currentLanguage.label }}</span>
              </div>
              <svg
                class="w-4 h-4 text-zinc-400 transition-transform"
                :class="{ 'rotate-180': isLangOpen }"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7" />
              </svg>
            </button>

            <div v-if="isLangOpen" class="border-t border-zinc-700 bg-zinc-900">
              <button
                v-for="lang in languages"
                :key="lang.code"
                @click.stop="setLanguage(lang.code)"
                class="w-full flex items-center gap-3 px-6 py-2 text-sm transition-colors"
                :class="locale === lang.code
                  ? 'text-zinc-50 font-semibold bg-zinc-700'
                  : 'text-zinc-400 hover:bg-zinc-700 hover:text-zinc-50'"
              >
                <span :class="`fi fi-${lang.countryCode}`" style="font-size: 1.1rem;"></span>
                <span>{{ lang.label }}</span>
              </button>
            </div>
          </div>

          <div class="my-2 border-t border-zinc-700"></div>

          <button
            @click="handleLogout"
            class="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-red-400 hover:bg-zinc-700 hover:text-red-300 transition-colors"
          >
            <font-awesome-icon :icon="['fas', 'sign-out-alt']" class="w-4 h-4" />
            <span>{{ t('user_menu.logout') }}</span>
          </button>
        </div>
      </div>
    </Transition>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { useAuthStore } from '@/stores/auth.store'
import { useDarkMode } from '@/composables/useDarkMode'
import { useLanguage } from '@/composables/useLanguage'
import ToggleSwitch from './ToggleSwitch.vue'

const router = useRouter()
const authStore = useAuthStore()
const { isDark } = useDarkMode()
const { t } = useI18n()
const { locale, languages, currentLanguage, setLanguage: setLang } = useLanguage()

const isOpen = ref(false)
const dropdownRef = ref(null)

const isLangOpen = ref(false)
const langMenuRef = ref(null)

function setLanguage(code) {
  setLang(code)
  isLangOpen.value = false
}

const userName = computed(() => authStore.user?.name || 'Usuário')
const userEmail = computed(() => authStore.user?.email || '')
const userInitials = computed(() => {
  if (!authStore.user?.name) return 'U'
  const names = authStore.user.name.split(' ')
  if (names.length >= 2) {
    return (names[0][0] + names[1][0]).toUpperCase()
  }
  return authStore.user.name.substring(0, 2).toUpperCase()
})

const toggleDropdown = () => {
  isOpen.value = !isOpen.value
}

const closeDropdown = () => {
  isOpen.value = false
}

const handleLogout = async () => {
  try {
    await authStore.logout()
    closeDropdown()
    router.push({ name: 'login' })
  } catch {
    // logout failure is non-critical — user stays on current page
  }
}

const handleClickOutside = (event) => {
  if (dropdownRef.value && !dropdownRef.value.contains(event.target)) {
    closeDropdown()
  }
}

onMounted(() => {
  document.addEventListener('click', handleClickOutside)
})

onUnmounted(() => {
  document.removeEventListener('click', handleClickOutside)
})
</script>

<style scoped>
.dropdown-enter-active,
.dropdown-leave-active {
  transition: all 0.2s ease;
}

.dropdown-enter-from,
.dropdown-leave-to {
  opacity: 0;
  transform: translateY(-8px);
}
</style>
