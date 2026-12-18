<template>
  <div class="max-w-3xl mx-auto px-4 py-10 min-h-[60vh]" data-testid="legal-page">
    <h1 class="text-3xl font-bold text-zinc-900 dark:text-white mb-2">
      {{ t(`legal.${docKey}_title`) }}
    </h1>
    <p v-if="updatedAt" class="text-sm text-zinc-500 dark:text-zinc-400 mb-8">
      {{ t('legal.updated_at', { date: formatDate(updatedAt) }) }}
    </p>

    <div v-if="hasContent" class="space-y-8">
      <section v-for="(section, i) in sections" :key="i">
        <h2 class="text-lg font-semibold text-zinc-900 dark:text-white mb-3">
          {{ section.heading }}
        </h2>
        <p
          v-for="(paragraph, j) in section.paragraphs"
          :key="j"
          class="text-sm leading-relaxed text-zinc-600 dark:text-zinc-300 mb-3"
        >
          {{ paragraph }}
        </p>
      </section>
    </div>

    <div
      v-else
      data-testid="legal-pending"
      class="rounded-lg border border-dashed border-zinc-300 dark:border-zinc-600 bg-white dark:bg-zinc-700 p-6 text-center"
    >
      <p class="font-semibold text-zinc-800 dark:text-zinc-100 mb-1">
        {{ t('legal.pending_title') }}
      </p>
      <p class="text-sm text-zinc-500 dark:text-zinc-400">
        {{ t('legal.pending_description') }}
      </p>
    </div>

    <nav class="mt-10 pt-6 border-t border-zinc-200 dark:border-zinc-600 flex flex-wrap gap-x-6 gap-y-2 text-sm">
      <RouterLink
        v-if="otherDocKey"
        :to="{ name: otherDocKey }"
        class="font-medium hover:underline"
        :style="{ color: primaryColor }"
      >
        {{ t(`legal.${otherDocKey}_title`) }}
      </RouterLink>
      <RouterLink
        :to="{ name: 'contact' }"
        class="font-medium hover:underline"
        :style="{ color: primaryColor }"
      >
        {{ t('legal.contact_link') }}
      </RouterLink>
    </nav>
  </div>
</template>

<script setup>
import { useRoute } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { useTenantColors } from '@/composables/useTenantColors'
import { useLegalDocument } from '@/composables/useLegalDocument'
import { formatDate } from '@/lib/utils'

const route = useRoute()
const { t, locale } = useI18n()
const { primaryColor } = useTenantColors()

const { docKey, otherDocKey, sections, updatedAt, hasContent } = useLegalDocument({ route, locale })
</script>
