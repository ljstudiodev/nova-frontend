<template>
  <button
    type="button"
    role="switch"
    class="filter-toggle"
    :aria-checked="modelValue"
    data-testid="filter-toggle"
    @click="toggle"
  >
    <span class="flex min-w-0 flex-1 items-baseline gap-1.5 text-left">
      <span class="truncate">{{ label }}</span>
      <span v-if="count != null" class="text-[11px] tabular-nums text-zinc-400 dark:text-zinc-500" data-testid="filter-toggle-count">
        {{ count }}
      </span>
    </span>
    <span class="filter-toggle__switch" :class="{ 'is-on': modelValue }" aria-hidden="true">
      <span class="filter-toggle__knob"></span>
    </span>
  </button>
</template>

<script setup>
/**
 * FilterToggle — interruptor "ligado/desligado" de uma linha (rótulo, número opcional e a chave à
 * direita), para filtros de sim/não como "Somente gratuitos". Só apresentação: emite
 * `update:modelValue` e `change` com o novo valor.
 */
const props = defineProps({
  modelValue: { type: Boolean, default: false },
  label: { type: String, default: '' },
  count: { type: Number, default: null },
})

const emit = defineEmits(['update:modelValue', 'change'])

const toggle = () => {
  emit('update:modelValue', !props.modelValue)
  emit('change', !props.modelValue)
}
</script>

<style scoped>
.filter-toggle {
  display: flex;
  width: 100%;
  align-items: center;
  gap: 0.75rem;
  border-radius: 0.5rem;
  font-size: 0.8125rem;
  color: rgb(63 63 70);
}
.dark .filter-toggle {
  color: rgb(212 212 216);
}
.filter-toggle:hover {
  color: rgb(9 9 11);
}
.dark .filter-toggle:hover {
  color: white;
}
.filter-toggle:focus-visible {
  outline: 2px solid var(--color-primary, #b91c1c);
  outline-offset: 3px;
}

.filter-toggle__switch {
  position: relative;
  height: 1.25rem;
  width: 2.25rem;
  flex-shrink: 0;
  border-radius: 9999px;
  background-color: rgb(212 212 216);
  transition: background-color 0.2s;
}
.dark .filter-toggle__switch {
  background-color: rgb(82 82 91);
}
.filter-toggle__switch.is-on {
  background-color: rgb(24 24 27);
}
.dark .filter-toggle__switch.is-on {
  background-color: rgb(244 244 245);
}
.filter-toggle__knob {
  position: absolute;
  top: 0.125rem;
  left: 0.125rem;
  height: 1rem;
  width: 1rem;
  border-radius: 9999px;
  background-color: white;
  box-shadow: 0 1px 2px rgb(0 0 0 / 0.25);
  transition: transform 0.2s cubic-bezier(0.3, 1.3, 0.5, 1);
}
.dark .filter-toggle__switch.is-on .filter-toggle__knob {
  background-color: rgb(24 24 27);
}
.filter-toggle__switch.is-on .filter-toggle__knob {
  transform: translateX(1rem);
}

@media (prefers-reduced-motion: reduce) {
  .filter-toggle__switch,
  .filter-toggle__knob {
    transition: none;
  }
}
</style>
