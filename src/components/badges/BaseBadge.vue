<template>
  <span :class="badgeClasses">
    <slot>{{ text }}</slot>
  </span>
</template>

<script setup>
import { computed } from 'vue'
import { useTenantColors } from '@/composables/useTenantColors'

const { primaryColor } = useTenantColors()

const props = defineProps({
  text: {
    type: String,
    default: '',
  },
  variant: {
    type: String,
    default: 'default',
    validator: (value) =>
      ['default', 'primary', 'success', 'warning', 'danger', 'info'].includes(value),
  },
  size: {
    type: String,
    default: 'md',
    validator: (value) => ['sm', 'md', 'lg'].includes(value),
  },
})

const badgeClasses = computed(() => {
  const base = 'inline-flex items-center font-semibold rounded-full'

  const sizes = {
    sm: 'px-2 py-0.5 text-xs',
    md: 'px-2.5 py-0.5 text-xs',
    lg: 'px-3 py-1 text-sm',
  }

  const variants = {
    default: 'badge-default',
    primary: 'badge-primary',
    success: 'badge-success',
    warning: 'badge-warning',
    danger: 'badge-danger',
    info: 'badge-info',
  }

  return [base, sizes[props.size], variants[props.variant]].join(' ')
})
</script>

<style scoped>
.badge-default {
  background-color: rgb(244, 244, 245);
  color: rgb(39, 39, 42);
}

.dark .badge-default {
  background-color: rgb(63, 63, 70);
  color: rgb(228, 228, 231);
}

.badge-primary {
  background-color: v-bind('primaryColor + "10"');
  color: v-bind('primaryColor');
}

.dark .badge-primary {
  background-color: v-bind('primaryColor + "20"');
  color: v-bind('primaryColor');
  filter: brightness(1.2);
}

.badge-success {
  background-color: rgb(220, 252, 231);
  color: rgb(22, 101, 52);
}

.dark .badge-success {
  background-color: rgb(20, 83, 45);
  color: rgb(187, 247, 208);
}

.badge-warning {
  background-color: rgb(254, 249, 195);
  color: rgb(113, 63, 18);
}

.dark .badge-warning {
  background-color: rgb(113, 63, 18);
  color: rgb(254, 240, 138);
}

.badge-danger {
  background-color: v-bind('primaryColor + "10"');
  color: v-bind('primaryColor');
}

.dark .badge-danger {
  background-color: v-bind('primaryColor + "20"');
  color: v-bind('primaryColor');
  filter: brightness(1.2);
}

.badge-info {
  background-color: rgb(207, 250, 254);
  color: rgb(21, 94, 117);
}

.dark .badge-info {
  background-color: rgb(21, 94, 117);
  color: rgb(165, 243, 252);
}
</style>
