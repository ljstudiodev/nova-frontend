<template>
  <div class="relative" ref="dropdownRef">
    <label
      v-if="label"
      :for="id"
      class="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2"
    >
      {{ label }}
      <span v-if="required" class="text-required">*</span>
    </label>

    <button
      :id="id"
      type="button"
      @click="toggleDropdown"
      :disabled="disabled"
      class="dropdown-button"
      :class="[
        isOpen ? 'dropdown-button-open' : 'dropdown-button-closed',
        error ? 'dropdown-button-error' : '',
        disabled ? 'dropdown-button-disabled' : '',
      ]"
    >
      <span
        class="truncate"
        :class="
          selectedOption ? 'text-zinc-900 dark:text-zinc-100' : 'text-zinc-400 dark:text-zinc-500'
        "
      >
        {{ displayValue }}
      </span>

      <svg
        class="w-5 h-5 text-zinc-400 dark:text-zinc-500 transition-transform duration-200"
        :class="{ 'rotate-180': isOpen }"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
      >
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7" />
      </svg>
    </button>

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
        class="absolute z-50 w-full mt-2 bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-lg shadow-lg overflow-hidden"
      >
        <div
          v-if="searchable"
          class="p-2 border-b border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900/50"
        >
          <div class="relative">
            <input
              ref="searchInputRef"
              v-model="searchQuery"
              type="text"
              placeholder="Buscar..."
              class="search-input"
              @click.stop
            />
            <svg
              class="absolute left-2.5 top-2.5 w-4 h-4 text-zinc-400 dark:text-zinc-500"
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
            v-if="!required && !searchQuery"
            type="button"
            @click="selectOption(null)"
            class="w-full px-4 py-2.5 text-left text-sm hover:bg-zinc-50 dark:hover:bg-zinc-700/50 transition-colors text-zinc-500 dark:text-zinc-400 italic"
          >
            {{ emptyLabel }}
          </button>

          <button
            v-for="option in filteredOptions"
            :key="option[valueKey]"
            type="button"
            @click="selectOption(option)"
            class="option-button"
            :class="isSelected(option) ? 'option-selected' : 'option-default'"
          >
            <span class="truncate">{{ option[labelKey] }}</span>
            <svg
              v-if="isSelected(option)"
              class="checkmark-icon"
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
            class="px-4 py-8 text-center text-sm text-zinc-500 dark:text-zinc-400"
          >
            <svg
              class="mx-auto h-12 w-12 text-zinc-400 dark:text-zinc-600 mb-2"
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

    <p v-if="error" class="error-message">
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

    <p v-if="hint && !error" class="mt-1.5 text-xs text-zinc-500 dark:text-zinc-400">
      {{ hint }}
    </p>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted, onBeforeUnmount, nextTick } from 'vue'
import { useTenantColors } from '@/composables/useTenantColors'

const { primaryColor } = useTenantColors()

const props = defineProps({
  id: {
    type: String,
    default: () => `dropdown-${Math.random().toString(36).substr(2, 9)}`,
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
  valueKey: {
    type: String,
    default: 'id',
  },
  labelKey: {
    type: String,
    default: 'name',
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
})

const emit = defineEmits(['update:modelValue', 'change'])

const isOpen = ref(false)
const searchQuery = ref('')
const dropdownRef = ref(null)
const searchInputRef = ref(null)

const selectedOption = computed(() => {
  if (!props.modelValue) return null
  return props.options.find((opt) => opt[props.valueKey] === props.modelValue)
})

const displayValue = computed(() => {
  if (selectedOption.value) {
    return selectedOption.value[props.labelKey]
  }
  return props.placeholder
})

const filteredOptions = computed(() => {
  if (!searchQuery.value) {
    return props.options
  }

  const query = searchQuery.value.toLowerCase()
  return props.options.filter((option) => option[props.labelKey].toLowerCase().includes(query))
})

const isSelected = (option) => {
  return selectedOption.value?.[props.valueKey] === option[props.valueKey]
}

const toggleDropdown = () => {
  if (props.disabled) return
  isOpen.value = !isOpen.value

  if (isOpen.value && props.searchable) {
    nextTick(() => {
      searchInputRef.value?.focus()
    })
  }
}

const selectOption = (option) => {
  const value = option ? option[props.valueKey] : null
  emit('update:modelValue', value)
  emit('change', option)
  isOpen.value = false
  searchQuery.value = ''
}

const handleClickOutside = (event) => {
  if (dropdownRef.value && !dropdownRef.value.contains(event.target)) {
    isOpen.value = false
    searchQuery.value = ''
  }
}

watch(
  () => props.modelValue,
  () => {
    searchQuery.value = ''
  },
)

onMounted(() => {
  document.addEventListener('click', handleClickOutside)
})

onBeforeUnmount(() => {
  document.removeEventListener('click', handleClickOutside)
})
</script>

<style scoped>
.text-required {
  color: v-bind('primaryColor');
  margin-left: 0.25rem;
}

.dropdown-button {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0.625rem 1rem;
  background-color: white;
  border: 1px solid;
  border-radius: 0.5rem;
  text-align: left;
  transition: all 0.2s;
}

.dropdown-button:focus {
  outline: none;
}

.dark .dropdown-button {
  background-color: rgb(39, 39, 42);
}

.dropdown-button-closed {
  border-color: rgb(212, 212, 216);
}

.dropdown-button-closed:hover:not(:disabled) {
  border-color: rgb(161, 161, 170);
}

.dark .dropdown-button-closed {
  border-color: rgb(82, 82, 91);
}

.dark .dropdown-button-closed:hover:not(:disabled) {
  border-color: rgb(113, 113, 122);
}

.dropdown-button-open {
  border-color: v-bind('primaryColor');
  box-shadow: 0 0 0 2px v-bind('primaryColor + "20"');
}

.dark .dropdown-button-open {
  border-color: v-bind('primaryColor');
  box-shadow: 0 0 0 2px v-bind('primaryColor + "20"');
}

.dropdown-button-error {
  border-color: v-bind('primaryColor') !important;
}

.dark .dropdown-button-error {
  border-color: v-bind('primaryColor') !important;
}

.dropdown-button-disabled {
  opacity: 0.5;
  cursor: not-allowed;
  background-color: rgb(250, 250, 250);
}

.dark .dropdown-button-disabled {
  background-color: rgb(24, 24, 27);
}

.search-input {
  width: 100%;
  padding-left: 2.25rem;
  padding-right: 0.75rem;
  padding-top: 0.5rem;
  padding-bottom: 0.5rem;
  font-size: 0.875rem;
  background-color: white;
  border: 1px solid rgb(212, 212, 216);
  border-radius: 0.375rem;
  color: rgb(24, 24, 27);
}

.search-input::placeholder {
  color: rgb(161, 161, 170);
}

.search-input:focus {
  outline: none;
  box-shadow: 0 0 0 2px v-bind('primaryColor');
  border-color: transparent;
}

.dark .search-input {
  background-color: rgb(39, 39, 42);
  border-color: rgb(82, 82, 91);
  color: rgb(244, 244, 245);
}

.dark .search-input::placeholder {
  color: rgb(113, 113, 122);
}

.option-button {
  width: 100%;
  padding: 0.625rem 1rem;
  text-align: left;
  font-size: 0.875rem;
  transition: all 0.2s;
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.option-default {
  color: rgb(24, 24, 27);
}

.option-default:hover {
  background-color: rgb(250, 250, 250);
}

.dark .option-default {
  color: rgb(244, 244, 245);
}

.dark .option-default:hover {
  background-color: rgb(63, 63, 70, 0.5);
}

.option-selected {
  background-color: v-bind('primaryColor + "08"');
  color: v-bind('primaryColor');
}

.dark .option-selected {
  background-color: v-bind('primaryColor + "15"');
  color: v-bind('primaryColor');
  filter: brightness(1.2);
}

.checkmark-icon {
  width: 1.25rem;
  height: 1.25rem;
  color: v-bind('primaryColor');
  flex-shrink: 0;
  margin-left: 0.5rem;
}

.dark .checkmark-icon {
  color: v-bind('primaryColor');
  filter: brightness(1.2);
}

.error-message {
  margin-top: 0.375rem;
  font-size: 0.875rem;
  color: v-bind('primaryColor');
  display: flex;
  align-items: center;
  gap: 0.25rem;
}

.dark .error-message {
  color: v-bind('primaryColor');
  filter: brightness(1.2);
}

.scrollbar-thin::-webkit-scrollbar {
  width: 6px;
}

.scrollbar-thin::-webkit-scrollbar-track {
  @apply bg-zinc-100 dark:bg-zinc-900;
}

.scrollbar-thin::-webkit-scrollbar-thumb {
  @apply bg-zinc-300 dark:bg-zinc-700 rounded-full;
}

.scrollbar-thin::-webkit-scrollbar-thumb:hover {
  @apply bg-zinc-400 dark:bg-zinc-600;
}
</style>
