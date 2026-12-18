<template>
  <label class="sort-select" data-testid="sort-select">
    <span class="text-xs text-zinc-400 dark:text-zinc-500">{{ label }}</span>
    <span class="relative">
      <select
        class="sort-select__control"
        :value="modelValue"
        data-testid="sort-select-control"
        @change="onChange"
      >
        <option v-for="option in options" :key="option.value" :value="option.value">
          {{ option.label }}
        </option>
      </select>
      <svg
        class="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-400"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        viewBox="0 0 24 24"
        aria-hidden="true"
      >
        <path stroke-linecap="round" stroke-linejoin="round" d="M19 9l-7 7-7-7" />
      </svg>
    </span>
  </label>
</template>

<script setup>
/**
 * SortSelect — "Ordenar por" compacto (rótulo pequeno + seletor nativo), para o cabeçalho de uma
 * lista. Só apresentação: emite `update:modelValue` e `change`.
 */
defineProps({
  modelValue: { type: String, default: '' },
  label: { type: String, default: 'Ordenar' },
  /** [{ value, label }] */
  options: { type: Array, default: () => [] },
})

const emit = defineEmits(['update:modelValue', 'change'])

const onChange = (event) => {
  emit('update:modelValue', event.target.value)
  emit('change', event.target.value)
}
</script>

<style scoped>
.sort-select {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
}
.sort-select__control {
  appearance: none;
  padding: 0.375rem 2rem 0.375rem 0.75rem;
  border: 1px solid rgb(228 228 231);
  border-radius: 0.5rem;
  font-size: 0.8125rem;
  font-weight: 500;
  color: rgb(39 39 42);
  background-color: white;
  cursor: pointer;
  transition:
    border-color 0.15s,
    box-shadow 0.15s;
}
.dark .sort-select__control {
  color: rgb(244 244 245);
  background-color: rgb(39 39 42);
  border-color: rgb(63 63 70);
}
.sort-select__control:hover {
  border-color: rgb(161 161 170);
}
.dark .sort-select__control:hover {
  border-color: rgb(113 113 122);
}
.sort-select__control:focus-visible {
  outline: none;
  border-color: var(--color-primary, #b91c1c);
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--color-primary, #b91c1c) 20%, transparent);
}
</style>
