<template>
  <article
    class="rounded-lg overflow-hidden bg-white dark:bg-zinc-700 border border-zinc-200 dark:border-zinc-600 shadow-sm hover:shadow-md transition-shadow"
    data-testid="catalog-entity-card"
  >
    <div
      class="h-32 flex items-center justify-center p-6"
      :style="{ background: entity.dominant_color || '#f3f4f6' }"
    >
      <div
        class="w-20 h-20 rounded-lg bg-white dark:bg-zinc-600 shadow-lg flex items-center justify-center p-2.5 border-2 border-white/50"
      >
        <BlobImg
          v-if="entity.logo && !logoError"
          :stored="entity.logo"
          :origin-id="entity.id"
          origin="entities"
          input-alias="logo"
          :alt="entity.name"
          class="w-full h-full object-contain"
          data-testid="entity-logo"
          @error="logoError = true"
        />
        <span
          v-else
          class="text-3xl font-black opacity-70"
          :style="{ color: entity.dominant_color || '#9ca3af' }"
          data-testid="entity-initials"
        >
          {{ getInitials(entity.name) }}
        </span>
      </div>
    </div>

    <div class="p-4 text-center">
      <h3
        class="text-base font-bold text-zinc-900 dark:text-zinc-50 truncate"
        :title="entity.name"
        data-testid="entity-name"
      >
        {{ entity.name }}
      </h3>
    </div>
  </article>
</template>

<script setup>
import BlobImg from '@/components/common/BlobImg.vue'
import { ref } from 'vue'
import { getInitials } from '@/lib/utils'

/**
 * CatalogEntityCard — card público de entidade (nome, logo e cor). Sem
 * ações de edição, diferente do EntityCard do admin. Se a logo não existe
 * ou falha ao carregar, mostra as iniciais da entidade.
 */
defineProps({
  entity: { type: Object, required: true },
})

const logoError = ref(false)
</script>
