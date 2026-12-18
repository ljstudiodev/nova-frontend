<template>
  <div
    class="bg-white dark:bg-zinc-800 rounded-lg shadow-md overflow-hidden border border-zinc-200 dark:border-zinc-700 dark:shadow-xl dark:shadow-black/25"
  >
    <div class="p-6 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
      <component
        :is="item.to ? RouterLink : 'button'"
        v-for="item in items"
        :key="item.key"
        v-bind="item.to ? { to: item.to } : { type: 'button' }"
        class="group flex flex-col items-start gap-3 text-left rounded-lg border border-zinc-200 dark:border-zinc-600 bg-white dark:bg-zinc-700 p-5 hover:shadow-lg hover:border-zinc-300 dark:hover:border-zinc-500 transition-all"
        @click="item.onClick?.()"
      >
        <div
          class="w-10 h-10 rounded-full bg-red-50 dark:bg-red-900/30 flex items-center justify-center"
        >
          <component :is="item.icon" class="w-5 h-5 text-red-700 dark:text-red-400" weight="duotone" />
        </div>
        <div>
          <p class="font-semibold text-zinc-900 dark:text-zinc-50">{{ item.title }}</p>
          <p class="text-sm text-zinc-500 dark:text-zinc-300 mt-1">{{ item.description }}</p>
        </div>
      </component>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { PhPlusCircle, PhUsers, PhChartLineUp, PhLifebuoy } from '@phosphor-icons/vue'
import { useHelp } from '@/composables/useHelp'

const { t } = useI18n()
const { openHelp } = useHelp()

const items = computed(() => [
  {
    key: 'create',
    to: { name: 'admin-courses-create' },
    icon: PhPlusCircle,
    title: t('home.trainer_resources.create_title'),
    description: t('home.trainer_resources.create_description'),
  },
  {
    key: 'students',
    to: { name: 'trainer-students' },
    icon: PhUsers,
    title: t('home.trainer_resources.students_title'),
    description: t('home.trainer_resources.students_description'),
  },
  {
    key: 'dashboard',
    to: { name: 'admin-dashboard' },
    icon: PhChartLineUp,
    title: t('home.trainer_resources.dashboard_title'),
    description: t('home.trainer_resources.dashboard_description'),
  },
  {
    key: 'help',
    onClick: openHelp,
    icon: PhLifebuoy,
    title: t('home.trainer_resources.help_title'),
    description: t('home.trainer_resources.help_description'),
  },
])
</script>
