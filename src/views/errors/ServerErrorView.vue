<template>
  <div class="flex items-center justify-center px-4 py-20">
    <div class="text-center w-full max-w-2xl">
      <img
        :src="doodleSrc"
        alt=""
        class="w-full max-w-lg max-h-[45vh] h-auto mx-auto mb-4 object-contain"
      />
      <h1 class="text-2xl font-semibold text-zinc-800 dark:text-zinc-100 mb-2">
        {{ t('errors.page.server_title') }}
      </h1>
      <p class="text-zinc-500 dark:text-zinc-400 mb-8">
        {{ t('errors.page.server_description') }}
        <RouterLink to="/contact" class="text-red-600 dark:text-red-400 font-medium hover:underline">
          {{ t('errors.page.support') }}
        </RouterLink>
      </p>

      <div class="flex flex-col sm:flex-row items-center justify-center gap-3">
        <button
          v-if="canRetry"
          type="button"
          class="px-6 py-2.5 rounded-lg bg-zinc-800 dark:bg-zinc-100 text-white dark:text-zinc-900 text-sm font-medium hover:opacity-90 transition-opacity"
          data-testid="server-error-retry"
          @click="retry"
        >
          {{ t('errors.page.retry') }}
        </button>
        <button
          type="button"
          class="px-6 py-2.5 rounded-lg border border-zinc-300 dark:border-zinc-600 text-zinc-700 dark:text-zinc-200 text-sm font-medium hover:bg-zinc-100 dark:hover:bg-zinc-700 transition-colors"
          data-testid="server-error-home"
          @click="goHome"
        >
          {{ t('errors.page.go_home') }}
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { useServerErrorPage } from '@/composables/useServerErrorPage'

const { t } = useI18n()
const route = useRoute()
const router = useRouter()

const { canRetry, retry, goHome } = useServerErrorPage({ route, router })

const doodleSrc = '/doodles/errors/500.svg'
</script>
