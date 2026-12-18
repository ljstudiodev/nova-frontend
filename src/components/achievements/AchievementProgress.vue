<template>
  <div v-if="rules.length" class="w-full" data-testid="achievement-progress">
    <ul class="space-y-0.5 text-left">
      <li
        v-for="rule in rules"
        :key="rule.metric"
        class="flex items-baseline justify-between gap-2 text-xs text-zinc-400 dark:text-zinc-500"
        data-testid="achievement-rule"
      >
        <span class="truncate">{{ t(rule.labelKey) }}</span>
        <span class="flex-shrink-0 font-medium">{{ rule.text }}</span>
      </li>
    </ul>

    <div v-if="overall !== null" class="mt-2" data-testid="achievement-overall">
      <div
        class="h-1.5 rounded-full bg-zinc-100 dark:bg-zinc-700 overflow-hidden"
        role="progressbar"
        :aria-valuenow="overall"
        aria-valuemin="0"
        aria-valuemax="100"
      >
        <div class="h-full rounded-full" :style="{ width: `${overall}%`, background: primaryColor }"></div>
      </div>
      <p class="mt-0.5 text-xs text-right text-zinc-400 dark:text-zinc-500">{{ overall }}%</p>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useTenantColors } from '@/composables/useTenantColors'
import { progressRules, overallProgress } from '@/lib/achievementProgress'

/**
 * AchievementProgress — regras do próximo nível de uma conquista (rótulo da métrica e atual/meta) e o
 * progresso geral. A conquista só sai quando TODAS as regras são atendidas, então a barra mostra a mais
 * atrasada. Sem regras (nível que não é o próximo), não renderiza nada.
 */
const props = defineProps({
  /** `criteria[]` do item do catálogo: `{ metric, target_value, current_value, percent }`. */
  criteria: { type: Array, default: () => [] },
})

const { t } = useI18n()
const { primaryColor } = useTenantColors()

const rules = computed(() => progressRules(props.criteria))
const overall = computed(() => overallProgress(props.criteria))
</script>
