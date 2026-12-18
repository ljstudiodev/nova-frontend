<template>
  <section class="filter-section" data-testid="filter-section">
    <div class="flex items-center justify-between gap-3">
      <h3 class="min-w-0">
        <button
          type="button"
          class="filter-section__toggle"
          :aria-expanded="open"
          :aria-controls="bodyId"
          data-testid="filter-section-toggle"
          @click="open = !open"
        >
          <span class="truncate">{{ title }}</span>
          <svg
            class="filter-section__chevron"
            :class="{ 'is-open': open }"
            fill="none"
            stroke="currentColor"
            stroke-width="2.25"
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <path stroke-linecap="round" stroke-linejoin="round" d="M19 9l-7 7-7-7" />
          </svg>
        </button>
      </h3>

      <!-- "Limpar" do grupo: só aparece quando há algo escolhido nele. -->
      <button
        v-if="activeCount > 0"
        type="button"
        class="filter-section__clear"
        data-testid="filter-section-clear"
        @click="$emit('clear')"
      >
        {{ clearLabel }}
      </button>
    </div>

    <div
      :id="bodyId"
      class="filter-section__body"
      :class="{ 'is-open': open }"
      data-testid="filter-section-body"
    >
      <div class="min-h-0 overflow-hidden">
        <div class="filter-section__content">
          <slot />
        </div>
      </div>
    </div>
  </section>
</template>

<script>
// Contador no escopo do módulo: cada seção ganha um id próprio para ligar o botão ao conteúdo.
let uid = 0
</script>

<script setup>
/**
 * FilterSection — grupo recolhível da barra lateral de filtros: título com uma setinha, um
 * "Limpar" discreto à direita quando o grupo tem filtro ativo, e as opções no slot. Sem caixa nem
 * fundo: só espaço e um fio muito leve entre grupos. Só apresentação.
 */
import { ref } from 'vue'

const props = defineProps({
  title: { type: String, required: true },
  defaultOpen: { type: Boolean, default: true },
  /** Quantos filtros deste grupo estão ativos; com 0 o "Limpar" não aparece. */
  activeCount: { type: Number, default: 0 },
  clearLabel: { type: String, default: 'Limpar' },
})

defineEmits(['clear'])

const bodyId = `filter-section-${++uid}`
const open = ref(props.defaultOpen)
</script>

<style scoped>
.filter-section {
  padding: 1.25rem 0;
  border-top: 1px solid rgb(228 228 231 / 0.7);
}
.dark .filter-section {
  border-top-color: rgb(63 63 70 / 0.6);
}
.filter-section:first-child {
  padding-top: 0;
  border-top: 0;
}

.filter-section__toggle {
  display: inline-flex;
  max-width: 100%;
  align-items: center;
  gap: 0.375rem;
  border-radius: 0.375rem;
  font-size: 0.8125rem;
  font-weight: 600;
  letter-spacing: -0.005em;
  color: rgb(24 24 27);
}
.dark .filter-section__toggle {
  color: rgb(244 244 245);
}
.filter-section__toggle:focus-visible,
.filter-section__clear:focus-visible {
  outline: 2px solid var(--color-primary, #b91c1c);
  outline-offset: 3px;
}

.filter-section__chevron {
  height: 0.875rem;
  width: 0.875rem;
  flex-shrink: 0;
  color: rgb(161 161 170);
  transition:
    transform 0.2s,
    color 0.15s;
}
.filter-section__toggle:hover .filter-section__chevron {
  color: rgb(63 63 70);
}
.dark .filter-section__toggle:hover .filter-section__chevron {
  color: rgb(228 228 231);
}
.filter-section__chevron.is-open {
  transform: rotate(180deg);
}

.filter-section__clear {
  flex-shrink: 0;
  border-radius: 0.25rem;
  font-size: 0.75rem;
  font-weight: 500;
  color: rgb(113 113 122);
  transition: color 0.15s;
}
.filter-section__clear:hover {
  color: rgb(24 24 27);
  text-decoration: underline;
  text-underline-offset: 3px;
}
.dark .filter-section__clear {
  color: rgb(161 161 170);
}
.dark .filter-section__clear:hover {
  color: white;
}

/* Recolhe sem salto: a linha do grid vai de 0 a 1 fração da altura do conteúdo. */
.filter-section__body {
  display: grid;
  grid-template-rows: 0fr;
  visibility: hidden;
  transition:
    grid-template-rows 0.22s ease,
    visibility 0s linear 0.22s;
}
.filter-section__body.is-open {
  grid-template-rows: 1fr;
  visibility: visible;
  transition:
    grid-template-rows 0.22s ease,
    visibility 0s;
}
.filter-section__content {
  padding: 0.875rem 0.125rem 0.125rem;
}

@media (prefers-reduced-motion: reduce) {
  .filter-section__body,
  .filter-section__body.is-open,
  .filter-section__chevron {
    transition: none;
  }
}
</style>
