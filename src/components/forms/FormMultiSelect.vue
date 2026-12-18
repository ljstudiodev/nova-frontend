<template>
  <div class="relative" ref="dropdownRef">
    <label
      v-if="label && !isFloating"
      :for="id"
      class="block text-sm font-medium text-zinc-700 dark:text-zinc-200 mb-2"
    >
      {{ label }}
      <span v-if="required" class="text-red-600 dark:text-red-400 ml-1">*</span>
    </label>

    <div
      :id="id"
      ref="buttonRef"
      role="combobox"
      aria-haspopup="listbox"
      :aria-expanded="isOpen"
      :tabindex="disabled ? -1 : 0"
      data-testid="multiselect-trigger"
      @click="toggleDropdown"
      @keydown.enter.prevent="toggleDropdown"
      @keydown.space.prevent="toggleDropdown"
      class="dropdown-button relative w-full flex items-center justify-between gap-2 pr-3 bg-white dark:bg-zinc-700 border text-left transition-all duration-200 focus:outline-none"
      :class="[
        isFloating ? (isFlat ? 'min-h-[52px] py-0 rounded-md' : 'min-h-[48px] py-2.5 rounded-md') : 'min-h-[42px] py-2 rounded-lg',
        icon ? 'pl-11' : 'pl-3',
        isOpen
          ? 'dropdown-open'
          : isFlat
            ? 'border-transparent shadow-sm'
            : 'border-zinc-300 dark:border-zinc-500 hover:border-zinc-400 dark:hover:border-zinc-400',
        error ? 'border-red-600 dark:border-red-500' : '',
        disabled ? 'opacity-50 cursor-not-allowed bg-zinc-50 dark:bg-zinc-800' : 'cursor-pointer',
      ]"
    >
      <svg
        v-if="icon"
        class="absolute left-3.5 w-5 h-5 pointer-events-none"
        :class="[isFlat ? 'top-4' : 'top-3.5', error ? 'text-red-600 dark:text-red-400' : 'text-zinc-400 dark:text-zinc-400']"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
        aria-hidden="true"
      >
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.75" :d="icon" />
      </svg>

      <span
        v-if="isFloating"
        class="float-label pointer-events-none absolute text-zinc-500 dark:text-zinc-300"
        :style="isFlat ? { '--lx': icon ? '2.75rem' : '0.75rem' } : null"
        :class="[
          icon ? 'left-11' : 'left-3',
          isFlat ? 'flat-label' : '',
          selectedOptions.length || isOpen ? 'float-label-up' : '',
          error ? 'text-red-600 dark:text-red-400' : '',
        ]"
      >
        {{ label || placeholder }}<span v-if="required" class="text-red-600 dark:text-red-400 ml-0.5">*</span>
      </span>

      <div class="flex flex-wrap items-center gap-1.5 min-w-0" :class="isFlat && selectedOptions.length ? 'pt-[23px] pb-2' : ''">
        <span v-if="selectedOptions.length === 0 && !isFloating" class="text-sm text-zinc-400 dark:text-zinc-400">
          {{ placeholder }}
        </span>
        <span
          v-for="option in selectedOptions"
          :key="getOptionValue(option)"
          data-testid="multiselect-chip"
          class="chip group inline-flex items-center max-w-full pl-1.5 pr-1.5 hover:pr-1 py-0.5 rounded text-xs font-medium"
        >
          <span class="truncate">{{ getOptionLabel(option) }}</span>
          <button
            v-if="!disabled"
            type="button"
            data-testid="multiselect-chip-remove"
            class="chip-remove flex-shrink-0 rounded-sm overflow-hidden w-0 p-0 opacity-0 group-hover:w-3 group-hover:ml-0.5 group-hover:p-px group-hover:opacity-100 focus:w-3 focus:ml-0.5 focus:p-px focus:opacity-100 transition-all"
            :aria-label="`Remover ${getOptionLabel(option)}`"
            @click.stop="toggleOption(option)"
          >
            <svg class="w-2.5 h-2.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.25" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </span>
      </div>

      <svg
        class="w-5 h-5 text-zinc-400 transition-transform duration-200 flex-shrink-0"
        :class="{ 'rotate-180': isOpen }"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
      >
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7" />
      </svg>
    </div>

    <Teleport to="body">
      <transition
        enter-active-class="transition ease-out duration-100"
        enter-from-class="transform opacity-0 scale-95"
        enter-to-class="transform opacity-100 scale-100"
        leave-active-class="transition ease-in duration-75"
        leave-from-class="transform opacity-100 scale-100"
        leave-to-class="transform opacity-0 scale-95"
      >
        <div
          v-if="isOpen"
          ref="teleportedRef"
          :style="dropdownStyle"
          class="fixed bg-white dark:bg-zinc-700 border border-zinc-200 dark:border-zinc-600 rounded-lg shadow-lg overflow-hidden"
          style="z-index: 99999;"
        >
          <div
            v-if="searchable"
            class="p-2 border-b border-zinc-200 dark:border-zinc-600 bg-zinc-50 dark:bg-zinc-800/50"
          >
            <input
              ref="searchInputRef"
              v-model="searchQuery"
              type="text"
              placeholder="Buscar..."
              class="search-input w-full px-3 py-2 text-sm bg-white dark:bg-zinc-600 border border-zinc-300 dark:border-zinc-500 rounded-md focus:outline-none focus:ring-2 focus:border-transparent text-zinc-900 dark:text-zinc-50 placeholder-zinc-400"
              @click.stop
            />
          </div>

          <div role="listbox" aria-multiselectable="true" class="max-h-60 overflow-y-auto py-1 scrollbar-thin">
            <button
              v-for="option in filteredOptions"
              :key="getOptionValue(option)"
              type="button"
              role="option"
              :aria-selected="isSelected(option)"
              data-testid="multiselect-option"
              @click="toggleOption(option)"
              class="option-item w-full px-4 py-2.5 text-left text-sm transition-colors flex items-center gap-3"
              :class="
                isSelected(option)
                  ? 'option-selected'
                  : 'text-zinc-900 dark:text-zinc-50 hover:bg-zinc-50 dark:hover:bg-zinc-600/50'
              "
            >
              <span
                class="w-4 h-4 rounded border-2 flex items-center justify-center flex-shrink-0"
                :class="isSelected(option) ? 'checkbox-checked' : 'border-zinc-300 dark:border-zinc-500'"
              >
                <svg v-if="isSelected(option)" class="w-2.5 h-2.5 text-white" fill="currentColor" viewBox="0 0 20 20">
                  <path fill-rule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clip-rule="evenodd" />
                </svg>
              </span>
              <span class="truncate">{{ getOptionLabel(option) }}</span>
            </button>

            <div
              v-if="filteredOptions.length === 0"
              class="px-4 py-6 text-center text-sm text-zinc-500 dark:text-zinc-300"
            >
              Nenhuma opção encontrada
            </div>
          </div>
        </div>
      </transition>
    </Teleport>

    <p v-if="error" class="mt-1.5 text-sm text-red-600 dark:text-red-400">{{ error }}</p>
    <p v-if="hint && !error" class="mt-1.5 text-xs text-zinc-500 dark:text-zinc-300">{{ hint }}</p>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useTenantColors } from '@/composables/useTenantColors'
import { useFormFieldStyle } from '@/composables/useFormFieldStyle'
import { useSelectSearch } from '@/composables/useSelectSearch'

const { primaryColor } = useTenantColors()

const props = defineProps({
  id: {
    type: String,
    default: () => `multiselect-${Math.random().toString(36).substr(2, 9)}`,
  },
  modelValue: { type: Array, default: () => [] },
  options: { type: Array, required: true },
  label: { type: String, default: '' },
  placeholder: { type: String, default: 'Selecione uma ou mais opções' },
  optionValue: { type: String, default: 'id' },
  optionLabel: { type: String, default: 'name' },
  searchable: { type: Boolean, default: false },
  required: { type: Boolean, default: false },
  disabled: { type: Boolean, default: false },
  error: { type: String, default: '' },
  hint: { type: String, default: '' },
  // SVG path ("d" attribute, 24x24 outline) of the icon shown inside the field.
  icon: { type: String, default: '' },
  // Label lives inside the field and floats up once something is chosen.
  floating: { type: Boolean, default: undefined },
  // Borderless look: white field with a soft shadow, meant for a tinted surface (use with `floating`).
  flat: { type: Boolean, default: undefined },
})

const emit = defineEmits(['update:modelValue', 'change'])

const { isFloating, isFlat } = useFormFieldStyle(props)

const getOptionValue = (option) => (typeof option === 'object' ? option[props.optionValue] : option)
const getOptionLabel = (option) => (typeof option === 'object' ? option[props.optionLabel] : option)

const {
  isOpen,
  searchQuery,
  dropdownStyle,
  dropdownRef,
  buttonRef,
  teleportedRef,
  searchInputRef,
  toggleDropdown: baseToggleDropdown,
  filterOptions,
} = useSelectSearch({
  getLabel: (opt) => String(getOptionLabel(opt) ?? ''),
  searchable: props.searchable,
})

const toggleDropdown = () => baseToggleDropdown(props.disabled)

const selectedOptions = computed(() =>
  props.modelValue
    .map((value) => props.options.find((opt) => getOptionValue(opt) === value))
    .filter((opt) => opt !== undefined),
)

const filteredOptions = computed(() => filterOptions(props.options))

const isSelected = (option) => props.modelValue.includes(getOptionValue(option))

// The dropdown stays open so several options can be picked in a row.
const toggleOption = (option) => {
  if (props.disabled) return
  const value = getOptionValue(option)
  const next = isSelected(option)
    ? props.modelValue.filter((v) => v !== value)
    : [...props.modelValue, value]
  emit('update:modelValue', next)
  emit('change', next)
}
</script>

<style scoped>
.float-label {
  top: 1.5rem;
  transform: translateY(-50%);
  font-size: 0.875rem;
  line-height: 1.25rem;
  padding: 0 0.25rem;
  border-radius: 0.25rem;
  transition: top 0.15s ease, left 0.15s ease, font-size 0.15s ease, background-color 0.15s ease;
}

/* Outlined style: the label rises onto the top border and interrupts the line. */
.float-label.float-label-up {
  top: 0;
  left: 0.75rem;
  font-size: 0.75rem;
  line-height: 1rem;
  background-color: #fff;
}

.dark .float-label.float-label-up {
  background-color: rgb(63 63 70);
}

/* Flat look: the label stays inside the field and just shrinks to the top. */
.float-label.flat-label {
  padding: 0;
  top: 1.625rem;
  left: var(--lx);
}

.float-label.float-label-up.flat-label,
.dark .float-label.float-label-up.flat-label {
  top: 0.5625rem;
  left: var(--lx);
  transform: none;
  font-size: 0.6875rem;
  line-height: 0.875rem;
  background-color: transparent;
}

.dropdown-button.dropdown-open .float-label {
  color: v-bind('primaryColor');
}

.scrollbar-thin::-webkit-scrollbar {
  width: 6px;
}

.scrollbar-thin::-webkit-scrollbar-track {
  @apply bg-zinc-100 dark:bg-zinc-800;
}

.scrollbar-thin::-webkit-scrollbar-thumb {
  @apply bg-zinc-300 dark:bg-zinc-600 rounded-full;
}

.dropdown-button.dropdown-open {
  border-color: v-bind('primaryColor');
}

.search-input:focus {
  --tw-ring-color: v-bind('primaryColor');
}

.chip {
  background-color: color-mix(in srgb, v-bind('primaryColor') 14%, transparent);
  color: v-bind('primaryColor');
}

.chip-remove:hover {
  background-color: color-mix(in srgb, v-bind('primaryColor') 22%, transparent);
}

.option-item.option-selected {
  background-color: color-mix(in srgb, v-bind('primaryColor') 12%, transparent);
  color: v-bind('primaryColor');
}

.checkbox-checked {
  background-color: v-bind('primaryColor');
  border-color: v-bind('primaryColor');
}
</style>
