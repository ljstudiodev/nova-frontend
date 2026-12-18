<template>
  <div class="relative">
    <label
      v-if="label && !useFloatingField"
      class="block text-sm font-medium text-zinc-700 dark:text-zinc-200 mb-2"
    >
      {{ label }} <span v-if="required">*</span>
    </label>

    <!-- Floating/flat look: swatch + label that moves up, like FormSelect -->
    <div
      v-if="useFloatingField"
      ref="triggerElement"
      role="button"
      :tabindex="disabled ? -1 : 0"
      data-testid="color-field"
      @click="togglePalette"
      @keydown.enter.prevent="togglePalette"
      @keydown.space.prevent="togglePalette"
      class="color-field relative flex items-center w-full min-h-[52px] pl-[52px] pr-4 bg-white dark:bg-zinc-700 border rounded-md text-left transition-all duration-200"
      :class="[
        isFlat
          ? 'border-transparent shadow-sm'
          : 'border-zinc-300 dark:border-zinc-500 hover:border-zinc-400 dark:hover:border-zinc-400',
        error ? '!border-red-600 dark:!border-red-500' : '',
        disabled ? 'opacity-50 cursor-not-allowed bg-zinc-50 dark:bg-zinc-800' : 'cursor-pointer',
      ]"
    >
      <span
        class="absolute left-3.5 top-1/2 -translate-y-1/2 w-6 h-6 rounded border border-zinc-200 dark:border-zinc-500 flex items-center justify-center"
        :style="{ backgroundColor: modelValue || '#f9fafb' }"
      >
        <span v-if="!modelValue" class="text-xs text-zinc-400 dark:text-zinc-500">?</span>
      </span>

      <span
        class="color-float-label pointer-events-none absolute text-zinc-500 dark:text-zinc-300"
        :class="[
          isFlat ? 'color-float-label-flat' : '',
          modelValue ? 'color-float-label-up' : '',
          error ? '!text-red-600 dark:!text-red-400' : '',
        ]"
      >
        {{ label || placeholder }}<span v-if="required" class="text-red-600 dark:text-red-400 ml-0.5">*</span>
      </span>

      <span
        v-if="modelValue"
        class="truncate font-mono text-sm text-zinc-900 dark:text-zinc-50"
        :class="isFlat ? 'pt-4' : ''"
      >
        {{ modelValue }}
      </span>
    </div>

    <div
      v-else
      ref="triggerElement"
      @click="togglePalette"
      class="flex gap-2 cursor-pointer group"
      :class="{ 'opacity-50 cursor-not-allowed': disabled }"
    >
      <div
        class="rounded-lg flex items-center justify-center transition-all"
        :class="[
          swatchOnly
            ? 'w-9 h-9 border border-zinc-200 dark:border-zinc-600 group-hover:border-zinc-300 dark:group-hover:border-zinc-500'
            : 'h-10 w-16 border-2 border-zinc-300 dark:border-zinc-500 group-hover:border-red-500 dark:group-hover:border-red-400 group-hover:shadow-md',
          {
            'border-red-600 dark:border-red-500': error,
            '!border-zinc-300 dark:!border-zinc-500 group-hover:border-zinc-300 dark:group-hover:border-zinc-500':
              disabled,
          },
        ]"
        :style="{ backgroundColor: modelValue || '#f9fafb' }"
      >
        <span v-if="!modelValue" class="text-xs text-zinc-400 dark:text-zinc-500">?</span>
      </div>

      <input
        v-if="!swatchOnly"
        :value="modelValue"
        type="text"
        :placeholder="placeholder"
        readonly
        :disabled="disabled"
        class="flex-1 px-4 py-2 bg-white dark:bg-zinc-700 border-2 border-zinc-300 dark:border-zinc-500 rounded-lg text-zinc-800 dark:text-zinc-50 placeholder-zinc-400 focus:outline-none focus:ring-0 font-mono text-sm cursor-pointer transition-all group-hover:border-red-500 dark:group-hover:border-red-400 group-hover:shadow-md"
        :class="{
          'border-red-600 dark:border-red-500': error,
          'cursor-not-allowed !border-zinc-300 dark:!border-zinc-500 group-hover:border-zinc-300 dark:group-hover:border-zinc-500 group-hover:shadow-none':
            disabled,
        }"
      />
    </div>

    <p v-if="error" class="text-red-600 dark:text-red-400 text-xs mt-1">
      {{ error }}
    </p>

    <p
      v-else-if="useFloatingField && disabled && !modelValue && placeholder"
      class="mt-1.5 text-xs text-zinc-500 dark:text-zinc-300"
    >
      {{ placeholder }}
    </p>

    <div
      v-if="showPalette && allColors.length > 0"
      ref="paletteDropdown"
      class="fixed bg-white dark:bg-zinc-800 border-2 border-zinc-200 dark:border-zinc-600 rounded-xl shadow-2xl overflow-hidden"
      :style="dropdownStyle"
      style="z-index: 9999"
    >
      <div class="p-5">
        <div
          class="bg-gradient-to-br from-zinc-50 to-zinc-100 dark:from-zinc-900 dark:to-zinc-800 rounded-lg p-4 shadow-inner"
        >
          <div class="grid grid-cols-5 gap-2.5 max-h-[400px] overflow-y-auto px-1 py-1">
            <button
              v-for="(color, index) in allColors"
              :key="index"
              type="button"
              @click="selectColor(color)"
              class="group relative h-9 rounded-lg border-2 transition-all duration-200 hover:scale-110 focus:scale-110 focus:outline-none"
              :class="
                modelValue === color
                  ? 'border-red-500 dark:border-red-400 shadow-lg shadow-red-500/30 dark:shadow-red-400/30 scale-105'
                  : 'border-zinc-300 dark:border-zinc-600 hover:border-red-400 dark:hover:border-red-300 hover:shadow-lg'
              "
              :style="{ backgroundColor: color }"
            >
              <div
                v-if="modelValue === color"
                class="absolute inset-0 flex items-center justify-center"
              >
                <div class="bg-white/20 dark:bg-black/20 rounded-full p-0.5 backdrop-blur-sm">
                  <svg
                    class="w-4 h-4 drop-shadow-lg"
                    :class="isLightColor(color) ? 'text-zinc-900' : 'text-white'"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      stroke-linecap="round"
                      stroke-linejoin="round"
                      stroke-width="3"
                      d="M5 13l4 4L19 7"
                    />
                  </svg>
                </div>
              </div>
            </button>
          </div>
        </div>
      </div>

      <div class="px-5 pb-5">
        <button
          type="button"
          @click="showPalette = false"
          class="w-full px-4 py-2.5 text-sm font-medium bg-gradient-to-r from-zinc-100 to-zinc-200 dark:from-zinc-700 dark:to-zinc-600 hover:from-zinc-200 hover:to-zinc-300 dark:hover:from-zinc-600 dark:hover:to-zinc-500 text-zinc-700 dark:text-zinc-100 rounded-lg transition-all duration-200 shadow-sm hover:shadow"
        >
          Fechar
        </button>
      </div>
    </div>

    <div v-if="showPalette" @click="showPalette = false" class="fixed inset-0 z-[9998]"></div>
  </div>
</template>

<script setup>
import { ref, computed, nextTick } from 'vue'
import { useFormFieldStyle } from '@/composables/useFormFieldStyle'

const props = defineProps({
  modelValue: {
    type: String,
    default: '',
  },
  palette: {
    type: Array,
    default: () => [],
  },
  label: {
    type: String,
    default: '',
  },
  placeholder: {
    type: String,
    default: 'Selecione uma cor',
  },
  error: {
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
  /** Hides the readonly text input, keeping only the color swatch as the click trigger. */
  swatchOnly: {
    type: Boolean,
    default: false,
  },
  /** Appends a fixed white/gray/black fallback set after `palette`. Disable when
   *  `palette` is already a complete curated set, to avoid duplicate/near-duplicate
   *  swatches (and duplicate checkmarks when a color matches more than one entry). */
  includeDefaults: {
    type: Boolean,
    default: true,
  },
  // Label inside the field; falls back to the surface style (e.g. ModalBody).
  floating: {
    type: Boolean,
    default: undefined,
  },
  // Borderless look: white field with a soft shadow, meant for a tinted surface.
  flat: {
    type: Boolean,
    default: undefined,
  },
})

const { isFloating, isFlat } = useFormFieldStyle(props)
// The swatch-only trigger is a compact control and keeps its own look.
const useFloatingField = computed(() => isFloating.value && !props.swatchOnly)

const emit = defineEmits(['update:modelValue'])

const showPalette = ref(false)
const triggerElement = ref(null)
const paletteDropdown = ref(null)
const dropdownStyle = ref({})

const defaultColors = ['#ffffff', '#e5e7eb', '#3f3f46', '#000000']

const allColors = computed(() => {
  const combined = props.includeDefaults ? [...props.palette, ...defaultColors] : [...props.palette]
  // Dedupe so a color present in both `palette` and `defaultColors` (e.g. white)
  // doesn't render as two separate swatches that both match `modelValue`.
  return [...new Set(combined)]
})

const isLightColor = (hex) => {
  const rgb = parseInt(hex.slice(1), 16)
  const r = (rgb >> 16) & 0xff
  const g = (rgb >> 8) & 0xff
  const b = (rgb >> 0) & 0xff
  const luma = 0.2126 * r + 0.7152 * g + 0.0722 * b
  return luma > 160
}

// The palette grid needs room for 5 columns of swatches + padding regardless
// of how narrow the trigger is — with `swatchOnly` the trigger can be as
// small as a single square, which would otherwise squeeze the whole grid
// down to that width.
const MIN_DROPDOWN_WIDTH = 300

const calculateDropdownPosition = () => {
  if (!triggerElement.value) return

  const triggerRect = triggerElement.value.getBoundingClientRect()
  const dropdownHeight = 500
  const viewportHeight = window.innerHeight
  const spaceBelow = viewportHeight - triggerRect.bottom
  const spaceAbove = triggerRect.top

  const width = Math.max(triggerRect.width, MIN_DROPDOWN_WIDTH)
  // When the dropdown is wider than its trigger, anchor it to the trigger's
  // right edge instead of the left — closer to where the click happened,
  // and less likely to overflow the viewport on the right.
  const left = Math.max(8, triggerRect.right - width)

  if (spaceBelow < dropdownHeight && spaceAbove > spaceBelow) {
    dropdownStyle.value = {
      bottom: `${viewportHeight - triggerRect.top + 8}px`,
      left: `${left}px`,
      width: `${width}px`,
    }
  } else {
    dropdownStyle.value = {
      top: `${triggerRect.bottom + 8}px`,
      left: `${left}px`,
      width: `${width}px`,
    }
  }
}

const togglePalette = async () => {
  if (!props.disabled && allColors.value.length > 0) {
    showPalette.value = !showPalette.value

    if (showPalette.value) {
      await nextTick()
      calculateDropdownPosition()

      window.addEventListener('scroll', calculateDropdownPosition, true)
      window.addEventListener('resize', calculateDropdownPosition)
    } else {
      window.removeEventListener('scroll', calculateDropdownPosition, true)
      window.removeEventListener('resize', calculateDropdownPosition)
    }
  }
}

const selectColor = (color) => {
  emit('update:modelValue', color)
  showPalette.value = false
  window.removeEventListener('scroll', calculateDropdownPosition, true)
  window.removeEventListener('resize', calculateDropdownPosition)
}
</script>

<style scoped>
.color-float-label {
  left: 3.25rem;
  top: 50%;
  transform: translateY(-50%);
  padding: 0 0.25rem;
  border-radius: 0.25rem;
  font-size: 0.875rem;
  line-height: 1.25rem;
  transition: top 0.15s ease, left 0.15s ease, font-size 0.15s ease, background-color 0.15s ease;
}

/* Outlined: the label rises onto the top border, where its own background interrupts the line. */
.color-float-label.color-float-label-up {
  top: 0;
  left: 0.75rem;
  font-size: 0.75rem;
  line-height: 1rem;
  background-color: #fff;
}

.dark .color-float-label.color-float-label-up {
  background-color: rgb(63 63 70);
}

/* Flat: the label stays inside the field and shrinks to the top. */
.color-float-label.color-float-label-flat {
  padding: 0;
}

.color-float-label.color-float-label-flat.color-float-label-up,
.dark .color-float-label.color-float-label-flat.color-float-label-up {
  top: 0.5625rem;
  left: 3.25rem;
  transform: none;
  font-size: 0.6875rem;
  line-height: 0.875rem;
  background-color: transparent;
}
</style>
