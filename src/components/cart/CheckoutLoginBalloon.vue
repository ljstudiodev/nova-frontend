<template>
  <div
    role="status"
    class="absolute top-full mt-3 z-[70] w-72 max-w-[calc(100vw-2rem)] rounded-lg bg-zinc-800 text-left shadow-xl border border-zinc-700"
    :class="align === 'right' ? 'right-0' : 'left-1/2 -translate-x-1/2'"
    data-testid="checkout-login-balloon"
  >
    <!-- Setinha apontando pro botão de onde o balão sai -->
    <span
      aria-hidden="true"
      class="absolute -top-1.5 w-3 h-3 rotate-45 bg-zinc-800 border-l border-t border-zinc-700"
      :class="align === 'right' ? 'right-3' : 'left-1/2 -translate-x-1/2'"
      data-testid="checkout-login-balloon-arrow"
    ></span>

    <div class="relative p-4 pr-9">
      <button
        type="button"
        class="absolute top-2 right-2 p-1 rounded text-zinc-400 hover:text-zinc-50 hover:bg-zinc-700 transition-colors"
        :aria-label="t('cart.login_required_close')"
        data-testid="checkout-login-balloon-close"
        @click="$emit('dismiss')"
      >
        <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
        </svg>
      </button>

      <p class="text-sm font-semibold text-zinc-50">
        {{ t('cart.login_required_title') }}
      </p>
      <p class="mt-1 text-sm text-zinc-400">
        {{ t('cart.login_required_description') }}
      </p>
      <RouterLink
        :to="loginRoute"
        class="mt-3 inline-flex text-sm font-semibold text-red-400 hover:text-red-300 hover:underline transition-colors"
        data-testid="checkout-login-balloon-link"
      >
        {{ t('cart.login_required_action') }}
      </RouterLink>
    </div>
  </div>
</template>

<script setup>
import { RouterLink } from 'vue-router'
import { useI18n } from 'vue-i18n'

/**
 * CheckoutLoginBalloon — balão de aviso "entre pra finalizar a compra".
 *
 * Sai da barra de navegação do topo, que é sempre escura (sem variantes
 * `dark:`), então o balão usa a mesma paleta dela, em qualquer modo de cor:
 * fundo zinc-800, bordas zinc-700, texto zinc-50/zinc-400 e acento vermelho —
 * o mesmo conjunto do painel de busca que também sai dessa barra.
 *
 * Posiciona-se em `absolute` logo abaixo do elemento pai, que precisa ser
 * `relative` (o botão "Entrar", ou o do menu no mobile). `align` diz de que
 * lado ele se ancora: `center` (centralizado no pai) ou `right` (alinhado à
 * direita do pai, com a setinha perto da borda).
 *
 * Só apresentação: quem decide quando mostrar é o useCheckoutLoginBalloon.
 */
defineProps({
  loginRoute: { type: Object, required: true },
  align: { type: String, default: 'center', validator: (value) => ['center', 'right'].includes(value) },
})

defineEmits(['dismiss'])

const { t } = useI18n()
</script>
