<template>
  <div
    class="filter-bar bg-white dark:bg-zinc-700 rounded-lg shadow-[0_0_16px_rgba(24,24,27,0.07)] dark:shadow-[0_0_18px_rgba(24,24,27,0.4)] p-4 mb-6"
    :class="{ 'filter-bar--uniform': uniformHeight, 'filter-bar--flat': flat }"
  >
    <!-- Phones: the fields fold behind a single "Filtros" button -->
    <button
      v-if="collapsible"
      type="button"
      data-testid="filter-toggle"
      class="md:hidden w-full flex items-center justify-between gap-3 text-sm font-medium text-zinc-700 dark:text-zinc-200"
      :aria-expanded="isOpen"
      @click="isOpen = !isOpen"
    >
      <span class="inline-flex items-center gap-2">
        <svg class="w-4 h-4 text-zinc-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
          <path
            stroke-linecap="round"
            stroke-linejoin="round"
            stroke-width="2"
            d="M3 4h18l-7 8.5V19l-4 2v-8.5L3 4z"
          />
        </svg>
        {{ toggleLabel }}
        <span
          v-if="hasFilters"
          data-testid="filter-toggle-badge"
          class="inline-flex items-center justify-center min-w-[1.25rem] h-5 px-1.5 rounded-full bg-red-700 dark:bg-red-600 text-white text-xs font-semibold"
        >
          {{ activeCount ?? '•' }}
        </span>
      </span>
      <svg
        class="w-4 h-4 text-zinc-400 transition-transform duration-200"
        :class="{ 'rotate-180': isOpen }"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
        aria-hidden="true"
      >
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7" />
      </svg>
    </button>

    <div
      data-testid="filter-fields"
      :class="[collapsible && !isOpen ? 'hidden md:block' : 'block', collapsible ? 'mt-4 md:mt-0' : '']"
    >
      <div class="grid gap-4" :class="[gridClass, uniformHeight ? 'items-end' : '']">
        <slot />

        <div v-if="showDateRange" class="flex flex-col" :class="uniformHeight ? 'gap-2' : 'gap-1.5'">
          <label class="block text-sm font-medium text-zinc-700 dark:text-zinc-200">
            {{ dateRangeLabel }}
          </label>
          <VueDatePicker
            :model-value="dateRange"
            @update:model-value="$emit('update:dateRange', $event)"
            range
            format="dd/MM/yyyy"
            :dark="isDark"
            :enable-time-picker="false"
            auto-apply
            :teleport="false"
            :placeholder="dateRangePlaceholder"
          />
        </div>

        <slot name="actions" />

        <div class="flex items-end justify-end">
          <button
            v-show="showClearButton && hasFilters"
            @click="$emit('clear')"
            type="button"
            data-testid="filter-clear"
            class="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-red-700 dark:text-red-400 bg-red-50 hover:bg-red-100 dark:bg-red-900/20 dark:hover:bg-red-900/30 border border-red-200 dark:border-red-800/60 rounded-lg transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-red-700/20 dark:focus:ring-red-600/20 whitespace-nowrap"
          >
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
            {{ clearButtonText }}
            <span
              v-if="activeCount"
              data-testid="filter-clear-count"
              class="inline-flex items-center justify-center min-w-[1.25rem] h-5 px-1.5 rounded-full bg-red-700 dark:bg-red-600 text-white text-xs font-semibold"
            >
              {{ activeCount }}
            </span>
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'
import VueDatePicker from '@vuepic/vue-datepicker'
import '@vuepic/vue-datepicker/dist/main.css'
import { useDarkMode } from '@/composables/useDarkMode'

const { isDark } = useDarkMode()

const props = defineProps({
  columns: {
    type: Number,
    default: 4,
    validator: (value) => [1, 2, 3, 4, 5, 6].includes(value),
  },

  layout: {
    type: String,
    default: 'equal',
    validator: (value) => ['equal', 'search-heavy', 'filter-heavy', 'custom'].includes(value),
  },

  customGrid: {
    type: String,
    default: '',
  },

  showClearButton: {
    type: Boolean,
    default: true,
  },

  clearButtonText: {
    type: String,
    default: 'Limpar',
  },

  hasFilters: {
    type: Boolean,
    default: false,
  },

  showDateRange: {
    type: Boolean,
    default: false,
  },

  dateRange: {
    type: Array,
    default: null,
  },

  dateRangeLabel: {
    type: String,
    default: 'Período',
  },

  dateRangePlaceholder: {
    type: String,
    default: 'Selecione o período',
  },

  // Quantos filtros estão aplicados; aparece como contador no botão de limpar.
  activeCount: {
    type: Number,
    default: null,
  },

  // Em telas pequenas os campos ficam atrás de um botão "Filtros".
  collapsible: {
    type: Boolean,
    default: true,
  },

  toggleLabel: {
    type: String,
    default: 'Filtros',
  },

  // Todos os controles da barra (busca, selects, período, alternador de visão e
  // botão de limpar) com a mesma altura, o mesmo arredondamento e alinhados pela base.
  // Padrão em todas as telas; passe :uniform-height="false" para voltar ao visual antigo.
  uniformHeight: {
    type: Boolean,
    default: true,
  },

  // Visual sem bordas nos campos: cartão cinza claro com campos brancos e sombra leve
  // (a borda do cartão continua). Padrão em todas as telas; passe :flat="false" para
  // voltar ao visual antigo.
  flat: {
    type: Boolean,
    default: true,
  },
})

// Abre já expandida quando há filtro aplicado, para o usuário ver o que filtra a lista.
const isOpen = ref(props.hasFilters)

defineEmits(['clear', 'update:dateRange'])

const gridClass = computed(() => {
  if (props.layout === 'custom' && props.customGrid) {
    return props.customGrid
  }

  if (props.layout === 'search-heavy') {
    return props.showClearButton
      ? 'grid-cols-1 md:grid-cols-[2fr_1fr_auto]'
      : 'grid-cols-1 md:grid-cols-[2fr_1fr]'
  }

  if (props.layout === 'filter-heavy') {
    return props.showClearButton
      ? 'grid-cols-1 md:grid-cols-[1fr_2fr_auto]'
      : 'grid-cols-1 md:grid-cols-[1fr_2fr]'
  }

  if (!props.showClearButton) {
    return {
      1: 'grid-cols-1',
      2: 'grid-cols-1 md:grid-cols-2',
      3: 'grid-cols-1 md:grid-cols-3',
      4: 'grid-cols-1 md:grid-cols-4',
      5: 'grid-cols-1 md:grid-cols-5',
      6: 'grid-cols-1 md:grid-cols-6',
    }[props.columns]
  }

  return {
    1: 'grid-cols-1 md:grid-cols-[1fr_auto]',
    2: 'grid-cols-1 md:grid-cols-[1fr_1fr_auto]',
    3: 'grid-cols-1 md:grid-cols-[1fr_1fr_1fr_auto]',
    4: 'grid-cols-1 md:grid-cols-[1fr_1fr_1fr_1fr_auto]',
    5: 'grid-cols-1 md:grid-cols-[1fr_1fr_1fr_1fr_1fr_auto]',
    6: 'grid-cols-1 md:grid-cols-[1fr_1fr_1fr_1fr_1fr_1fr_auto]',
  }[props.columns]
})
</script>

<style>
/* Fix VueDatePicker z-index — library hardcodes 99999 which intercepts megamenu (z-40) clicks */
.dp--menu-wrapper,
.dp__menu_index,
.dp-menu-loading,
.dp__outer_menu_wrap {
  z-index: 35 !important;
}

/* Altura única dos controles da barra (opt-in via uniformHeight).
   Cada componente tem uma altura própria (input 46px, select 42px, período ~40px,
   alternador 46px); aqui todos passam a 42px, com o conteúdo centralizado. */
.filter-bar--uniform {
  --filter-control-height: 2.625rem;
  /* Mesmo raio do alternador de visão (Tailwind rounded-sm = var(--radius) - 4px). */
  --filter-control-radius: calc(var(--radius, 0.5rem) - 4px);
}

.filter-bar--uniform .input-field,
.filter-bar--uniform .dropdown-button,
.filter-bar--uniform .dp__input,
.filter-bar--uniform .view-toggle,
.filter-bar--uniform [data-testid='filter-clear'] {
  box-sizing: border-box;
  height: var(--filter-control-height);
}

.filter-bar--uniform .input-field,
.filter-bar--uniform .dropdown-button,
.filter-bar--uniform .dp__input,
.filter-bar--uniform [data-testid='filter-clear'] {
  border-radius: var(--filter-control-radius);
}

.filter-bar--uniform .input-field {
  padding-top: 0;
  padding-bottom: 0;
  font-size: 0.875rem;
  line-height: 1.25rem;
}

.filter-bar--uniform .dropdown-button,
.filter-bar--uniform [data-testid='filter-clear'] {
  padding-top: 0;
  padding-bottom: 0;
}

.filter-bar--uniform .dp__input {
  padding-top: 0;
  padding-bottom: 0;
  line-height: 1.25rem;
}

.filter-bar--uniform .view-toggle button {
  height: 100%;
  padding-top: 0;
  padding-bottom: 0;
}

/* Texto "de apoio" dos campos da barra numa única cor: o placeholder da busca e do período
   (::placeholder nativo) e o texto exibido pelo select (opção escolhida ou "todos"). Assim o
   select com valor padrão (ex.: Ordenar por) não fica quase preto ao lado dos outros. */
.filter-bar--uniform {
  --filter-text-muted: #71717a;
}

.dark .filter-bar--uniform {
  --filter-text-muted: #a1a1aa;
}

.filter-bar--uniform .input-field::placeholder,
.filter-bar--uniform .dp__input::placeholder {
  color: var(--filter-text-muted);
  opacity: 1;
  font-size: 0.875rem;
  font-weight: 400;
}

.filter-bar--uniform .dropdown-button span.truncate {
  color: var(--filter-text-muted);
  font-weight: 400;
}

/* Visual flat (opt-in via flat): cartão cinza claro e campos brancos sem borda,
   o mesmo princípio dos modais. */
/* O cartão não tem borda: o contorno vem só da sombra; no modo flat muda também o fundo. */
/* no claro o cartão tem o mesmo fundo da tela de administração (bg-zinc-50, como em
   /admin/courses); quem se destaca são os campos, brancos. */
.filter-bar.filter-bar--flat {
  background-color: #fafafa;
}

/* Escuro: cartão em zinc-750 e campos em zinc-700 (um degrau acima do cartão). */
.dark .filter-bar.filter-bar--flat {
  background-color: #2f2f34; /* zinc-750 */
}

.filter-bar.filter-bar--flat .input-field,
.filter-bar.filter-bar--flat .dropdown-button:not(.dropdown-open),
.filter-bar.filter-bar--flat .dp__input:not(:focus) {
  background-color: #ffffff;
  border-color: transparent;
  box-shadow: 0 1px 2px 0 rgba(0, 0, 0, 0.06);
}

.dark .filter-bar.filter-bar--flat .input-field,
.dark .filter-bar.filter-bar--flat .dropdown-button:not(.dropdown-open),
.dark .filter-bar.filter-bar--flat .dp__input:not(:focus) {
  background-color: #3f3f46; /* zinc-700 */
}

.filter-bar.filter-bar--flat .dp__input:hover {
  border-color: transparent;
}

.filter-bar.filter-bar--flat .dropdown-button.dropdown-open {
  background-color: #ffffff;
}

.dark .filter-bar.filter-bar--flat .dropdown-button.dropdown-open {
  background-color: #3f3f46;
}

/* O alternador de visão tinha o mesmo cinza do cartão; vira uma bandeja um tom mais escura. */
.filter-bar.filter-bar--flat .view-toggle {
  background-color: #e4e4e7;
  border-color: transparent;
}

.dark .filter-bar.filter-bar--flat .view-toggle {
  background-color: #3f3f46;
}

/* Lupa da busca e ícone de calendário do período: mesmo tamanho (1.125rem = 18px), a 12px da borda
   esquerda (o do calendário tem 12px de padding), e o texto começa em 2.625rem nos dois. */
.filter-bar .field-icon {
  width: 1.125rem;
  height: 1.125rem;
  left: 0.75rem;
}

.filter-bar .dp__input_icons {
  width: 1.125rem;
  height: 1.125rem;
}

.filter-bar .input-field.pl-11 {
  padding-left: 2.625rem;
}

/* VueDatePicker — match project zinc/Tailwind theme */
.dp__theme_light {
  --dp-background-color: #ffffff;
  --dp-text-color: #18181b;
  --dp-hover-color: #f4f4f5;
  --dp-hover-text-color: #18181b;
  --dp-hover-icon-color: #71717a;
  --dp-primary-color: #3f3f46;
  --dp-primary-disabled-color: #a1a1aa;
  --dp-primary-text-color: #ffffff;
  --dp-secondary-color: #e4e4e7;
  --dp-border-color: #d4d4d8;
  --dp-menu-border-color: #e4e4e7;
  --dp-border-color-hover: #a1a1aa;
  --dp-border-color-focus: #71717a;
  --dp-disabled-color: #f4f4f5;
  --dp-disabled-color-text: #a1a1aa;
  --dp-scroll-bar-background: #f4f4f5;
  --dp-scroll-bar-color: #d4d4d8;
  --dp-success-color: #22c55e;
  --dp-success-color-disabled: #bbf7d0;
  --dp-icon-color: #71717a;
  --dp-danger-color: #ef4444;
  --dp-highlight-color: rgba(63, 63, 70, 0.1);
  --dp-range-between-dates-background-color: rgba(63, 63, 70, 0.08);
  --dp-range-between-dates-text-color: #18181b;
  --dp-range-between-border-color: transparent;
}

.dp__theme_dark {
  --dp-background-color: #3f3f46;
  --dp-text-color: #fafafa;
  --dp-hover-color: #52525b;
  --dp-hover-text-color: #fafafa;
  --dp-hover-icon-color: #a1a1aa;
  --dp-primary-color: #a1a1aa;
  --dp-primary-disabled-color: #71717a;
  --dp-primary-text-color: #18181b;
  --dp-secondary-color: #52525b;
  --dp-border-color: #52525b;
  --dp-menu-border-color: #52525b;
  --dp-border-color-hover: #71717a;
  --dp-border-color-focus: #a1a1aa;
  --dp-disabled-color: #3f3f46;
  --dp-disabled-color-text: #71717a;
  --dp-scroll-bar-background: #3f3f46;
  --dp-scroll-bar-color: #52525b;
  --dp-success-color: #22c55e;
  --dp-success-color-disabled: #14532d;
  --dp-icon-color: #a1a1aa;
  --dp-danger-color: #f87171;
  --dp-highlight-color: rgba(161, 161, 170, 0.15);
  --dp-range-between-dates-background-color: rgba(161, 161, 170, 0.1);
  --dp-range-between-dates-text-color: #fafafa;
  --dp-range-between-border-color: transparent;
}

.dp__input {
  font-size: 0.875rem;
  padding: 0.625rem 1rem 0.625rem 2.625rem;
  border-radius: 0.5rem;
  transition: all 0.2s;
}

.dp__input:focus {
  outline: none;
  box-shadow: 0 0 0 2px rgba(63, 63, 70, 0.2);
}

.dp__menu {
  border-radius: 0.5rem;
  box-shadow: 0 4px 6px -1px rgba(0,0,0,0.1), 0 2px 4px -2px rgba(0,0,0,0.1);
  font-size: 0.875rem;
}

.dp__calendar_header_item,
.dp__cell_inner {
  border-radius: 0.375rem;
}
</style>
