<template>
  <div class="min-h-screen">
    <PageHeader
      :title="t('cart.checkout_page_title')"
      :subtitle="t('cart.checkout_page_subtitle')"
      :show-breadcrumbs="true"
      :show-button="false"
    />

    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div v-if="cartStore.isEmpty" class="text-center py-16">
        <div
          class="bg-white dark:bg-zinc-700 rounded-lg shadow-md dark:shadow-xl dark:shadow-black/25 p-12 border border-zinc-200 dark:border-zinc-600"
        >
          <p class="text-zinc-600 dark:text-zinc-400 mb-8">
            {{ t('cart.checkout_empty_message') }}
          </p>

          <router-link
            to="/courses"
            class="inline-flex items-center gap-2 px-6 py-3 bg-zinc-700 hover:bg-zinc-800 dark:bg-zinc-600 dark:hover:bg-zinc-500 text-white font-medium rounded-lg transition-colors"
          >
            {{ t('cart.explore_courses') }}
          </router-link>
        </div>
      </div>

      <form v-else @submit.prevent="handleSubmit" class="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div class="lg:col-span-2 space-y-6">
          <div
            class="bg-white dark:bg-zinc-700 rounded-lg shadow-md dark:shadow-xl dark:shadow-black/25 p-6 border border-zinc-200 dark:border-zinc-600"
          >
            <h2 class="text-xl font-bold text-zinc-900 dark:text-white mb-6">
              {{ t('cart.payment_method') }}
            </h2>

            <div class="space-y-4">
              <div
                class="border-2 border-red-500 bg-red-50 dark:bg-red-900/10 rounded-lg p-4 cursor-pointer transition-all"
              >
                <div class="flex items-start gap-4">
                  <div class="flex items-center h-6">
                    <input
                      type="radio"
                      name="payment"
                      value="saved_card"
                      checked
                      class="w-4 h-4 text-red-600 border-zinc-300 focus:ring-red-500"
                    />
                  </div>

                  <div class="flex-1">
                    <div class="flex items-center justify-between mb-3">
                      <div class="flex items-center gap-3">
                        <svg class="w-10 h-7" viewBox="0 0 48 32" fill="none">
                          <rect width="48" height="32" rx="4" fill="#1A1F71" />
                          <circle cx="18" cy="16" r="8" fill="#EB001B" />
                          <circle cx="30" cy="16" r="8" fill="#FF5F00" />
                        </svg>
                        <div>
                          <p class="font-semibold text-zinc-900 dark:text-white">
                            {{ t('cart.credit_card') }}
                          </p>
                          <p class="text-sm text-zinc-600 dark:text-zinc-400">Mastercard</p>
                        </div>
                      </div>

                      <span
                        class="px-2 py-1 bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 text-xs font-medium rounded"
                      >
                        {{ t('cart.default') }}
                      </span>
                    </div>

                    <div class="flex items-center justify-between">
                      <div>
                        <p class="text-sm text-zinc-600 dark:text-zinc-400 mb-1">
                          {{ t('cart.card_number') }}
                        </p>
                        <p class="font-mono font-semibold text-zinc-900 dark:text-white">
                          •••• •••• •••• {{ savedCard.lastFourDigits }}
                        </p>
                      </div>

                      <div>
                        <p class="text-sm text-zinc-600 dark:text-zinc-400 mb-1 text-right">
                          {{ t('cart.card_expiry') }}
                        </p>
                        <p class="font-mono font-semibold text-zinc-900 dark:text-white">
                          {{ savedCard.expiry }}
                        </p>
                      </div>
                    </div>

                    <div class="mt-3 pt-3 border-t border-zinc-200 dark:border-zinc-600">
                      <p class="text-sm text-zinc-600 dark:text-zinc-400 mb-1">{{ t('cart.card_name') }}</p>
                      <p class="font-semibold text-zinc-900 dark:text-white">
                        {{ savedCard.name }}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              <div
                class="border-2 border-zinc-200 dark:border-zinc-600 rounded-lg p-4 cursor-not-allowed opacity-60"
              >
                <div class="flex items-start gap-4">
                  <div class="flex items-center h-6">
                    <input
                      type="radio"
                      name="payment"
                      value="new_card"
                      disabled
                      class="w-4 h-4 text-red-600 border-zinc-300"
                    />
                  </div>

                  <div class="flex-1">
                    <div class="flex items-center justify-between">
                      <div>
                        <p class="font-semibold text-zinc-900 dark:text-white mb-1">
                          {{ t('cart.add_new_card') }}
                        </p>
                        <p class="text-sm text-zinc-500 dark:text-zinc-400">
                          {{ t('cart.feature_in_development') }}
                        </p>
                      </div>

                      <svg
                        class="w-6 h-6 text-zinc-400"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          stroke-linecap="round"
                          stroke-linejoin="round"
                          stroke-width="2"
                          d="M12 4v16m8-8H4"
                        />
                      </svg>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div class="mt-6">
              <label class="flex items-start gap-3">
                <input
                  v-model="agreedToTerms"
                  type="checkbox"
                  class="mt-1 w-4 h-4 text-red-600 border-zinc-300 rounded focus:ring-red-500"
                  required
                />
                <span class="text-sm text-zinc-600 dark:text-zinc-400">
                  {{ t('cart.terms_agree_prefix') }}
                  <RouterLink
                    :to="{ name: 'terms' }"
                    target="_blank"
                    rel="noopener"
                    class="text-red-600 hover:text-red-700 font-medium"
                  >
                    {{ t('cart.terms_and_conditions') }}
                  </RouterLink>
                  {{ t('cart.terms_agree_suffix') }}
                </span>
              </label>
            </div>
          </div>

          <div
            class="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4"
          >
            <div class="flex gap-3">
              <svg
                class="w-5 h-5 text-blue-600 dark:text-blue-500 flex-shrink-0 mt-0.5"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="2"
                  d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
              <div>
                <h3 class="font-medium text-blue-800 dark:text-blue-500 mb-1">
                  {{ t('cart.demo_environment') }}
                </h3>
                <p class="text-sm text-blue-700 dark:text-blue-400">
                  {{ t('cart.demo_environment_description') }}
                </p>
              </div>
            </div>
          </div>
        </div>

        <div class="lg:col-span-1">
          <div
            class="bg-white dark:bg-zinc-700 rounded-lg shadow-md dark:shadow-xl dark:shadow-black/25 p-6 border border-zinc-200 dark:border-zinc-600 sticky top-24"
          >
            <h2 class="text-xl font-bold text-zinc-900 dark:text-white mb-6">{{ t('cart.order_summary') }}</h2>

            <div class="space-y-3 mb-6">
              <div
                v-for="item in cartStore.items"
                :key="item.id"
                class="flex items-center justify-between gap-3 text-sm"
              >
                <span class="flex min-w-0 items-center gap-3 text-zinc-600 dark:text-zinc-400">
                  <!-- miniatura da capa (some quando o curso não tem) -->
                  <span
                    v-if="item.course.thumbnail_path"
                    class="relative w-14 aspect-video flex-shrink-0 overflow-hidden rounded bg-zinc-200 dark:bg-zinc-600"
                  >
                    <CourseCover :course="item.course" />
                  </span>
                  <span class="truncate">{{ item.course.name }} ({{ item.quantity }}x)</span>
                </span>
                <span class="font-medium text-zinc-900 dark:text-white">
                  R$ {{ formatPrice(item.course.price * item.quantity) }}
                </span>
              </div>

              <div class="border-t border-zinc-200 dark:border-zinc-600 pt-3">
                <div class="flex items-center justify-between mb-2">
                  <span class="text-zinc-600 dark:text-zinc-400">{{ t('cart.subtotal') }}</span>
                  <span class="text-zinc-900 dark:text-white">
                    R$ {{ formatPrice(cartStore.subtotal) }}
                  </span>
                </div>

                <div class="flex items-center justify-between">
                  <span class="text-lg font-bold text-zinc-900 dark:text-white">{{ t('cart.total') }}</span>
                  <span class="text-2xl font-bold text-zinc-900 dark:text-white">
                    R$ {{ formatPrice(cartStore.total) }}
                  </span>
                </div>
              </div>
            </div>

            <button
              type="submit"
              :disabled="isProcessing || !agreedToTerms"
              class="w-full px-6 py-3 bg-red-600 hover:bg-red-700 disabled:bg-zinc-400 disabled:cursor-not-allowed text-white font-medium rounded-lg transition-colors mb-3"
            >
              <span v-if="isProcessing" class="flex items-center justify-center gap-2">
                <svg class="animate-spin h-5 w-5" fill="none" viewBox="0 0 24 24">
                  <circle
                    class="opacity-25"
                    cx="12"
                    cy="12"
                    r="10"
                    stroke="currentColor"
                    stroke-width="4"
                  ></circle>
                  <path
                    class="opacity-75"
                    fill="currentColor"
                    d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                  ></path>
                </svg>
                {{ t('cart.processing') }}
              </span>
              <span v-else>{{ t('cart.confirm_payment') }}</span>
            </button>

            <router-link
              to="/cart"
              class="block w-full px-6 py-3 bg-zinc-200 hover:bg-zinc-300 dark:bg-zinc-600 dark:hover:bg-zinc-500 text-zinc-900 dark:text-white text-center font-medium rounded-lg transition-colors"
            >
              {{ t('cart.back_to_cart') }}
            </router-link>

            <div class="mt-6 space-y-3 pt-6 border-t border-zinc-200 dark:border-zinc-600">
              <div class="flex items-center gap-2 text-sm text-zinc-600 dark:text-zinc-400">
                <svg
                  class="w-5 h-5 text-green-600"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    stroke-width="2"
                    d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"
                  />
                </svg>
                <span>{{ t('cart.secure_encrypted_payment') }}</span>
              </div>

              <div class="flex items-center gap-2 text-sm text-zinc-600 dark:text-zinc-400">
                <svg
                  class="w-5 h-5 text-green-600"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    stroke-width="2"
                    d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
                  />
                </svg>
                <span>{{ t('cart.immediate_access') }}</span>
              </div>
            </div>
          </div>
        </div>
      </form>
    </div>
  </div>
</template>

<script setup>
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'
import { useCartStore } from '@/stores/cart.store'
import CourseCover from '@/components/common/CourseCover.vue'
import { useUserCoursesStore } from '@/stores/userCourses.store'
import { useAuthStore } from '@/stores/auth.store'
import { useToast } from '@/composables/useToast'
import { useCheckout } from '@/composables/useCheckout'
import { formatPrice } from '@/lib/utils'
import { PageHeader } from '@/components/headers'

const { t } = useI18n()
const router = useRouter()
const cartStore = useCartStore()
const userCoursesStore = useUserCoursesStore()
const authStore = useAuthStore()
const toast = useToast()

const savedCard = {
  name: 'USUARIO TESTE',
  lastFourDigits: '1111',
  expiry: '12/25',
  brand: 'Mastercard',
}

const { agreedToTerms, isProcessing, handleSubmit: _handleSubmit } = useCheckout({
  cartStore,
  userCoursesStore,
  authStore,
  router,
  toast,
  t,
})

const handleSubmit = () => _handleSubmit(savedCard)
</script>
