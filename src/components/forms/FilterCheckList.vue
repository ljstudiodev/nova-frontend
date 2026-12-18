<template>
  <FilterSection
    v-if="options.length > 0"
    :title="label"
    :default-open="defaultOpen"
    :active-count="modelValue.length"
    :clear-label="clearLabel"
    data-testid="filter-checklist"
    @clear="clear"
  >
    <ul class="-mx-2" role="group" :aria-label="label">
      <li v-for="option in visible" :key="String(option.value)">
        <label
          class="check-row"
          :class="{ 'is-on': isOn(option), 'is-off': isUnavailable(option) }"
          data-testid="filter-check"
        >
          <input
            type="checkbox"
            class="sr-only"
            :checked="isOn(option)"
            :disabled="isUnavailable(option)"
            @change="toggle(option.value)"
          />
          <span class="min-w-0 flex-1 truncate" :title="option.label">{{ option.label }}</span>
          <span v-if="option.count != null" class="check-row__count" data-testid="filter-check-count">
            {{ option.count }}
          </span>
        </label>
      </li>
    </ul>
    <button
      v-if="hiddenCount > 0 || expanded"
      type="button"
      class="check-more"
      :aria-expanded="expanded"
      data-testid="filter-more"
      @click="expanded = !expanded"
    >
      {{ expanded ? showLessLabel : `${showMoreLabel} (${hiddenCount})` }}
    </button>
  </FilterSection>
</template>

<script setup>
/**
 * FilterCheckList — filtro de escolha múltipla em lista simples de texto: nome e, à
 * direita e apagado, quantos itens a opção traz. Sem selos nem fundos; escolhida, uma barrinha na cor
 * do tenant aparece à esquerda e o nome ganha peso. Mostra as primeiras `limit`; o resto fica atrás de "Mostrar mais". Opção sem
 * itens fica apagada e não clicável. Sem opções, a seção nem é desenhada. Só apresentação.
 */
import { ref, computed } from 'vue'
import FilterSection from './FilterSection.vue'

const props = defineProps({
  modelValue: { type: Array, default: () => [] },
  label: { type: String, default: '' },
  /** [{ value, label, count? }] */
  options: { type: Array, default: () => [] },
  limit: { type: Number, default: 6 },
  showMoreLabel: { type: String, default: 'Mostrar mais' },
  showLessLabel: { type: String, default: 'Mostrar menos' },
  clearLabel: { type: String, default: 'Limpar' },
  defaultOpen: { type: Boolean, default: true },
})
const emit = defineEmits(['update:modelValue', 'change'])

const expanded = ref(false)
const isOn = (option) => props.modelValue.includes(option.value)
const isUnavailable = (option) => option.count === 0 && !isOn(option)

const visible = computed(() => {
  if (expanded.value) return props.options
  return props.options.filter((option, index) => index < props.limit || isOn(option))
})
const hiddenCount = computed(() => props.options.length - visible.value.length)

const set = (next) => {
  emit('update:modelValue', next)
  emit('change', next)
}
const toggle = (value) =>
  set(props.modelValue.includes(value) ? props.modelValue.filter((v) => v !== value) : [...props.modelValue, value])
const clear = () => set([])
</script>

<style scoped>
.check-row {
  position: relative;
  display: flex;
  align-items: center;
  gap: 0.625rem;
  padding: 0.375rem 0.5rem 0.375rem 0.75rem;
  border-radius: 0.375rem;
  font-size: 0.8125rem;
  color: rgb(63 63 70);
  cursor: pointer;
  transition: background-color 0.15s, color 0.15s;
}
.dark .check-row {
  color: rgb(212 212 216);
}
.check-row:hover:not(.is-off) {
  background-color: rgb(244 244 245);
  color: rgb(9 9 11);
}
.dark .check-row:hover:not(.is-off) {
  background-color: rgb(255 255 255 / 0.05);
  color: white;
}
/* Sem contorno ao clicar; só quem navega pelo teclado vê um fundo suave. */
.check-row:has(:focus-visible) {
  background-color: rgb(244 244 245);
}
.dark .check-row:has(:focus-visible) {
  background-color: rgb(255 255 255 / 0.08);
}
.check-row.is-on {
  font-weight: 600;
  color: rgb(9 9 11);
}
.dark .check-row.is-on {
  color: white;
}
/* Escolhida: barrinha na cor do tenant à esquerda e nome em negrito. */
.check-row::before {
  content: '';
  position: absolute;
  left: 0;
  top: 0.375rem;
  bottom: 0.375rem;
  width: 2px;
  border-radius: 9999px;
  background-color: var(--color-primary, #b91c1c);
  transform: scaleY(0);
  transition: transform 0.18s ease;
}
.check-row.is-on::before {
  transform: scaleY(1);
}
.check-row.is-off {
  opacity: 0.4;
  cursor: not-allowed;
}
.check-row__count {
  font-size: 0.75rem;
  font-weight: 400;
  font-variant-numeric: tabular-nums;
  color: rgb(161 161 170);
}
.check-more {
  margin-top: 0.5rem;
  padding: 0.125rem 0;
  font-size: 0.75rem;
  font-weight: 500;
  color: rgb(113 113 122);
}
.check-more:hover {
  color: rgb(24 24 27);
  text-decoration: underline;
  text-underline-offset: 3px;
}
.dark .check-more {
  color: rgb(161 161 170);
}
.dark .check-more:hover {
  color: white;
}
.check-more:focus-visible {
  outline: 2px solid var(--color-primary, #b91c1c);
  outline-offset: 3px;
  border-radius: 0.25rem;
}
@media (prefers-reduced-motion: reduce) {
  .check-row,
  .check-row::before {
    transition: none;
  }
}
</style>
