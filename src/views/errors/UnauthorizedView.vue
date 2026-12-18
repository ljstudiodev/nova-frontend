<template>
  <div class="flex items-center justify-center px-4 py-20">
    <div class="text-center w-full max-w-2xl">
      <img
        :src="doodleSrc"
        alt=""
        class="w-full max-w-lg max-h-[45vh] h-auto mx-auto mb-4 object-contain"
      />
      <h1 class="text-2xl font-semibold text-zinc-800 dark:text-zinc-100 mb-2">
        Você não tem permissão para acessar essa página
      </h1>
      <p class="text-zinc-500 dark:text-zinc-400 mb-8">
        Se acredita que isso é um engano, fale com um administrador ou visite o
        <RouterLink to="/contact" class="text-red-600 dark:text-red-400 font-medium hover:underline">
          Suporte
        </RouterLink>
      </p>
      <button
        class="px-6 py-2.5 rounded-lg bg-zinc-800 dark:bg-zinc-100 text-white dark:text-zinc-900 text-sm font-medium hover:opacity-90 transition-opacity"
        @click="router.back()"
      >
        Voltar
      </button>
    </div>
  </div>
</template>

<script setup>
import { useRouter } from 'vue-router'

const router = useRouter()
const doodleSrc = '/doodles/errors/403.svg'
</script>
