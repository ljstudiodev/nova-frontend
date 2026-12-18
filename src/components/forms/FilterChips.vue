<template>
  <div
    v-if="chips.length > 0"
    class="flex flex-wrap items-center gap-2"
    data-testid="filter-chips"
  >
    <TransitionGroup name="chip" tag="div" class="flex flex-wrap items-center gap-2">
      <span
        v-for="chip in chips"
        :key="chip.key"
        class="filter-chip"
        data-testid="filter-chip"
      >
        <span class="truncate">{{ chip.label }}</span>
        <button
          type="button"
          class="filter-chip__remove"
          :aria-label="`${removeLabel}: ${chip.label}`"
          data-testid="filter-chip-remove"
          @click="$emit('remove', chip)"
        >
          <svg class="h-3 w-3" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24" aria-hidden="true">
            <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </span>
    </TransitionGroup>

    <button type="button" class="filter-chips__clear" data-testid="filter-chips-clear" @click="$emit('clear')">
      {{ clearLabel }}
    </button>
  </div>
</template>

<script setup>
/**
 * FilterChips — filtros aplicados como "etiquetas" removíveis, acima da lista, mais um atalho
 * "Limpar tudo". Só apresentação: emite `remove` (com a etiqueta) e `clear`.
 */
defineProps({
  /** [{ key, label }] */
  chips: { type: Array, default: () => [] },
  clearLabel: { type: String, default: 'Limpar tudo' },
  removeLabel: { type: String, default: 'Remover filtro' },
})

defineEmits(['remove', 'clear'])
</script>

<style scoped>
.filter-chip {
  display: inline-flex;
  max-width: 100%;
  align-items: center;
  gap: 0.25rem;
  padding: 0.25rem 0.25rem 0.25rem 0.75rem;
  border-radius: 9999px;
  font-size: 0.75rem;
  font-weight: 500;
  color: rgb(63 63 70);
  background-color: rgb(244 244 245);
  transition: background-color 0.15s;
}
.dark .filter-chip {
  color: rgb(228 228 231);
  background-color: rgb(63 63 70 / 0.7);
}
.filter-chip:hover {
  background-color: rgb(228 228 231);
}
.dark .filter-chip:hover {
  background-color: rgb(82 82 91 / 0.8);
}

.filter-chip__remove {
  display: flex;
  height: 1.25rem;
  width: 1.25rem;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  border-radius: 9999px;
  color: rgb(113 113 122);
  transition:
    background-color 0.15s,
    color 0.15s;
}
.filter-chip__remove:hover {
  color: rgb(9 9 11);
  background-color: rgb(212 212 216);
}
.dark .filter-chip__remove:hover {
  color: white;
  background-color: rgb(113 113 122);
}
.filter-chip__remove:focus-visible {
  outline: 2px solid var(--color-primary, #b91c1c);
  outline-offset: 1px;
}

.filter-chips__clear {
  padding: 0.25rem 0.375rem;
  border-radius: 0.375rem;
  font-size: 0.75rem;
  font-weight: 500;
  color: rgb(113 113 122);
  transition: color 0.15s;
}
.filter-chips__clear:hover {
  color: var(--color-primary, #b91c1c);
  text-decoration: underline;
  text-underline-offset: 3px;
}
.dark .filter-chips__clear {
  color: rgb(161 161 170);
}
.filter-chips__clear:focus-visible {
  outline: 2px solid var(--color-primary, #b91c1c);
  outline-offset: 1px;
}

.chip-enter-active,
.chip-leave-active {
  transition:
    opacity 0.15s,
    transform 0.15s;
}
.chip-enter-from,
.chip-leave-to {
  opacity: 0;
  transform: scale(0.9);
}

@media (prefers-reduced-motion: reduce) {
  .filter-chip,
  .chip-enter-active,
  .chip-leave-active {
    transition: none;
  }
}
</style>
