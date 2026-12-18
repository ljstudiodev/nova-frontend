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
        class="absolute left-3.5 w-5 h-5 pointer-events-none"
        :class="[
          isFlat ? 'top-4' : 'top-3.5',
          error ? 'text-red-600 dark:text-red-400' : 'text-zinc-400 dark:text-zinc-400',
        ]"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
        aria-hidden="true"
      >
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.75" :d="icon" />
      </svg>

      <textarea
        :id="id"
        :value="modelValue"
        :rows="rows"
        :placeholder="placeholder"
        :disabled="disabled"
        :required="required"
        @input="$emit('update:modelValue', $event.target.value)"
        class="textarea-field w-full bg-white dark:bg-zinc-700 border transition-all duration-200 focus:outline-none focus:ring-2 text-sm text-zinc-900 dark:text-zinc-50 placeholder-zinc-400 dark:placeholder-zinc-400 pr-4"
        :class="[
          isFloating ? 'rounded-md pt-6 pb-3' : 'rounded-lg py-2.5',
          icon ? 'pl-11' : 'pl-4',
          resize ? 'resize-y' : 'resize-none',
          error
            ? 'border-red-600 dark:border-red-500 focus:border-red-600 dark:focus:border-red-500 focus:ring-red-600/20 dark:focus:ring-red-500/20'
            : isFlat
              ? 'border-transparent shadow-sm'
              : 'border-zinc-300 dark:border-zinc-500 hover:border-zinc-400 dark:hover:border-zinc-400',
          disabled ? 'opacity-50 cursor-not-allowed bg-zinc-50 dark:bg-zinc-800' : '',
        ]"
      ></textarea>

      <!-- A textarea is tall, so its label always stays small at the top instead of moving. -->
      <label
        v-if="label && isFloating"
        :for="id"
        class="textarea-label pointer-events-none absolute text-zinc-500 dark:text-zinc-300"
        :class="[
          isFlat ? 'textarea-label-flat' : 'textarea-label-outlined',
          icon ? 'left-11' : 'left-4',
          error ? 'text-red-600 dark:text-red-400' : '',
        ]"
      >
        {{ label }}<span v-if="required" class="text-red-600 dark:text-red-400 ml-0.5">*</span>
      </label>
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

const { primaryColor } = useTenantColors()

const props = defineProps({
  id: {
    type: String,
    default: () => `textarea-${Math.random().toString(36).substr(2, 9)}`,
  },
  label: { type: String, default: '' },
  modelValue: { type: [String, Number], default: '' },
  rows: { type: [Number, String], default: 4 },
  placeholder: { type: String, default: '' },
  disabled: { type: Boolean, default: false },
  required: { type: Boolean, default: false },
  resize: { type: Boolean, default: true },
  error: { type: String, default: '' },
  hint: { type: String, default: '' },
  // SVG path ("d" attribute, 24x24 outline) of the icon shown inside the field.
  icon: { type: String, default: '' },
  // Label inside the field; falls back to the surface style (e.g. ModalBody).
  floating: { type: Boolean, default: undefined },
  // Borderless look: white field with a soft shadow, meant for a tinted surface.
  flat: { type: Boolean, default: undefined },
})

defineEmits(['update:modelValue'])

const { isFloating, isFlat } = useFormFieldStyle(props)
</script>

<style scoped>
.textarea-field:not(.border-red-600):not(.dark\:border-red-500):focus {
  border-color: v-bind('primaryColor');
  --tw-ring-color: v-bind('primaryColor');
  --tw-ring-opacity: 0.2;
}

.textarea-label {
  font-size: 0.6875rem;
  line-height: 0.875rem;
}

/* Flat: sits inside the field, at the top. */
.textarea-label-flat {
  top: 0.5625rem;
}

/* Outlined: rises onto the top border, where its own background interrupts the line. */
.textarea-label-outlined {
  top: 0;
  left: 0.75rem;
  transform: translateY(-50%);
  padding: 0 0.25rem;
  font-size: 0.75rem;
  line-height: 1rem;
  background-color: #fff;
}

.dark .textarea-label-outlined {
  background-color: rgb(63 63 70);
}

.textarea-field:focus ~ .textarea-label {
  color: v-bind('primaryColor');
}
</style>
