<template>
  <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
    <h1 class="text-3xl font-bold text-zinc-800 dark:text-zinc-300 mb-2">
      {{ t('entities_catalog.title') }}
    </h1>
    <p class="text-zinc-600 dark:text-zinc-400 mb-8">{{ t('entities_catalog.subtitle') }}</p>

    <LoadingSpinner v-if="isLoading" class="py-16" />

    <AlertBox v-else-if="error" variant="error" :message="error" />

    <p
      v-else-if="entities.length === 0"
      class="py-16 text-center text-zinc-500 dark:text-zinc-400"
      data-testid="entities-empty"
    >
      {{ t('entities_catalog.empty') }}
    </p>

    <div v-else class="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
      <CatalogEntityCard v-for="entity in entities" :key="entity.id" :entity="entity" />
    </div>
  </div>
</template>

<script setup>
import { onMounted } from 'vue'
import { useI18n } from 'vue-i18n'
import { LoadingSpinner, AlertBox } from '@/components/feedback'
import { CatalogEntityCard } from '@/components/cards'
import { useEntitiesCatalog } from '@/composables/useEntitiesCatalog'

const { t } = useI18n()
const { entities, isLoading, error, loadEntities } = useEntitiesCatalog({ t })

onMounted(loadEntities)
</script>
