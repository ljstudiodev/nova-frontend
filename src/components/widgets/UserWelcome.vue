<template>
  <div
    class="bg-white dark:bg-zinc-800 rounded-sm shadow-md p-6 dark:shadow-2xl dark:shadow-black/40 dark:border dark:border-zinc-700/50"
  >
    <h3 class="text-xl lg:text-3xl font-bold text-zinc-800 dark:text-zinc-100">{{ t('home.welcome', { name: userName }) }}</h3>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useAuthStore } from '@/stores/auth.store'

const { t } = useI18n()
const authStore = useAuthStore()

const userName = computed(() => authStore.user?.name || t('home.user_fallback'))
</script>
