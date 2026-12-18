<template>
  <div class="space-y-4">
    <h3 class="text-lg font-semibold text-zinc-900 dark:text-zinc-100 mb-4">
      {{ question.question }}
    </h3>

    <textarea
      :value="modelValue || ''"
      @input="emit('update:modelValue', $event.target.value)"
      :disabled="disabled"
      rows="6"
      placeholder="Digite sua resposta aqui..."
      class="w-full p-4 rounded-lg border-2 border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 dark:placeholder-zinc-500 focus:outline-none focus:border-red-500 dark:focus:border-red-600 transition-colors resize-none"
      :class="{ 'cursor-not-allowed opacity-60': disabled }"
    />

    <p class="text-xs text-zinc-500 dark:text-zinc-400">
      Questão dissertativa — será corrigida manualmente.
    </p>
  </div>
</template>

<script setup>
defineProps({
  question: {
    type: Object,
    required: true,
  },
  modelValue: {
    type: String,
    default: '',
  },
  disabled: {
    type: Boolean,
    default: false,
  },
})

const emit = defineEmits(['update:modelValue'])
</script>
