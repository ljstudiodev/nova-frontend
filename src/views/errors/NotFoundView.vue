<template>
  <div class="flex items-center justify-center px-4 py-20">
    <div class="text-center w-full max-w-2xl">
      <img
        :src="doodleSrc"
        alt=""
        class="w-full max-w-lg max-h-[45vh] h-auto mx-auto mb-4 object-contain"
      />
      <h1 class="text-2xl font-semibold text-zinc-800 dark:text-zinc-100 mb-2">
        Não conseguimos encontrar a página que você está procurando
      </h1>
      <p class="text-zinc-500 dark:text-zinc-400 mb-8">
        Visite a
        <button
          type="button"
          class="text-red-600 dark:text-red-400 font-medium hover:underline"
          @click="openHelp"
        >
          Ajuda
        </button>
        ou
        <RouterLink to="/contact" class="text-red-600 dark:text-red-400 font-medium hover:underline">
          Suporte
        </RouterLink>
        para obter mais informações
      </p>
    </div>
  </div>
</template>

<script setup>
import { useHelp } from '@/composables/useHelp'

const { openHelp } = useHelp()
const doodleSrc = '/doodles/errors/404.svg'
</script>
