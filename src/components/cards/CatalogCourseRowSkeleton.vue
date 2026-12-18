<template>
  <div class="divide-y divide-zinc-200 dark:divide-zinc-800" aria-hidden="true" data-testid="row-skeleton">
    <div
      v-for="n in count"
      :key="n"
      class="grid animate-pulse grid-cols-[8.5rem_minmax(0,1fr)] gap-x-4 gap-y-3 px-3 py-4 sm:grid-cols-[15rem_minmax(0,1fr)_8rem] sm:gap-6 sm:px-4 sm:py-5"
      data-testid="row-skeleton-item"
    >
      <div class="aspect-video rounded-lg bg-zinc-200 dark:bg-zinc-700"></div>
      <div class="space-y-2.5">
        <div class="h-2.5 w-20 rounded bg-zinc-200 dark:bg-zinc-700"></div>
        <div class="h-4 w-3/4 rounded bg-zinc-200 dark:bg-zinc-700"></div>
        <div class="h-3 w-full rounded bg-zinc-100 dark:bg-zinc-700/60"></div>
        <div class="flex items-center gap-2 pt-1">
          <div class="h-7 w-7 rounded-full bg-zinc-200 dark:bg-zinc-700"></div>
          <div class="h-3 w-24 rounded bg-zinc-200 dark:bg-zinc-700"></div>
        </div>
      </div>
      <div class="col-span-2 flex items-center justify-between sm:col-span-1 sm:flex-col sm:items-end sm:justify-end sm:gap-3">
        <div class="h-5 w-20 rounded bg-zinc-200 dark:bg-zinc-700"></div>
        <div class="h-8 w-24 rounded-lg bg-zinc-200 dark:bg-zinc-700"></div>
      </div>
    </div>
  </div>
</template>

<script setup>
/** Esqueleto da lista de cursos: mesma estrutura de `CatalogCourseRow`, para a tela não pular ao carregar. */
defineProps({
  count: { type: Number, default: 5 },
})
</script>
