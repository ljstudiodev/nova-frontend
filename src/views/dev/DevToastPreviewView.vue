<template>
  <div class="max-w-2xl mx-auto py-10 space-y-8">
    <div>
      <h1 class="text-xl font-semibold text-zinc-800 dark:text-zinc-100">Dev — Preview de Toasts</h1>
      <p class="text-sm text-zinc-500 dark:text-zinc-400 mt-1">
        Só existe em desenvolvimento (<code>import.meta.env.DEV</code>). Dispara os toasts reais do
        app pra revisar visualmente, no layout real (com header/banner).
      </p>
    </div>

    <section>
      <h2 class="text-xs font-semibold uppercase tracking-wide text-zinc-400 dark:text-zinc-500 mb-2">
        Variantes
      </h2>
      <div class="flex flex-wrap gap-2">
        <button
          class="px-3 py-1.5 rounded-md text-sm font-medium bg-green-600 text-white hover:bg-green-700"
          @click="success('Curso criado com sucesso.')"
        >
          Sucesso
        </button>
        <button
          class="px-3 py-1.5 rounded-md text-sm font-medium bg-red-600 text-white hover:bg-red-700"
          @click="error('Não foi possível carregar os dados. Tente novamente.')"
        >
          Erro
        </button>
        <button
          class="px-3 py-1.5 rounded-md text-sm font-medium bg-yellow-500 text-white hover:bg-yellow-600"
          @click="warning('Muitas tentativas seguidas. Aguarde um momento.')"
        >
          Atenção
        </button>
        <button
          class="px-3 py-1.5 rounded-md text-sm font-medium bg-blue-600 text-white hover:bg-blue-700"
          @click="info('Sua sessão expira em 5 minutos.')"
        >
          Info
        </button>
      </div>
    </section>

    <section>
      <h2 class="text-xs font-semibold uppercase tracking-wide text-zinc-400 dark:text-zinc-500 mb-2">
        Mensagens de erro de API (status → mensagem amigável real)
      </h2>
      <div class="flex flex-wrap gap-2">
        <button
          v-for="status in apiStatuses"
          :key="status"
          class="px-3 py-1.5 rounded-md text-sm font-medium bg-zinc-700 text-white hover:bg-zinc-600"
          @click="triggerApiError(status)"
        >
          {{ status }}
        </button>
      </div>
    </section>

    <section>
      <h2 class="text-xs font-semibold uppercase tracking-wide text-zinc-400 dark:text-zinc-500 mb-2">
        Outros cenários
      </h2>
      <div class="flex flex-wrap gap-2">
        <button
          class="px-3 py-1.5 rounded-md text-sm font-medium bg-red-600 text-white hover:bg-red-700"
          @click="error('Essa é uma mensagem de erro bem mais longa, pra ver como o card se comporta quando o texto precisa quebrar em várias linhas dentro do card do toast.')"
        >
          Erro (mensagem longa)
        </button>
        <button
          class="px-3 py-1.5 rounded-md text-sm font-medium bg-zinc-500 text-white hover:bg-zinc-600"
          @click="triggerAllVariants"
        >
          Disparar as 4 variantes juntas
        </button>
        <button
          class="px-3 py-1.5 rounded-md text-sm font-medium border border-zinc-300 dark:border-zinc-600 text-zinc-700 dark:text-zinc-200"
          @click="clear"
        >
          Limpar todos
        </button>
      </div>
    </section>
  </div>
</template>

<script setup>
import { useI18n } from 'vue-i18n'
import { useToast } from '@/composables/useToast'
import { getApiErrorMessageKey } from '@/lib/apiErrorMessages'

const { success, error, warning, info, clear } = useToast()
const { t } = useI18n()

const apiStatuses = [400, 403, 404, 409, 422, 429, 500, 502, 503, 504]

function triggerApiError(status) {
  error(t(getApiErrorMessageKey(status)), status)
}

function triggerAllVariants() {
  success('Curso criado com sucesso.')
  error('Não foi possível carregar os dados. Tente novamente.')
  warning('Muitas tentativas seguidas. Aguarde um momento.')
  info('Sua sessão expira em 5 minutos.')
}
</script>
