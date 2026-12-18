<template>
  <div class="bg-white dark:bg-zinc-800 rounded-lg shadow-sm border border-zinc-200 dark:border-zinc-700 overflow-hidden">
    <table class="w-full">
      <tbody>
        <template v-for="group in groups" :key="group.title">
          <!-- Category divider — spans both columns instead of being a
               repeated value in its own column: with only ~14 rows total,
               the group itself IS the header, so there's no separate column
               (or <thead>) spelling out "Category / Metric / Value" either. -->
          <tr>
            <td
              colspan="2"
              class="px-5 py-2.5 text-xs font-bold uppercase tracking-wide text-zinc-500 dark:text-zinc-400 bg-zinc-50 dark:bg-zinc-900/40 leading-none"
            >
              <!-- vertical-align: middle (not inline-flex + items-center):
                   it's the classic icon-next-to-text centering technique
                   for a reason — flexbox cross-axis alignment is one of
                   html2canvas's documented weak spots (see the dashboard's
                   PDF export, which rasterizes this exact table), and
                   vertical-align on plain inline content renders
                   identically everywhere. Explicit w-3.5/h-3.5 sizing (vs.
                   the icon's implicit em-based size) keeps its box
                   predictable instead of inheriting text-xs's line-height
                   quirks. -->
              <font-awesome-icon
                v-if="group.icon"
                :icon="['fas', group.icon]"
                class="w-3.5 h-3.5 mr-2 align-middle text-zinc-400 dark:text-zinc-500"
              />
              <span class="align-middle">{{ group.title }}</span>
            </td>
          </tr>
          <tr
            v-for="row in group.rows"
            :key="row.label"
            class="border-t border-zinc-100 dark:border-zinc-700/60 hover:bg-zinc-50 dark:hover:bg-zinc-700/30 transition-colors"
          >
            <td class="px-5 py-2.5 text-sm text-zinc-600 dark:text-zinc-300">{{ row.label }}</td>
            <td class="px-5 py-2.5 text-sm font-semibold text-zinc-800 dark:text-zinc-100 text-right tabular-nums">
              {{ row.value }}
            </td>
          </tr>
        </template>
      </tbody>
    </table>
  </div>
</template>

<script setup>
defineProps({
  /** [{ title: String, icon?: String, rows: [{ label: String, value: String|Number }] }] */
  groups: { type: Array, default: () => [] },
})
</script>
