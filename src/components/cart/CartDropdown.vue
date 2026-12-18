<template>
  <div class="relative" ref="dropdownRef">
    <button
      @click="toggleDropdown"
      class="flex items-center justify-center w-10 h-10 text-zinc-50 hover:text-zinc-400 transition-colors relative"
      aria-label="Carrinho de compras"
    >
      <font-awesome-icon :icon="['fas', 'shopping-cart']" class="w-5 h-5" />

      <span
        v-if="cartStore.itemsCount > 0"
        class="absolute -top-1 -right-1 w-5 h-5 bg-red-600 text-white text-xs font-bold rounded-full flex items-center justify-center"
      >
        {{ cartStore.itemsCount }}
      </span>
    </button>

    <!-- O painel sai da barra do topo, que é sempre escura (sem variantes `dark:`),
         então usa a mesma paleta dela em qualquer modo de cor: fundo zinc-800,
         bordas zinc-700, texto zinc-50/zinc-400 e acento vermelho. -->
    <Transition name="dropdown">
      <div
        v-if="isOpen"
        class="absolute right-0 mt-2 w-96 bg-zinc-800 rounded-lg shadow-xl border border-zinc-700 z-50"
      >
        <div class="p-4 border-b border-zinc-700">
          <h3 class="font-bold text-zinc-50">Carrinho de Compras</h3>
        </div>

        <div v-if="cartStore.isEmpty" class="p-8 text-center">
          <svg
            class="w-16 h-16 mx-auto text-zinc-500 mb-4"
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
          <p class="text-zinc-400">Seu carrinho está vazio</p>
        </div>

        <div v-else class="max-h-96 overflow-y-auto">
          <div class="p-4 space-y-3">
            <div
              v-for="item in cartStore.items"
              :key="item.id"
              class="flex gap-3 p-3 bg-zinc-700/50 rounded-lg"
            >
              <!-- miniatura da capa (some quando o curso não tem) -->
              <div
                v-if="item.course.thumbnail_path"
                class="relative w-16 aspect-video self-start flex-shrink-0 overflow-hidden rounded-md bg-zinc-600"
                data-testid="cart-dropdown-cover"
              >
                <CourseCover :course="item.course" />
              </div>
              <div class="flex-1 min-w-0">
                <h4 class="font-medium text-sm text-zinc-50 truncate">
                  {{ item.course.name }}
                </h4>
                <p class="text-xs text-zinc-400 mt-1">
                  Quantidade: {{ item.quantity }}
                </p>
              </div>

              <div class="flex flex-col items-end justify-between">
                <button
                  @click="removeItem(item.id)"
                  class="text-zinc-400 hover:text-red-400 transition-colors"
                >
                  <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path
                      stroke-linecap="round"
                      stroke-linejoin="round"
                      stroke-width="2"
                      d="M6 18L18 6M6 6l12 12"
                    />
                  </svg>
                </button>

                <span class="font-semibold text-sm text-zinc-50">
                  R$ {{ formatPrice(item.course.price * item.quantity) }}
                </span>
              </div>
            </div>
          </div>

          <div class="p-4 border-t border-zinc-700 bg-zinc-900/40">
            <div class="flex items-center justify-between mb-4">
              <span class="font-semibold text-zinc-50">Total:</span>
              <span class="text-xl font-bold text-zinc-50">
                R$ {{ formatPrice(cartStore.total) }}
              </span>
            </div>

            <div class="space-y-2">
              <router-link
                to="/cart"
                @click="closeDropdown"
                class="block w-full px-4 py-2 bg-zinc-700 hover:bg-zinc-600 text-zinc-50 text-center font-medium rounded-lg transition-colors"
              >
                Ver Carrinho
              </router-link>

              <router-link
                to="/checkout"
                @click="closeDropdown"
                class="block w-full px-4 py-2 bg-red-600 hover:bg-red-700 text-white text-center font-medium rounded-lg transition-colors"
              >
                Finalizar Compra
              </router-link>
            </div>
          </div>
        </div>
      </div>
    </Transition>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted } from 'vue'
import { useCartStore } from '@/stores/cart.store'
import { formatPrice } from '@/lib/utils'
import CourseCover from '@/components/common/CourseCover.vue'

const cartStore = useCartStore()

const isOpen = ref(false)
const dropdownRef = ref(null)

const toggleDropdown = () => {
  isOpen.value = !isOpen.value
}

const closeDropdown = () => {
  isOpen.value = false
}

const removeItem = (itemId) => {
  cartStore.removeItem(itemId)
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
  transform: translateY(-10px);
}
</style>
