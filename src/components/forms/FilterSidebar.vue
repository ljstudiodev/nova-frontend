<template>
  <div class="filter-sidebar-root lg:w-64 lg:shrink-0 lg:sticky lg:top-4 lg:max-h-[calc(100vh-2rem)] lg:-ml-1.5 lg:overflow-y-auto lg:pl-1.5 lg:pr-3">
    <!-- Telas menores que lg: botão que abre a gaveta de filtros -->
    <button
      type="button"
      data-testid="filter-sidebar-toggle"
      class="lg:hidden w-full flex items-center justify-between gap-3 rounded-lg bg-white dark:bg-zinc-700 px-4 py-3 text-sm font-medium text-zinc-700 dark:text-zinc-200 shadow-[0_0_9px_rgba(0,0,0,0.115)] dark:shadow-[0_0_9px_rgba(0,0,0,0.45)]"
      :aria-expanded="open"
      aria-controls="filter-sidebar-panel"
      @click="open = true"
    >
      <span class="inline-flex items-center gap-2">
        <svg class="w-4 h-4 text-zinc-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 4h18l-7 8.5V19l-4 2v-8.5L3 4z" />
        </svg>
        {{ title }}
        <span
          v-if="hasFilters"
          data-testid="filter-sidebar-toggle-badge"
          class="inline-flex items-center justify-center min-w-[1.25rem] h-5 px-1.5 rounded-full bg-zinc-800 text-white dark:bg-zinc-100 dark:text-zinc-900 text-xs font-semibold"
        >
          {{ activeCount ?? '•' }}
        </span>
      </span>
    </button>

    <div
      v-if="open"
      data-testid="filter-sidebar-backdrop"
      class="fixed inset-0 z-40 bg-black/50 lg:hidden"
      @click="open = false"
    ></div>

    <!-- Desktop: coluna fixa à esquerda. Telas menores: gaveta que desliza da esquerda. -->
    <aside
      id="filter-sidebar-panel"
      data-testid="filter-sidebar"
      :aria-label="title"
      class="filter-sidebar fixed inset-y-0 left-0 z-50 flex w-80 max-w-[85vw] flex-col bg-white dark:bg-zinc-700 shadow-xl transition-transform duration-200 lg:static lg:z-auto lg:w-full lg:max-w-none lg:translate-x-0 lg:bg-transparent lg:dark:bg-transparent lg:shadow-none"
      :class="open ? 'translate-x-0' : '-translate-x-full'"
    >
      <!-- Cabeçalho (título + fechar) só existe na gaveta; no desktop os filtros ficam sem título -->
      <div class="flex items-center justify-between gap-3 border-b border-zinc-200 dark:border-zinc-600 px-4 py-3 lg:hidden">
        <h2 class="text-sm font-semibold text-zinc-800 dark:text-zinc-100">{{ title }}</h2>
        <button
          type="button"
          data-testid="filter-sidebar-close"
          class="rounded-md p-1 text-zinc-500 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-600"
          :aria-label="closeLabel"
          @click="open = false"
        >
          <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>

      <div class="flex-1 overflow-y-auto p-4 lg:overflow-visible lg:p-0">
        <slot />

        <div v-if="showDateRange" class="flex flex-col gap-1.5">
          <label class="block text-sm font-medium text-zinc-700 dark:text-zinc-200">
            {{ dateRangeLabel }}
          </label>
          <VueDatePicker
            :model-value="dateRange"
            range
            format="dd/MM/yyyy"
            :dark="isDark"
            :enable-time-picker="false"
            auto-apply
            :teleport="false"
            :placeholder="dateRangePlaceholder"
            @update:model-value="$emit('update:dateRange', $event)"
          />
        </div>

        <slot name="actions" />
      </div>

      <div
        v-show="showClearButton && hasFilters"
        class="border-t border-zinc-200 dark:border-zinc-600 p-4 lg:border-0 lg:p-0 lg:pt-4"
      >
        <button
          type="button"
          data-testid="filter-sidebar-clear"
          class="inline-flex items-center gap-2 rounded-md py-1 text-sm font-medium text-zinc-500 underline-offset-4 transition-colors hover:text-zinc-900 hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-400/60 dark:text-zinc-400 dark:hover:text-white"
          @click="$emit('clear')"
        >
          {{ clearButtonText }}
          <span
            v-if="activeCount"
            data-testid="filter-sidebar-clear-count"
            class="inline-flex items-center justify-center min-w-[1.25rem] h-5 px-1.5 rounded-full bg-zinc-200 text-zinc-700 text-xs font-semibold dark:bg-zinc-600 dark:text-zinc-100"
          >
            {{ activeCount }}
          </span>
        </button>
      </div>

      <!-- Só na gaveta: fecha e mostra o resultado, como o "Ver N itens" das lojas. -->
      <div v-if="resultsLabel" class="border-t border-zinc-200 p-4 dark:border-zinc-600 lg:hidden">
        <button
          type="button"
          class="w-full rounded-lg bg-zinc-900 px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-zinc-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-400 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-white"
          data-testid="filter-sidebar-apply"
          @click="open = false"
        >
          {{ resultsLabel }}
        </button>
      </div>
    </aside>
  </div>
</template>

<script setup>
/**
 * FilterSidebar — barra lateral de filtros (substitui a FilterBar do topo).
 *
 * Desktop (≥ lg): coluna à esquerda da lista, com os campos empilhados, sem título e sem fundo
 * (os campos ficam direto sobre a página). Telas menores: a coluna vira uma gaveta, com fundo e
 * título, que abre por um botão "Filtros" (com o número de filtros aplicados).
 * A própria barra define a largura e o `sticky`; a tela só a coloca numa linha flex ao lado da lista.
 *
 * É só apresentação: os campos (FormInput, FormSelect...) entram no slot padrão e o estado dos
 * filtros fica na view/composable, como na FilterBar.
 */
import { ref, watch, onBeforeUnmount } from 'vue'
import VueDatePicker from '@vuepic/vue-datepicker'
import '@vuepic/vue-datepicker/dist/main.css'
import { useDarkMode } from '@/composables/useDarkMode'

defineProps({
  title: { type: String, default: 'Filtros' },
  closeLabel: { type: String, default: 'Fechar filtros' },
  // Texto do botão que fecha a gaveta e mostra o resultado (ex.: "Ver 12 cursos"). Sem ele, não há botão.
  resultsLabel: { type: String, default: '' },
  clearButtonText: { type: String, default: 'Limpar' },
  showClearButton: { type: Boolean, default: true },
  hasFilters: { type: Boolean, default: false },
  // Quantos filtros estão aplicados; aparece como contador no botão e em "Limpar".
  activeCount: { type: Number, default: null },
  showDateRange: { type: Boolean, default: false },
  dateRange: { type: Array, default: null },
  dateRangeLabel: { type: String, default: 'Período' },
  dateRangePlaceholder: { type: String, default: 'Selecione o período' },
})

defineEmits(['clear', 'update:dateRange'])

const { isDark } = useDarkMode()
const open = ref(false)

// Esc fecha a gaveta (só enquanto ela está aberta).
const onKeydown = (event) => {
  if (event.key === 'Escape') open.value = false
}
watch(open, (isOpen) => {
  if (isOpen) window.addEventListener('keydown', onKeydown)
  else window.removeEventListener('keydown', onKeydown)
})
onBeforeUnmount(() => window.removeEventListener('keydown', onKeydown))
</script>

<style>
/* Só na gaveta (telas menores, onde há fundo zinc-700): os campos afundam um tom no escuro e ganham
   uma borda sutil. No desktop não há fundo, então os campos mantêm o visual padrão sobre a página. */
@media (max-width: 1023px) {
  .dark .filter-sidebar .input-field,
  .dark .filter-sidebar .dropdown-button,
  .dark .filter-sidebar .dp__input {
    background-color: #27272a;
    border-color: #52525b;
  }
}

.filter-sidebar .dp__input {
  font-size: 0.875rem;
  border-radius: 0.5rem;
}

/* Rolagem própria da coluna fixa: fina e discreta. */
.filter-sidebar-root {
  scrollbar-width: thin;
  scrollbar-color: rgb(212 212 216) transparent;
}
.dark .filter-sidebar-root {
  scrollbar-color: rgb(82 82 91) transparent;
}
</style>
