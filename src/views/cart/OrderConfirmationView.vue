<template>
  <div class="min-h-screen">
    <div class="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
      <div
        class="bg-white dark:bg-zinc-700 rounded-lg shadow-md dark:shadow-xl dark:shadow-black/25 p-8 border border-zinc-200 dark:border-zinc-600 text-center"
      >
        <div
          class="w-20 h-20 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center mx-auto mb-6"
        >
          <svg
            class="w-12 h-12 text-green-600 dark:text-green-500"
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
        </div>

        <h1 class="text-3xl font-bold text-zinc-900 dark:text-white mb-2" data-testid="confirmation-title">
          {{ onlyFree ? t('cart.enrollment_confirmed') : t('cart.payment_confirmed') }}
        </h1>

        <p class="text-zinc-600 dark:text-zinc-400 mb-8">{{ t('cart.purchase_processed') }}</p>

        <div
          v-if="orderData.freeCount > 0"
          class="mb-4 rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-left text-sm text-green-900 dark:border-green-900/50 dark:bg-green-950/30 dark:text-green-200"
          data-testid="free-enrolled-note"
        >
          {{ t('cart.free_enrolled_note', { count: orderData.freeCount }, orderData.freeCount) }}
        </div>

        <div
          v-if="orderData.simulated"
          class="mb-8 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-left text-sm text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200"
          data-testid="simulated-notice"
        >
          <p class="font-semibold">{{ t('cart.simulated_notice_title') }}</p>
          <p class="mt-1">{{ t('cart.simulated_notice') }}</p>
        </div>

        <div
          class="bg-zinc-50 dark:bg-zinc-800 rounded-lg p-6 mb-8 border border-zinc-200 dark:border-zinc-600"
        >
          <div class="grid grid-cols-2 gap-4 text-sm">
            <div class="text-left">
              <p class="text-zinc-500 dark:text-zinc-400 mb-1">{{ t('cart.order_number') }}</p>
              <p class="font-bold text-zinc-900 dark:text-white">{{ orderId }}</p>
            </div>

            <div class="text-right">
              <p class="text-zinc-500 dark:text-zinc-400 mb-1">{{ t('cart.order_date') }}</p>
              <p class="font-bold text-zinc-900 dark:text-white">{{ formattedDate }}</p>
            </div>

            <div class="text-left col-span-2 pt-4 border-t border-zinc-200 dark:border-zinc-600">
              <p class="text-zinc-500 dark:text-zinc-400 mb-1">{{ t('cart.total_amount') }}</p>
              <p class="text-2xl font-bold text-zinc-900 dark:text-white">
                R$ {{ formatPrice(orderTotal) }}
              </p>
            </div>
          </div>
        </div>

        <div class="space-y-3 mb-8">
          <div class="flex items-start gap-3 text-left">
            <svg
              class="w-6 h-6 text-green-600 dark:text-green-500 flex-shrink-0 mt-0.5"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M3 19v-8.93a2 2 0 01.89-1.664l7-4.666a2 2 0 012.22 0l7 4.666A2 2 0 0121 10.07V19M3 19a2 2 0 002 2h14a2 2 0 002-2M3 19l6.75-4.5M21 19l-6.75-4.5M3 10l6.75 4.5M21 10l-6.75 4.5m0 0l-1.14.76a2 2 0 01-2.22 0l-1.14-.76"
              />
            </svg>
            <div>
              <p class="font-medium text-zinc-900 dark:text-white mb-1">
                {{ t('cart.email_confirmation_title') }}
              </p>
              <p class="text-sm text-zinc-600 dark:text-zinc-400">
                {{ t('cart.email_confirmation_subtitle') }}
              </p>
            </div>
          </div>

          <div class="flex items-start gap-3 text-left">
            <svg
              class="w-6 h-6 text-green-600 dark:text-green-500 flex-shrink-0 mt-0.5"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"
              />
            </svg>
            <div>
              <p class="font-medium text-zinc-900 dark:text-white mb-1">{{ t('cart.courses_available_title') }}</p>
              <p class="text-sm text-zinc-600 dark:text-zinc-400">
                {{ t('cart.courses_available_subtitle') }}
              </p>
            </div>
          </div>
        </div>

        <div class="flex flex-col sm:flex-row gap-3 justify-center">
          <router-link
            to="/my-courses"
            class="px-6 py-3 bg-red-600 hover:bg-red-700 text-white font-medium rounded-lg transition-colors"
          >
            {{ t('cart.go_to_my_courses') }}
          </router-link>

          <router-link
            to="/courses"
            class="px-6 py-3 bg-zinc-200 hover:bg-zinc-300 dark:bg-zinc-600 dark:hover:bg-zinc-500 text-zinc-900 dark:text-white font-medium rounded-lg transition-colors"
          >
            {{ t('cart.continue_shopping') }}
          </router-link>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute } from 'vue-router'
import { formatPrice } from '@/lib/utils'

const { t } = useI18n()
const route = useRoute()

const orderId = computed(() => route.params.orderId || 'N/A')
// `router.push({ state })` guarda o estado em history.state — `route.state` não existe no Vue Router.
const orderData = computed(() => window.history.state?.orderData || {})
const onlyFree = computed(() => orderData.value.freeCount > 0 && !orderData.value.paidCount)
const orderTotal = computed(() => orderData.value.total || 0)

const formattedDate = computed(() => {
  if (!orderData.value.orderDate) {
    return new Date().toLocaleDateString('pt-BR')
  }

  return new Date(orderData.value.orderDate).toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  })
})

</script>
