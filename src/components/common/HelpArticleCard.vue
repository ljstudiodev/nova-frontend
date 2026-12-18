<template>
  <button
    class="w-full text-left py-3 hover:bg-zinc-50 dark:hover:bg-zinc-800/50 transition-colors px-4 group rounded-sm"
    @click="$emit('click')"
  >
    <!-- Título com destaque -->
    <p
      class="text-sm font-semibold text-zinc-900 dark:text-zinc-100 mb-1.5 group-hover:text-[var(--color-primary)] transition-colors"
      v-html="highlight(article.title)"
    />

    <!-- Resumo com destaque -->
    <p
      class="text-sm text-zinc-500 dark:text-zinc-400 leading-relaxed mb-3 line-clamp-3"
      v-html="highlight(article.summary)"
    />

    <span class="text-xs font-semibold tracking-wider text-zinc-400 dark:text-zinc-500 uppercase">
      Artigo
    </span>
  </button>
</template>

<script setup>
import { useTenantColors } from '@/composables/useTenantColors'

const props = defineProps({
  article: { type: Object, required: true },
  query: { type: String, default: '' },
})

defineEmits(['click'])

useTenantColors()

function highlight(text) {
  const q = props.query.trim()
  if (!q) return text
  const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  return text.replace(
    new RegExp(`(${escaped})`, 'gi'),
    '<strong class="text-zinc-900 dark:text-zinc-100 font-bold">$1</strong>',
  )
}
</script>
