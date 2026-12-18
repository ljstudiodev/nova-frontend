<template>
  <component
    :is="tag"
    :to="to"
    :href="href"
    :type="type"
    :disabled="disabled || loading"
    :class="buttonClasses"
    @click="handleClick"
  >
    <svg v-if="loading" class="animate-spin h-4 w-4 mr-2" fill="none" viewBox="0 0 24 24">
      <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4" />
      <path
        class="opacity-75"
        fill="currentColor"
        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
      />
    </svg>

    <slot name="icon-left">
      <component
        v-if="iconLeft"
        :is="iconLeft"
        :class="['w-5 h-5', { 'mr-2': $slots.default || text }]"
      />
    </slot>

    <span v-if="text || $slots.default">
      <slot>{{ text }}</slot>
    </span>

    <slot name="icon-right">
      <component
        v-if="iconRight"
        :is="iconRight"
        :class="['w-5 h-5', { 'ml-2': $slots.default || text }]"
      />
    </slot>
  </component>
</template>

<script setup>
import { computed } from 'vue'
import { useTenantColors } from '@/composables/useTenantColors'

const { primaryColor } = useTenantColors()

const props = defineProps({
  variant: {
    type: String,
    default: 'primary',
    validator: (value) =>
      ['primary', 'secondary', 'danger', 'success', 'ghost', 'link'].includes(value),
  },
  size: {
    type: String,
    default: 'md',
    validator: (value) => ['xs', 'sm', 'md', 'lg', 'xl'].includes(value),
  },
  text: {
    type: String,
    default: '',
  },
  iconLeft: {
    type: [Object, String],
    default: null,
  },
  iconRight: {
    type: [Object, String],
    default: null,
  },
  loading: {
    type: Boolean,
    default: false,
  },
  disabled: {
    type: Boolean,
    default: false,
  },
  block: {
    type: Boolean,
    default: false,
  },
  to: {
    type: [String, Object],
    default: null,
  },
  href: {
    type: String,
    default: null,
  },
  type: {
    type: String,
    default: 'button',
  },
})

const emit = defineEmits(['click'])

const tag = computed(() => {
  if (props.to) return 'router-link'
  if (props.href) return 'a'
  return 'button'
})

const buttonClasses = computed(() => {
  const base =
    'inline-flex items-center justify-center font-medium rounded-sm transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2'

  const sizes = {
    xs: 'px-2.5 py-1.5 text-xs',
    sm: 'px-3 py-2 text-sm',
    md: 'px-4 py-2 text-sm',
    lg: 'px-5 py-3 text-base',
    xl: 'px-6 py-3.5 text-base',
  }

  const variants = {
    primary: 'btn-primary',
    secondary: 'btn-secondary',
    danger: 'btn-danger',
    success: 'btn-success',
    ghost: 'btn-ghost',
    link: 'btn-link',
  }

  const width = props.block ? 'w-full' : ''

  return [base, sizes[props.size], variants[props.variant], width].join(' ')
})

const handleClick = (event) => {
  if (!props.disabled && !props.loading) {
    emit('click', event)
  }
}
</script>

<style scoped>
.btn-primary {
  background-color: v-bind('primaryColor');
  color: white;
}

.btn-primary:hover:not(:disabled) {
  filter: brightness(0.9);
}

.btn-primary:focus {
  --tw-ring-color: v-bind('primaryColor');
}

.btn-primary:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.btn-secondary {
  background-color: rgb(228, 228, 231);
  color: rgb(63, 63, 70);
}

.btn-secondary:hover:not(:disabled) {
  background-color: rgb(212, 212, 216);
}

.btn-secondary:focus {
  --tw-ring-color: rgb(113, 113, 122);
}

.btn-secondary:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.dark .btn-secondary {
  background-color: rgb(63, 63, 70);
  color: rgb(212, 212, 216);
}

.dark .btn-secondary:hover:not(:disabled) {
  background-color: rgb(82, 82, 91);
}

.btn-danger {
  background-color: v-bind('primaryColor');
  color: white;
}

.btn-danger:hover:not(:disabled) {
  filter: brightness(0.85);
}

.btn-danger:focus {
  --tw-ring-color: v-bind('primaryColor');
}

.btn-danger:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.btn-success {
  background-color: rgb(22, 163, 74);
  color: white;
}

.btn-success:hover:not(:disabled) {
  background-color: rgb(21, 128, 61);
}

.btn-success:focus {
  --tw-ring-color: rgb(34, 197, 94);
}

.btn-success:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.btn-ghost {
  background-color: transparent;
  color: rgb(63, 63, 70);
}

.btn-ghost:hover:not(:disabled) {
  background-color: rgb(244, 244, 245);
}

.btn-ghost:focus {
  --tw-ring-color: rgb(113, 113, 122);
}

.btn-ghost:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.dark .btn-ghost {
  color: rgb(212, 212, 216);
}

.dark .btn-ghost:hover:not(:disabled) {
  background-color: rgb(39, 39, 42);
}

.btn-link {
  background-color: transparent;
  color: v-bind('primaryColor');
}

.btn-link:hover:not(:disabled) {
  text-decoration: underline;
}

.btn-link:focus {
  --tw-ring-color: v-bind('primaryColor');
}

.btn-link:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.dark .btn-link {
  color: v-bind('primaryColor');
  filter: brightness(1.2);
}
</style>
