<template>
  <div class="filter-range" :class="{ 'is-disabled': disabled }" data-testid="filter-range">
    <div class="filter-range__slider" :style="{ '--lo': `${percent(low)}%`, '--hi': `${percent(high)}%` }">
      <div class="filter-range__track"><div class="filter-range__fill"></div></div>
      <input
        type="range"
        class="filter-range__input"
        :min="min"
        :max="max"
        :step="step"
        :value="low"
        :disabled="disabled"
        :aria-label="minLabel"
        data-testid="filter-range-min"
        @input="onLow"
      />
      <input
        type="range"
        class="filter-range__input"
        :min="min"
        :max="max"
        :step="step"
        :value="high"
        :disabled="disabled"
        :aria-label="maxLabel"
        data-testid="filter-range-max"
        @input="onHigh"
      />
    </div>

    <div class="mt-3 flex items-center justify-between text-xs">
      <span class="filter-range__value" data-testid="filter-range-low">{{ format(low) }}</span>
      <span class="filter-range__value" data-testid="filter-range-high">{{ format(high) }}</span>
    </div>
  </div>
</template>

<script setup>
/**
 * FilterRange — faixa de valores com duas alças (mínimo e máximo) sobre uma trilha fina, e os dois
 * valores escritos embaixo. São dois `<input type="range">` sobrepostos, então teclado (setas,
 * Home/End) e leitores de tela funcionam sem código extra. As alças nunca se cruzam.
 *
 * Sem `modelValue` (null), a faixa fica toda aberta (de `min` a `max`). Só apresentação: emite
 * `update:modelValue` e `change` com `[mínimo, máximo]`.
 */
import { computed } from 'vue'

const props = defineProps({
  /** [mínimo, máximo] escolhido, ou null para a faixa toda. */
  modelValue: { type: Array, default: null },
  min: { type: Number, default: 0 },
  max: { type: Number, default: 100 },
  step: { type: Number, default: 1 },
  disabled: { type: Boolean, default: false },
  /** Como o valor aparece embaixo. */
  format: { type: Function, default: (value) => String(value) },
  minLabel: { type: String, default: 'Valor mínimo' },
  maxLabel: { type: String, default: 'Valor máximo' },
})

const emit = defineEmits(['update:modelValue', 'change'])

const low = computed(() => props.modelValue?.[0] ?? props.min)
const high = computed(() => props.modelValue?.[1] ?? props.max)

const percent = (value) => (props.max === props.min ? 0 : ((value - props.min) / (props.max - props.min)) * 100)

const send = (lo, hi) => {
  emit('update:modelValue', [lo, hi])
  emit('change', [lo, hi])
}

// As alças não passam uma da outra: a que tenta passar para na outra.
const onLow = (event) => {
  const value = Math.min(Number(event.target.value), high.value)
  event.target.value = value
  send(value, high.value)
}
const onHigh = (event) => {
  const value = Math.max(Number(event.target.value), low.value)
  event.target.value = value
  send(low.value, value)
}
</script>

<style scoped>
.filter-range {
  padding: 0 0.5rem;
}
.filter-range.is-disabled {
  opacity: 0.4;
}

.filter-range__slider {
  position: relative;
  height: 1.25rem;
}

.filter-range__track {
  position: absolute;
  left: 0;
  right: 0;
  top: 50%;
  height: 0.25rem;
  margin-top: -0.125rem;
  border-radius: 9999px;
  background-color: rgb(228 228 231);
}
.dark .filter-range__track {
  background-color: rgb(63 63 70);
}
.filter-range__fill {
  position: absolute;
  top: 0;
  bottom: 0;
  left: var(--lo);
  right: calc(100% - var(--hi));
  border-radius: 9999px;
  background-color: rgb(24 24 27);
}
.dark .filter-range__fill {
  background-color: rgb(244 244 245);
}

/* Os dois campos ficam um sobre o outro; só as alças recebem o mouse. */
.filter-range__input {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  margin: 0;
  background: transparent;
  pointer-events: none;
  appearance: none;
  -webkit-appearance: none;
}
.filter-range__input:focus {
  outline: none;
}
.filter-range__input::-webkit-slider-runnable-track {
  background: transparent;
  height: 100%;
}
.filter-range__input::-moz-range-track {
  background: transparent;
  height: 100%;
}
.filter-range__input::-webkit-slider-thumb {
  -webkit-appearance: none;
  pointer-events: auto;
  height: 1.125rem;
  width: 1.125rem;
  margin-top: 0.0625rem;
  border-radius: 9999px;
  border: 1px solid rgb(212 212 216);
  background: white;
  box-shadow: 0 1px 3px rgb(0 0 0 / 0.25);
  cursor: grab;
  transition:
    transform 0.15s,
    box-shadow 0.15s;
}
.filter-range__input::-moz-range-thumb {
  pointer-events: auto;
  height: 1.125rem;
  width: 1.125rem;
  border-radius: 9999px;
  border: 1px solid rgb(212 212 216);
  background: white;
  box-shadow: 0 1px 3px rgb(0 0 0 / 0.25);
  cursor: grab;
}
.filter-range__input:hover::-webkit-slider-thumb {
  transform: scale(1.1);
}
.filter-range__input:active::-webkit-slider-thumb {
  cursor: grabbing;
  transform: scale(1.15);
}
.filter-range__input:focus-visible::-webkit-slider-thumb {
  box-shadow:
    0 1px 3px rgb(0 0 0 / 0.25),
    0 0 0 3px color-mix(in srgb, var(--color-primary, #b91c1c) 35%, transparent);
}
.filter-range__input:focus-visible::-moz-range-thumb {
  box-shadow:
    0 1px 3px rgb(0 0 0 / 0.25),
    0 0 0 3px color-mix(in srgb, var(--color-primary, #b91c1c) 35%, transparent);
}
.filter-range__input:disabled::-webkit-slider-thumb {
  cursor: not-allowed;
}

.filter-range__value {
  font-weight: 500;
  font-variant-numeric: tabular-nums;
  color: rgb(63 63 70);
}
.dark .filter-range__value {
  color: rgb(212 212 216);
}

@media (prefers-reduced-motion: reduce) {
  .filter-range__input::-webkit-slider-thumb {
    transition: none;
  }
}
</style>
