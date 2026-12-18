<template>
  <nav aria-label="Progresso" data-testid="wizard-stepper">
    <ol class="flex items-center">
      <li
        v-for="(step, index) in steps"
        :key="step.key"
        class="flex items-center"
        :class="index < steps.length - 1 ? 'flex-1' : ''"
      >
        <button
          type="button"
          class="step"
          :class="`step--${stateOf(index + 1)}`"
          :disabled="!canSelect(index + 1)"
          :aria-current="index + 1 === current ? 'step' : undefined"
          :data-testid="`step-${index + 1}`"
          @click="$emit('select', index + 1)"
        >
          <span class="step__circle">
            <Check v-if="index + 1 < current" class="w-4 h-4" :stroke-width="3" />
            <template v-else>{{ index + 1 }}</template>
          </span>
          <span class="step__label">
            <span class="step__name">{{ step.label }}</span>
            <span v-if="step.optional" class="step__optional">{{ optionalLabel }}</span>
          </span>
        </button>

        <span
          v-if="index < steps.length - 1"
          class="connector"
          :class="{ 'connector--done': index + 1 < current }"
          aria-hidden="true"
        />
      </li>
    </ol>
  </nav>
</template>

<script setup>
/**
 * WizardStepper — indicador de etapas de um assistente (apresentação).
 *
 * Etapa concluída: círculo tingido com check, clicável para voltar a ela. Etapa atual: círculo
 * cheio na cor do tenant. Próximas: círculo cinza, sem clique (avançar é pelo botão do assistente,
 * que valida a etapa). Em tela estreita só os círculos aparecem; o nome da etapa atual vem do pai.
 */
import { Check } from 'lucide-vue-next'
import { useTenantColors } from '@/composables/useTenantColors'

const { primaryColor } = useTenantColors()

const props = defineProps({
  /** [{ key, label, optional? }] na ordem das etapas. */
  steps: { type: Array, required: true },
  /** Etapa atual, começando em 1. */
  current: { type: Number, required: true },
  /** Trava o clique nas etapas concluídas (ex.: enquanto algo está sendo salvo). */
  disabled: { type: Boolean, default: false },
  optionalLabel: { type: String, default: 'Opcional' },
})

defineEmits(['select'])

const stateOf = (step) => {
  if (step < props.current) return 'done'
  if (step === props.current) return 'current'
  return 'todo'
}

// Só dá para voltar a uma etapa já concluída.
const canSelect = (step) => !props.disabled && step < props.current
</script>

<style scoped>
.step {
  display: inline-flex;
  align-items: center;
  gap: 0.75rem;
  border-radius: 9999px;
  text-align: left;
}
.step:disabled {
  cursor: default;
}
.step--done:not(:disabled) {
  cursor: pointer;
}

.step__circle {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 2rem;
  height: 2rem;
  border-radius: 9999px;
  font-size: 0.875rem;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  transition: all 0.2s;
}
.step--todo .step__circle {
  background-color: rgb(228, 228, 231);
  color: rgb(113, 113, 122);
}
.dark .step--todo .step__circle {
  background-color: rgb(63, 63, 70);
  color: rgb(161, 161, 170);
}
.step--current .step__circle {
  background-color: v-bind('primaryColor');
  color: white;
}
.step--done .step__circle {
  background-color: v-bind('primaryColor + "1F"');
  color: v-bind('primaryColor');
}
.dark .step--done .step__circle {
  filter: brightness(1.3);
}
.step--done:not(:disabled):hover .step__circle {
  background-color: v-bind('primaryColor + "33"');
}

.step__label {
  display: none;
  flex-direction: column;
  line-height: 1.2;
}
@media (min-width: 640px) {
  .step__label {
    display: flex;
  }
}
.step__name {
  font-size: 0.875rem;
  font-weight: 500;
  color: rgb(161, 161, 170);
}
.step--current .step__name {
  font-weight: 600;
  color: rgb(24, 24, 27);
}
.dark .step--current .step__name {
  color: white;
}
.step--done .step__name {
  color: rgb(82, 82, 91);
}
.dark .step--done .step__name {
  color: rgb(212, 212, 216);
}
.step__optional {
  margin-top: 0.125rem;
  font-size: 0.6875rem;
  color: rgb(161, 161, 170);
}

.connector {
  flex: 1;
  height: 2px;
  margin: 0 0.75rem;
  border-radius: 9999px;
  background-color: rgb(228, 228, 231);
  transition: background-color 0.3s;
}
.dark .connector {
  background-color: rgb(63, 63, 70);
}
.connector--done {
  background-color: v-bind('primaryColor');
}
</style>
