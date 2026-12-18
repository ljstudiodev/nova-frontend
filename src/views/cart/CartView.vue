<template>
  <div class="min-h-screen">
    <PageHeader
      :title="t('cart.page_title')"
      :subtitle="t('cart.page_subtitle')"
      :show-breadcrumbs="true"
      :show-button="false"
    />

    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div v-if="cartStore.isEmpty" class="text-center py-16">
        <div
          class="bg-white dark:bg-zinc-700 rounded-lg shadow-md dark:shadow-xl dark:shadow-black/25 p-12 border border-zinc-200 dark:border-zinc-600"
        >
          <svg
            class="w-24 h-24 mx-auto text-zinc-400 dark:text-zinc-500 mb-6"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z"
            />
          </svg>

          <h2 class="text-2xl font-bold text-zinc-900 dark:text-white mb-2">
            {{ t('cart.empty_title') }}
          </h2>

          <p class="text-zinc-600 dark:text-zinc-400 mb-8">
            {{ t('cart.empty_subtitle') }}
          </p>

          <router-link
            to="/courses"
            class="inline-flex items-center gap-2 px-6 py-3 bg-zinc-700 hover:bg-zinc-800 dark:bg-zinc-600 dark:hover:bg-zinc-500 text-white font-medium rounded-lg transition-colors"
          >
            <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
              />
            </svg>
            {{ t('cart.explore_courses') }}
          </router-link>
        </div>
      </div>

      <div v-else class="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div class="lg:col-span-2">
          <div
            class="bg-white dark:bg-zinc-700 rounded-lg shadow-md dark:shadow-xl dark:shadow-black/25 p-6 border border-zinc-200 dark:border-zinc-600"
          >
            <div class="flex items-center justify-between mb-6">
              <h2 class="text-xl font-bold text-zinc-900 dark:text-white">
                {{ t('cart.items_count', { count: cartStore.itemsCount }) }}
              </h2>

              <button
                @click="clearCart"
                class="text-sm text-red-600 hover:text-red-700 dark:text-red-400 dark:hover:text-red-300 font-medium transition-colors"
              >
                {{ t('cart.clear_cart') }}
              </button>
            </div>

            <div class="space-y-4">
              <CartItem
                v-for="item in cartStore.items"
                :key="item.id"
                :item="item"
                @remove="removeItem"
                @update-quantity="updateQuantity"
              />
            </div>
          </div>
        </div>

        <div class="lg:col-span-1">
          <div
            class="bg-white dark:bg-zinc-700 rounded-lg shadow-md dark:shadow-xl dark:shadow-black/25 p-6 border border-zinc-200 dark:border-zinc-600 sticky top-24"
          >
            <h2 class="text-xl font-bold text-zinc-900 dark:text-white mb-6">{{ t('cart.order_summary') }}</h2>

            <div class="space-y-3 mb-6">
              <div class="flex items-center justify-between text-zinc-600 dark:text-zinc-400">
                <span>{{ t('cart.subtotal') }}</span>
                <span>R$ {{ formatPrice(cartStore.subtotal) }}</span>
              </div>

              <div class="flex items-center justify-between text-zinc-600 dark:text-zinc-400">
                <span>{{ t('cart.discounts') }}</span>
                <span>R$ 0,00</span>
              </div>

              <!-- Voucher section -->
              <div v-if="VOUCHER_ENABLED" class="pt-1">
                <!-- Applied voucher badge -->
                <div
                  v-if="cartStore.appliedVoucher"
                  class="flex items-center justify-between bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-700 rounded-lg px-3 py-2"
                >
                  <div class="flex items-center gap-2">
                    <svg class="w-4 h-4 text-green-600 dark:text-green-400 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
                    </svg>
                    <span class="text-sm font-semibold text-green-700 dark:text-green-400 tracking-wider">
                      {{ cartStore.appliedVoucher.code }}
                    </span>
                  </div>
                  <button
                    @click="cartStore.removeVoucher()"
                    class="text-green-600 dark:text-green-400 hover:text-red-600 dark:hover:text-red-400 transition-colors ml-2"
                    :title="t('cart.remove_voucher')"
                  >
                    <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>

                <!-- Voucher input -->
                <div v-else>
                  <div class="flex gap-2">
                    <input
                      v-model="voucherCode"
                      type="text"
                      :placeholder="t('cart.voucher_placeholder')"
                      class="flex-1 min-w-0 px-3 py-2 text-sm bg-white dark:bg-zinc-600 border border-zinc-300 dark:border-zinc-500 rounded-lg focus:outline-none focus:ring-2 focus:ring-offset-0 text-zinc-900 dark:text-zinc-50 placeholder-zinc-400 dark:placeholder-zinc-400 transition-colors"
                      :class="voucherError ? 'border-red-400 dark:border-red-500' : 'focus:border-transparent'"
                      @keydown.enter="applyVoucher"
                      :disabled="cartStore.voucherLoading"
                    />
                    <button
                      @click="applyVoucher"
                      :disabled="cartStore.voucherLoading || !voucherCode.trim()"
                      class="px-3 py-2 text-sm font-medium rounded-lg transition-colors whitespace-nowrap flex items-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed"
                      :style="{ backgroundColor: primaryColor, color: '#fff' }"
                    >
                      <svg v-if="cartStore.voucherLoading" class="w-4 h-4 animate-spin" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                      </svg>
                      <span>{{ t('cart.apply_voucher') }}</span>
                    </button>
                  </div>
                  <p v-if="voucherError" class="mt-1.5 text-xs text-red-600 dark:text-red-400 flex items-center gap-1">
                    <svg class="w-3.5 h-3.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    {{ voucherError }}
                  </p>
                </div>
              </div>

              <div class="border-t border-zinc-200 dark:border-zinc-600 pt-3">
                <div class="flex items-center justify-between">
                  <span class="text-lg font-bold text-zinc-900 dark:text-white">{{ t('cart.total') }}</span>
                  <span class="text-2xl font-bold text-zinc-900 dark:text-white">
                    R$ {{ formatPrice(cartStore.total) }}
                  </span>
                </div>
              </div>
            </div>

            <router-link
              to="/checkout"
              class="block w-full px-6 py-3 bg-red-600 hover:bg-red-700 text-white text-center font-medium rounded-lg transition-colors mb-3"
            >
              {{ t('cart.checkout') }}
            </router-link>

            <router-link
              to="/courses"
              class="block w-full px-6 py-3 bg-zinc-200 hover:bg-zinc-300 dark:bg-zinc-600 dark:hover:bg-zinc-500 text-zinc-900 dark:text-white text-center font-medium rounded-lg transition-colors"
            >
              {{ t('cart.continue_shopping') }}
            </router-link>

            <div class="mt-6 pt-6 border-t border-zinc-200 dark:border-zinc-600">
              <div class="flex items-start gap-3 text-sm text-zinc-600 dark:text-zinc-400">
                <svg
                  class="w-5 h-5 flex-shrink-0 mt-0.5"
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
                <div>
                  <p class="font-medium text-zinc-900 dark:text-white mb-1">{{ t('cart.secure_purchase') }}</p>
                  <p>{{ t('cart.secure_purchase_subtitle') }}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'
import { useCartStore } from '@/stores/cart.store'
import { useTenantColors } from '@/composables/useTenantColors'
import { formatPrice } from '@/lib/utils'
import { PageHeader } from '@/components/headers'
import { CartItem } from '@/components/cart'
import { VOUCHER_ENABLED } from '@/config/features'

const { t } = useI18n()
const router = useRouter()
const cartStore = useCartStore()
const { primaryColor } = useTenantColors()

const voucherCode = ref('')
const voucherError = ref('')

const applyVoucher = async () => {
  voucherError.value = ''
  const result = await cartStore.applyVoucher(voucherCode.value)
  if (result.success) {
    voucherCode.value = ''
  } else {
    voucherError.value = result.error || t('cart.voucher_error')
  }
}

const removeItem = (itemId) => {
  cartStore.removeItem(itemId)
}

const updateQuantity = (itemId, quantity) => {
  cartStore.updateQuantity(itemId, quantity)
}

const clearCart = () => {
  if (confirm(t('cart.clear_cart_confirm'))) {
    cartStore.clearCart()
  }
}
</script>
