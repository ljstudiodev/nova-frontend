<template>
  <AuthShell :title="t('reset_password.title')" :subtitle="subtitle">
    <!-- Link sem token: não há o que redefinir -->
    <div v-if="!hasValidLink" class="space-y-5 text-center" data-testid="reset-invalid-link">
      <AlertBox variant="error" :message="t('reset_password.invalid_link')" />
      <router-link to="/login" class="auth-primary-button block">
        {{ t('reset_password.back_to_login') }}
      </router-link>
    </div>

    <!-- Sucesso -->
    <div v-else-if="isSuccess" class="space-y-5 text-center" data-testid="reset-success">
      <div class="mx-auto w-14 h-14 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center">
        <svg class="w-8 h-8 text-green-600 dark:text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7" />
        </svg>
      </div>
      <p class="text-sm text-zinc-600 dark:text-zinc-300">{{ t('reset_password.success_message') }}</p>
      <button type="button" class="auth-primary-button" @click="goToLogin">
        {{ t('reset_password.go_to_login') }}
      </button>
    </div>

    <!-- Formulário -->
    <form v-else class="space-y-5" novalidate @submit.prevent="submit">
      <AlertBox v-if="submitErrorKey" variant="error" :message="t(submitErrorKey)" />

      <div>
        <label for="reset-password" class="auth-label">{{ t('reset_password.new_password') }}</label>
        <input
          id="reset-password"
          v-model="form.password"
          type="password"
          autocomplete="new-password"
          class="auth-input"
          :class="{ 'auth-input-error': errors.password }"
          :placeholder="t('auth.password_min')"
        />
        <p v-if="errors.password" class="auth-error" data-testid="reset-error-password">
          {{ t(errors.password) }}
        </p>
      </div>

      <div>
        <label for="reset-password-confirmation" class="auth-label">{{ t('auth.confirm_password') }}</label>
        <input
          id="reset-password-confirmation"
          v-model="form.passwordConfirmation"
          type="password"
          autocomplete="new-password"
          class="auth-input"
          :class="{ 'auth-input-error': errors.passwordConfirmation }"
        />
        <p v-if="errors.passwordConfirmation" class="auth-error" data-testid="reset-error-confirmation">
          {{ t(errors.passwordConfirmation) }}
        </p>
      </div>

      <button type="submit" class="auth-primary-button" :disabled="isSubmitting">
        {{ isSubmitting ? t('reset_password.submitting') : t('reset_password.submit') }}
      </button>
    </form>
  </AuthShell>
</template>

<script setup>
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import AuthShell from '@/components/layout/AuthShell.vue'
import { AlertBox } from '@/components/feedback'
import { useResetPassword } from '@/composables/useResetPassword'

const { t } = useI18n()
const route = useRoute()
const router = useRouter()

const { form, errors, submitErrorKey, isSubmitting, isSuccess, hasValidLink, submit, goToLogin } =
  useResetPassword({ route, router })

const subtitle = computed(() =>
  hasValidLink.value && !isSuccess.value ? t('reset_password.subtitle') : '',
)
</script>

<style scoped>
.auth-label {
  display: block;
  margin-bottom: 0.5rem;
  font-size: 0.875rem;
  font-weight: 600;
  color: rgb(63 63 70);
}
:global(.dark) .auth-label {
  color: rgb(212 212 216);
}
.auth-input {
  width: 100%;
  padding: 0.625rem 1rem;
  font-size: 0.875rem;
  border: 1px solid rgb(212 212 216);
  border-radius: 0.125rem;
  background: white;
  color: rgb(24 24 27);
  outline: none;
  transition: all 0.2s;
}
.auth-input:focus {
  border-color: rgb(185 28 28);
  box-shadow: 0 0 0 2px rgb(153 27 27 / 0.7);
}
.auth-input-error {
  border-color: rgb(220 38 38);
}
:global(.dark) .auth-input {
  background: rgb(39 39 42);
  border-color: rgb(63 63 70);
  color: rgb(244 244 245);
}
.auth-error {
  margin-top: 0.375rem;
  font-size: 0.75rem;
  color: rgb(220 38 38);
}
.auth-primary-button {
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
.auth-primary-button:hover:not(:disabled) {
  background: linear-gradient(to right, rgb(153 27 27), rgb(127 29 29));
}
.auth-primary-button:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}
</style>
