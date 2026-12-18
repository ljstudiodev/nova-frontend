<template>
  <div class="bg-white dark:bg-zinc-700 rounded-sm shadow overflow-hidden">
    <div class="overflow-x-auto">
      <table class="min-w-full divide-y divide-zinc-200 dark:divide-zinc-600">
        <thead class="bg-zinc-50 dark:bg-zinc-800/50">
          <tr>
            <th
              v-for="column in columns"
              :key="column.key"
              :class="[
                'px-6 py-3 text-xs font-medium text-zinc-600 dark:text-zinc-300 uppercase tracking-wider',
                column.align === 'right' ? 'text-right' : 'text-left',
              ]"
            >
              {{ column.label }}
            </th>
          </tr>
        </thead>
        <tbody class="bg-white dark:bg-zinc-700 divide-y divide-zinc-200 dark:divide-zinc-600">
          <tr
            v-for="(item, index) in data"
            :key="getRowKey(item, index)"
            class="hover:bg-zinc-50 dark:hover:bg-zinc-600/50 transition-colors"
          >
            <td
              v-for="column in columns"
              :key="column.key"
              :class="[
                'px-6 py-4',
                column.align === 'right' ? 'text-right' : 'text-left',
                column.nowrap !== false ? 'whitespace-nowrap' : '',
              ]"
            >
              <slot
                :name="`cell-${column.key}`"
                :item="item"
                :value="getNestedValue(item, column.key)"
                :index="index"
              >
                <span
                  :class="[
                    'text-sm',
                    column.fontWeight === 'medium'
                      ? 'font-medium text-zinc-900 dark:text-zinc-50'
                      : 'text-zinc-700 dark:text-zinc-200',
                  ]"
                >
                  {{ getNestedValue(item, column.key) || '-' }}
                </span>
              </slot>
            </td>
          </tr>

          <tr v-if="data.length === 0">
            <td :colspan="columns.length" class="px-6 py-12">
              <slot name="empty">
                <EmptyState
                  :title="emptyTitle"
                  :description="emptyDescription"
                  :action-text="emptyActionText"
                  :icon="emptyIcon"
                  @action-click="$emit('empty-action-click')"
                />
              </slot>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <slot name="pagination" />
  </div>
</template>

<script setup>
import EmptyState from '../feedback/EmptyState.vue'

const props = defineProps({
  columns: {
    type: Array,
    required: true,
  },
  data: {
    type: Array,
    required: true,
  },
  rowKey: {
    type: [String, Function],
    default: 'id',
  },
  emptyTitle: {
    type: String,
    default: 'Nenhum registro encontrado',
  },
  emptyDescription: {
    type: String,
    default: '',
  },
  emptyActionText: {
    type: String,
    default: '',
  },
  emptyIcon: {
    type: String,
    default: 'document',
  },
})

defineEmits(['empty-action-click'])

const getRowKey = (item, index) => {
  if (typeof props.rowKey === 'function') {
    return props.rowKey(item, index)
  }
  return item[props.rowKey] || index
}

const getNestedValue = (obj, path) => {
  return path.split('.').reduce((current, prop) => current?.[prop], obj)
}
</script>
