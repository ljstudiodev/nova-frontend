<template>
  <div class="max-w-4xl">
    <h1 class="text-3xl font-bold text-zinc-800 dark:text-zinc-300 mb-6">
      {{ t('b2c.trainings.title') }}
    </h1>
    <p class="text-zinc-600 dark:text-zinc-400">
      {{ t('b2c.trainings.under_construction') }}
    </p>
  </div>
</template>

<script setup>
import { useI18n } from 'vue-i18n'
const { t } = useI18n()
</script>
