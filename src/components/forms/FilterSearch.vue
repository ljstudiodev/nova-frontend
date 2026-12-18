<template>
  <label class="filter-search relative block" data-testid="filter-search">
    <span class="sr-only">{{ label || placeholder }}</span>
    <svg
      class="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400 dark:text-zinc-500"
      fill="none"
      stroke="currentColor"
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      <path
        stroke-linecap="round"
        stroke-linejoin="round"
        stroke-width="2"
        d="M21 21l-4.35-4.35M11 19a8 8 0 100-16 8 8 0 000 16z"
      />
    </svg>
    <input
      type="text"
      class="filter-search__input w-full rounded-md border py-2 pl-9 pr-9 text-sm text-zinc-900 placeholder-zinc-400 transition-colors focus:outline-none dark:text-zinc-50 dark:placeholder-zinc-500"
      data-testid="filter-search-input"
      :value="modelValue"
      :placeholder="placeholder"
      autocomplete="off"
      @input="onInput"
    />
    <button
      v-if="modelValue"
      type="button"
      class="absolute right-2 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full text-zinc-400 transition-colors hover:bg-zinc-200 hover:text-zinc-700 dark:hover:bg-zinc-600 dark:hover:text-zinc-100"
      :aria-label="clearLabel"
      data-testid="filter-search-clear"
      @click.prevent="clear"
    >
      <svg class="h-3.5 w-3.5" fill="none" stroke="currentColor" stroke-width="2.25" viewBox="0 0 24 24" aria-hidden="true">
        <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" />
      </svg>
    </button>
  </label>
</template>

<script setup>
/**
 * FilterSearch — campo de busca simples (branco, fio cinza que escurece ao focar), com lupa à esquerda e um X para
 * limpar, para o topo da barra lateral de filtros. Só apresentação: emite
 * `update:modelValue` e `input` (para a view aplicar o debounce da busca).
 */
defineProps({
  modelValue: { type: String, default: '' },
  placeholder: { type: String, default: '' },
  // Texto para leitores de tela (sem ele, usa o placeholder).
  label: { type: String, default: '' },
  clearLabel: { type: String, default: 'Limpar busca' },
})

const emit = defineEmits(['update:modelValue', 'input'])

const clear = () => {
  emit('update:modelValue', '')
  emit('input', '')
}

const onInput = (event) => {
  emit('update:modelValue', event.target.value)
  emit('input', event.target.value)
}
</script>

<style scoped>
/* Campo branco com fio cinza; ao focar, o fio escurece (sem brilho colorido). */
.filter-search__input {
  border-color: rgb(212 212 216);
  background-color: white;
}
.dark .filter-search__input {
  border-color: rgb(63 63 70);
  background-color: transparent;
}
.filter-search__input:hover {
  border-color: rgb(161 161 170);
}
.dark .filter-search__input:hover {
  border-color: rgb(113 113 122);
}
.filter-search__input:focus {
  border-color: rgb(24 24 27);
}
.dark .filter-search__input:focus {
  border-color: rgb(228 228 231);
}
</style>
