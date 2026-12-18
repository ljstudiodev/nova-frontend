<template>
  <AuthShell :title="title">
    <!-- Verificando -->
    <div v-if="status === 'verifying'" class="py-6" data-testid="verify-loading">
      <LoadingSpinner />
      <p class="mt-4 text-center text-sm text-zinc-500 dark:text-zinc-400">
        {{ t('verify_email.verifying_message') }}
      </p>
    </div>

    <!-- Sucesso -->
    <div v-else-if="status === 'success'" class="space-y-5 text-center" data-testid="verify-success">
      <div class="mx-auto w-14 h-14 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center">
        <svg class="w-8 h-8 text-green-600 dark:text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7" />
        </svg>
      </div>
      <p class="text-sm text-zinc-600 dark:text-zinc-300">{{ t('verify_email.success_message') }}</p>
      <button type="button" class="verify-primary-button" @click="continueFlow">
        {{ t(continueLabelKey) }}
      </button>
    </div>

    <!-- Erro -->
    <div v-else class="space-y-5 text-center" data-testid="verify-error">
      <div class="mx-auto w-14 h-14 rounded-full bg-red-100 dark:bg-red-900/30 flex items-center justify-center">
        <svg class="w-8 h-8 text-red-600 dark:text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
        </svg>
      </div>
      <p class="text-sm text-zinc-600 dark:text-zinc-300">{{ t(errorKey) }}</p>
      <button type="button" class="verify-primary-button" @click="goToLogin">
        {{ t('verify_email.back_to_login') }}
      </button>
    </div>
  </AuthShell>
</template>

<script setup>
import { computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import AuthShell from '@/components/layout/AuthShell.vue'
import { LoadingSpinner } from '@/components/feedback'
import { useAuthStore } from '@/stores/auth.store'
import { useVerifyEmail } from '@/composables/useVerifyEmail'

const { t } = useI18n()
const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()

const { status, errorKey, continueLabelKey, verify, continueFlow, goToLogin } = useVerifyEmail({
  route,
  router,
  authStore,
})

const title = computed(() => t(`verify_email.title_${status.value}`))

onMounted(verify)
</script>

<style scoped>
.verify-primary-button {
  width: 100%;
  padding: 0.625rem 1rem;
  text-align: center;
  font-weight: 500;
  color: white;
  border-radius: 0.125rem;
  border: 1px solid rgb(127 29 29 / 0.2);
  background: linear-gradient(to right, rgb(185 28 28), rgb(153 27 27));
  box-shadow: 0 4px 6px -1px rgb(0 0 0 / 0.1);
  transition: all 0.2s;
}
.verify-primary-button:hover {
  background: linear-gradient(to right, rgb(153 27 27), rgb(127 29 29));
}
</style>
