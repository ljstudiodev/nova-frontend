<template>
  <div
    class="bg-zinc-50 dark:bg-zinc-700 rounded-lg shadow-md dark:shadow-xl dark:shadow-black/25 p-6 border border-zinc-200 dark:border-zinc-600"
  >
    <h2 class="text-lg font-bold text-zinc-900 dark:text-white mb-6">Informações Básicas</h2>

    <div class="space-y-6">
      <div>
        <label for="name" class="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2">
          Nome do Curso <span class="text-required">*</span>
        </label>
        <input
          id="name"
          v-model="localCourseData.name"
          type="text"
          required
          placeholder="Digite o nome do curso"
          class="input-field"
          :class="{ 'input-error': errors.name }"
        />
        <p v-if="errors.name" class="error-message">
          {{ errors.name }}
        </p>
      </div>

      <div>
        <label
          for="training"
          class="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2"
        >
          Categoria <span class="text-required">*</span>
        </label>
        <select
          id="training"
          v-model="localCourseData.training_id"
          required
          class="input-field"
          :class="{ 'input-error': errors.training_id }"
        >
          <option value="">Selecione uma categoria</option>
          <option v-for="training in trainingsList" :key="training.id" :value="training.id">
            {{ training.name }}
          </option>
        </select>
        <p v-if="errors.training_id" class="error-message">
          {{ errors.training_id }}
        </p>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <label
            for="price"
            class="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2"
          >
            Preço <span class="text-required">*</span>
          </label>
          <div class="relative">
            <span class="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-500 dark:text-zinc-400">
              R$
            </span>
            <input
              id="price"
              type="text"
              inputmode="numeric"
              :value="priceDisplay"
              @input="onPriceInput"
              @blur="onPriceBlur"
              required
              placeholder="0,00"
              class="input-field input-field--price"
              :class="{ 'input-error': errors.price }"
            />
          </div>
          <p class="mt-1.5 text-xs text-zinc-500 dark:text-zinc-400">
            Digite 0 para curso gratuito
          </p>
          <p v-if="errors.price" class="error-message">
            {{ errors.price }}
          </p>
        </div>

        <div>
          <label
            for="dependency"
            class="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2"
          >
            Curso Pré-requisito
          </label>
          <select
            id="dependency"
            v-model="localCourseData.course_dependency_id"
            class="input-field"
          >
            <option :value="null">Nenhum</option>
            <option v-for="course in coursesList" :key="course.id" :value="course.id">
              {{ course.name }}
            </option>
          </select>
          <p class="mt-1.5 text-xs text-zinc-500 dark:text-zinc-400">
            Curso necessário antes deste (opcional)
          </p>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { useTenantColors } from '@/composables/useTenantColors'
import { useCurrencyInput } from '@/composables/useCurrencyInput'

const { primaryColor } = useTenantColors()

const props = defineProps({
  courseData: {
    type: Object,
    required: true,
  },
  trainingsList: {
    type: Array,
    default: () => [],
  },
  coursesList: {
    type: Array,
    default: () => [],
  },
  errors: {
    type: Object,
    default: () => ({}),
  },
})

const emit = defineEmits(['update:courseData'])

const localCourseData = computed({
  get: () => props.courseData,
  set: (value) => emit('update:courseData', value),
})

// ── Máscara de preço ───────────────────────────────────────────────────────
const {
  numericValue: priceNumeric,
  handleInput: priceHandleInput,
  handleBlur: priceHandleBlur,
  setValue: priceSetValue,
  getDisplayValue: priceGetDisplay,
} = useCurrencyInput(0)

const priceDisplay = ref('')

// Sincroniza o display quando o prop courseData.price chega/muda externamente
watch(
  () => props.courseData.price,
  (newPrice) => {
    if (Math.abs((newPrice ?? 0) - priceNumeric.value) > 0.001) {
      priceSetValue(newPrice ?? 0)
      priceDisplay.value = priceGetDisplay()
    }
  },
  { immediate: true }
)

const onPriceInput = (event) => {
  priceHandleInput(event)
  priceDisplay.value = event.target.value
  emit('update:courseData', { ...props.courseData, price: priceNumeric.value })
}

const onPriceBlur = (event) => {
  priceHandleBlur(event)
  priceDisplay.value = event.target.value
  emit('update:courseData', { ...props.courseData, price: priceNumeric.value })
}
</script>

<style scoped>
.text-required {
  color: v-bind('primaryColor');
}

.input-field {
  width: 100%;
  padding: 0.625rem 1rem;
  background-color: white;
  border: 1px solid rgb(212, 212, 216);
  border-radius: 0.5rem;
  color: rgb(24, 24, 27);
  transition: all 0.2s;
}

.input-field--price {
  padding-left: 3rem;
}

.input-field::placeholder {
  color: rgb(161, 161, 170);
}

.input-field:focus {
  outline: none;
  border-color: v-bind('primaryColor');
  ring: 2px;
  ring-color: v-bind('primaryColor + "40"');
}

.dark .input-field {
  background-color: rgb(39, 39, 42);
  border-color: rgb(82, 82, 91);
  color: rgb(244, 244, 245);
}

.dark .input-field:focus {
  border-color: v-bind('primaryColor');
  ring-color: v-bind('primaryColor + "60"');
}

.input-error {
  border-color: v-bind('primaryColor') !important;
  ring: 2px !important;
  ring-color: v-bind('primaryColor') !important;
}

.dark .input-error {
  border-color: v-bind('primaryColor') !important;
  ring-color: v-bind('primaryColor') !important;
}

.error-message {
  margin-top: 0.375rem;
  font-size: 0.875rem;
  color: v-bind('primaryColor');
}

.dark .error-message {
  color: v-bind('primaryColor');
  filter: brightness(1.2);
}
</style>
