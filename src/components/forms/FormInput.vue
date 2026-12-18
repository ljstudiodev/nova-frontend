<template>
  <div>
    <label
      v-if="label && !isFloating"
      :for="id"
      class="block text-sm font-medium text-zinc-700 dark:text-zinc-200 mb-2"
    >
      {{ label }}
      <span v-if="required" class="text-red-600 dark:text-red-400 ml-1">*</span>
    </label>

    <div class="relative">
      <svg
        v-if="icon"
        class="field-icon absolute left-3.5 top-1/2 -translate-y-1/2 w-5 h-5 pointer-events-none"
        :class="error ? 'text-red-600 dark:text-red-400' : 'text-zinc-400 dark:text-zinc-400'"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
        aria-hidden="true"
      >
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.75" :d="icon" />
      </svg>

      <input
        :id="id"
        :type="type"
        :value="modelValue"
        :placeholder="isFloating ? (placeholder || ' ') : placeholder"
        :disabled="disabled"
        :required="required"
        :autofocus="autofocus"
        @input="$emit('update:modelValue', $event.target.value)"
        class="input-field w-full bg-white dark:bg-zinc-700 border transition-all duration-200 focus:outline-none focus:ring-2 text-zinc-900 dark:text-zinc-50 placeholder-zinc-400 dark:placeholder-zinc-400"
        :class="[
          isFloating ? (isFlat ? 'float-input h-[52px] rounded-md text-sm pt-4' : 'float-input h-12 rounded-md text-sm') : 'py-2.5 rounded-lg',
          icon ? 'pl-11' : 'pl-4',
          $slots.trailing || error ? 'pr-11' : 'pr-4',
          error
            ? 'border-red-600 dark:border-red-500 focus:border-red-600 dark:focus:border-red-500 focus:ring-red-600/20 dark:focus:ring-red-500/20'
            : isFlat
              ? 'border-transparent shadow-sm'
              : 'border-zinc-300 dark:border-zinc-500 hover:border-zinc-400 dark:hover:border-zinc-400',
          disabled ? 'opacity-50 cursor-not-allowed bg-zinc-50 dark:bg-zinc-800' : '',
        ]"
      />

      <label
        v-if="label && isFloating"
        :for="id"
        class="float-label pointer-events-none absolute text-zinc-500 dark:text-zinc-300"
        :class="[icon ? 'left-11' : 'left-4', isFlat ? 'flat-label' : '', error ? 'text-red-600 dark:text-red-400' : '']"
        :style="isFlat ? { '--lx': icon ? '2.75rem' : '1rem' } : null"
      >
        {{ label }}<span v-if="required" class="text-red-600 dark:text-red-400 ml-0.5">*</span>
      </label>

      <div
        v-if="$slots.trailing"
        class="absolute inset-y-0 right-0 flex items-center pr-3"
      >
        <slot name="trailing" />
      </div>

      <div
        v-else-if="error"
        class="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none"
      >
        <svg
          class="w-5 h-5 text-red-600 dark:text-red-400"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            stroke-linecap="round"
            stroke-linejoin="round"
            stroke-width="2"
            d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
          />
        </svg>
      </div>
    </div>

    <p v-if="error" class="mt-1.5 text-sm text-red-600 dark:text-red-400 flex items-center gap-1">
      <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path
          stroke-linecap="round"
          stroke-linejoin="round"
          stroke-width="2"
          d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
        />
      </svg>
      {{ error }}
    </p>

    <p v-if="hint && !error" class="mt-1.5 text-xs text-zinc-500 dark:text-zinc-300">
      {{ hint }}
    </p>
  </div>
</template>

<script setup>
import { useTenantColors } from '@/composables/useTenantColors'
import { useFormFieldStyle } from '@/composables/useFormFieldStyle'

const { primaryColor, secondaryColor } = useTenantColors()

const props = defineProps({
  id: {
    type: String,
    default: () => `input-${Math.random().toString(36).substr(2, 9)}`,
  },
  label: {
    type: String,
    default: '',
  },
  modelValue: {
    type: [String, Number],
    default: '',
  },
  type: {
    type: String,
    default: 'text',
  },
  placeholder: {
    type: String,
    default: '',
  },
  disabled: {
    type: Boolean,
    default: false,
  },
  required: {
    type: Boolean,
    default: false,
  },
  error: {
    type: String,
    default: '',
  },
  hint: {
    type: String,
    default: '',
  },
  autofocus: {
    type: Boolean,
    default: false,
  },
  // SVG path ("d" attribute, 24x24 outline) of the icon shown inside the field.
  icon: {
    type: String,
    default: '',
  },
  // Label lives inside the field and floats up once it is focused or filled.
  floating: {
    type: Boolean,
    default: undefined,
  },
  // Borderless look: white field with a soft shadow, meant for a tinted surface.
  // The floating label then rests inside the field (small, at the top) instead of
  // sitting on the border. Only meaningful together with `floating`.
  flat: {
    type: Boolean,
    default: undefined,
  },
})

defineEmits(['update:modelValue'])

const { isFloating, isFlat } = useFormFieldStyle(props)
</script>

<style scoped>
.input-field:not(.border-red-600):not(.dark\:border-red-500):focus {
  border-color: v-bind('primaryColor');
  --tw-ring-color: v-bind('primaryColor');
  --tw-ring-opacity: 0.2;
}

/* ── Floating label ──────────────────────────────── */
/* Outlined style: the label rests inside the field and, once focused or filled,
   rises onto the top border, where its own background interrupts the line. */
.float-label {
  top: 50%;
  transform: translateY(-50%);
  font-size: 0.875rem;
  line-height: 1.25rem;
  padding: 0 0.25rem;
  border-radius: 0.25rem;
  background-color: transparent;
  transition: top 0.15s ease, left 0.15s ease, font-size 0.15s ease, background-color 0.15s ease;
}

/* The real placeholder only shows once the label has floated out of its way.
   (A blank placeholder is set when none is given so :placeholder-shown works.) */
.float-input::placeholder {
  color: transparent;
  transition: color 0.15s ease;
}

.float-input:focus::placeholder {
  color: rgb(161 161 170);
}

.float-input:focus ~ .float-label,
.float-input:not(:placeholder-shown) ~ .float-label {
  top: 0;
  left: 0.75rem;
  font-size: 0.75rem;
  line-height: 1rem;
  background-color: #fff;
}

.dark .float-input:focus ~ .float-label,
.dark .float-input:not(:placeholder-shown) ~ .float-label {
  background-color: rgb(63 63 70);
}

.float-input:focus ~ .float-label {
  color: v-bind('primaryColor');
}

/* Flat look: the label stays inside the field and just shrinks to the top. */
.float-label.flat-label {
  padding: 0;
  left: var(--lx);
}

.float-input:focus ~ .float-label.flat-label,
.float-input:not(:placeholder-shown) ~ .float-label.flat-label,
.dark .float-input:focus ~ .float-label.flat-label,
.dark .float-input:not(:placeholder-shown) ~ .float-label.flat-label {
  top: 0.5625rem;
  left: var(--lx);
  transform: none;
  font-size: 0.6875rem;
  line-height: 0.875rem;
  background-color: transparent;
}
</style>
