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

    <button
      :id="id"
      ref="buttonRef"
      type="button"
      @click="toggleDropdown"
      :disabled="disabled"
      class="dropdown-button relative w-full flex items-center justify-between pr-4 bg-white dark:bg-zinc-700 border text-left transition-all duration-200 focus:outline-none"
      :class="[
        isFloating ? (isFlat ? 'min-h-[52px] rounded-md' : 'min-h-[48px] rounded-md') : 'py-2.5 rounded-lg',
        icon ? 'pl-11' : 'pl-4',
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
        class="absolute left-3.5 top-1/2 -translate-y-1/2 w-5 h-5 pointer-events-none"
        :class="error ? 'text-red-600 dark:text-red-400' : 'text-zinc-400 dark:text-zinc-400'"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
        aria-hidden="true"
      >
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.75" :d="icon" />
      </svg>

      <template v-if="isFloating">
        <span
          class="float-label pointer-events-none absolute text-zinc-500 dark:text-zinc-300"
          :style="isFlat ? { '--lx': icon ? '2.75rem' : '1rem' } : null"
          :class="[
            icon ? 'left-11' : 'left-4',
            isFlat ? 'flat-label' : '',
            selectedOption || isOpen ? 'float-label-up' : '',
            error ? 'text-red-600 dark:text-red-400' : '',
          ]"
        >
          {{ label || placeholder }}<span v-if="required" class="text-red-600 dark:text-red-400 ml-0.5">*</span>
        </span>
        <span
          v-if="selectedOption"
          :class="isFlat ? 'pt-4' : ''"
          class="truncate text-sm text-zinc-900 dark:text-zinc-50"
        >
          {{ displayValue }}
        </span>
      </template>
      <span
        v-else
        class="truncate text-sm"
        :class="
          selectedOption ? 'text-zinc-900 dark:text-zinc-50' : 'text-zinc-400 dark:text-zinc-400'
        "
      >
        {{ displayValue }}
      </span>

      <svg
        class="w-5 h-5 text-zinc-400 transition-transform duration-200 flex-shrink-0 ml-auto"
        :class="{ 'rotate-180': isOpen }"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
      >
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7" />
      </svg>
    </button>

    <!-- Teleport dropdown outside modal/overflow contexts -->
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
            <div class="relative">
              <input
                ref="searchInputRef"
                v-model="searchQuery"
                type="text"
                placeholder="Buscar..."
                class="search-input w-full pl-9 pr-3 py-2 text-sm bg-white dark:bg-zinc-600 border border-zinc-300 dark:border-zinc-500 rounded-md focus:outline-none focus:ring-2 focus:border-transparent text-zinc-900 dark:text-zinc-50 placeholder-zinc-400"
                @click.stop
              />
              <svg
                class="absolute left-2.5 top-2.5 w-4 h-4 text-zinc-400"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="2"
                  d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                />
              </svg>
            </div>
          </div>

          <div class="max-h-60 overflow-y-auto py-1 scrollbar-thin">
            <button
              v-if="!required && !searchQuery && !hasEmptyOption && !hasInitialValue"
              type="button"
              @click="selectOption(null)"
              class="w-full px-4 py-2.5 text-left text-sm hover:bg-zinc-50 dark:hover:bg-zinc-600/50 transition-colors text-zinc-500 dark:text-zinc-300 italic"
            >
              {{ emptyLabel }}
            </button>

            <button
              v-for="option in filteredOptions"
              :key="getOptionValue(option)"
              type="button"
              @click="selectOption(option)"
              class="option-item w-full px-4 py-2.5 text-left text-sm transition-colors flex items-center justify-between group"
              :class="
                isSelected(option)
                  ? 'option-selected'
                  : 'text-zinc-900 dark:text-zinc-50 hover:bg-zinc-50 dark:hover:bg-zinc-600/50'
              "
            >
              <span class="truncate">{{ getOptionLabel(option) }}</span>
              <svg
                v-if="isSelected(option)"
                class="option-check w-5 h-5 flex-shrink-0 ml-2"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="2"
                  d="M5 13l4 4L19 7"
                />
              </svg>
            </button>

            <div
              v-if="filteredOptions.length === 0"
              class="px-4 py-8 text-center text-sm text-zinc-500 dark:text-zinc-300"
            >
              <svg
                class="mx-auto h-12 w-12 text-zinc-400 dark:text-zinc-500 mb-2"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="2"
                  d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
              Nenhuma opção encontrada
            </div>
          </div>
        </div>
      </transition>
    </Teleport>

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
import { computed, watch } from 'vue'
import { useTenantColors } from '@/composables/useTenantColors'
import { useFormFieldStyle } from '@/composables/useFormFieldStyle'
import { useSelectSearch } from '@/composables/useSelectSearch'

const { primaryColor, secondaryColor } = useTenantColors()

const props = defineProps({
  id: {
    type: String,
    default: () => `select-${Math.random().toString(36).substr(2, 9)}`,
  },
  modelValue: {
    type: [String, Number, null],
    default: null,
  },
  options: {
    type: Array,
    required: true,
  },
  label: {
    type: String,
    default: '',
  },
  placeholder: {
    type: String,
    default: 'Selecione uma opção',
  },
  emptyLabel: {
    type: String,
    default: 'Nenhum',
  },
  optionValue: {
    type: String,
    default: 'id',
  },
  optionLabel: {
    type: String,
    default: 'name',
  },
  valueKey: {
    type: String,
    default: null,
  },
  labelKey: {
    type: String,
    default: null,
  },
  searchable: {
    type: Boolean,
    default: false,
  },
  required: {
    type: Boolean,
    default: false,
  },
  disabled: {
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
  // SVG path ("d" attribute, 24x24 outline) of the icon shown inside the field.
  icon: {
    type: String,
    default: '',
  },
  // Label lives inside the field and floats up once a value is chosen.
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

const emit = defineEmits(['update:modelValue', 'change'])

const { isFloating, isFlat } = useFormFieldStyle(props)

const {
  isOpen,
  searchQuery,
  dropdownStyle,
  dropdownRef,
  buttonRef,
  teleportedRef,
  searchInputRef,
  toggleDropdown: baseToggleDropdown,
  closeDropdown,
  filterOptions,
} = useSelectSearch({
  getLabel: (opt) => getOptionLabel(opt),
  searchable: props.searchable,
})

const actualValueKey = computed(() => props.valueKey || props.optionValue)
const actualLabelKey = computed(() => props.labelKey || props.optionLabel)

const selectedOption = computed(() => {
  if (props.modelValue === null || props.modelValue === undefined || props.modelValue === '') return null
  return props.options.find((opt) => getOptionValue(opt) === props.modelValue) ?? null
})

const displayValue = computed(() => {
  if (selectedOption.value) {
    return getOptionLabel(selectedOption.value)
  }
  return props.placeholder
})

const filteredOptions = computed(() => filterOptions(props.options))

const hasEmptyOption = computed(() =>
  props.options.some((option) => {
    const value = getOptionValue(option)
    return value === null || value === '' || value === undefined
  }),
)

const hasInitialValue = computed(() =>
  props.modelValue !== null && props.modelValue !== '' && props.modelValue !== undefined,
)

const getOptionValue = (option) =>
  typeof option === 'object' ? option[actualValueKey.value] : option

const getOptionLabel = (option) =>
  typeof option === 'object' ? option[actualLabelKey.value] : option

const isSelected = (option) =>
  selectedOption.value != null &&
  getOptionValue(selectedOption.value) === getOptionValue(option)

// ── Toggle (wraps composable's toggleDropdown with disabled check) ────────
const toggleDropdown = () => baseToggleDropdown(props.disabled)

const selectOption = (option) => {
  const value = option ? getOptionValue(option) : null
  emit('update:modelValue', value)
  emit('change', option)
  closeDropdown()
}

// Clear search when external model value changes
watch(
  () => props.modelValue,
  () => { searchQuery.value = '' },
)
</script>

<style scoped>
.float-label {
  top: 50%;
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

.scrollbar-thin::-webkit-scrollbar-thumb:hover {
  @apply bg-zinc-400 dark:bg-zinc-500;
}

.dropdown-button.dropdown-open {
  border-color: v-bind('primaryColor');
}

.search-input:focus {
  --tw-ring-color: v-bind('primaryColor');
}

.option-item.option-selected {
  background-color: color-mix(in srgb, v-bind('primaryColor') 12%, transparent);
  color: v-bind('primaryColor');
}

.dark .option-item.option-selected {
  background-color: color-mix(in srgb, v-bind('primaryColor') 20%, transparent);
  color: v-bind('primaryColor');
  filter: brightness(1.2);
}

.option-check {
  color: v-bind('primaryColor');
}

.dark .option-check {
  color: v-bind('primaryColor');
  filter: brightness(1.2);
}
</style>
