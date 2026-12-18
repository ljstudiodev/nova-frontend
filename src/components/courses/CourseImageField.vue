<template>
  <div :class="fill ? 'flex h-full flex-col' : ''">
    <label
      v-if="!hideLabel"
      class="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1.5"
    >
      {{ t('course_image.label') }}
    </label>

    <div
      class="group relative w-full overflow-hidden rounded-md shadow-sm transition-colors"
      :class="[
        fill ? 'min-h-0 flex-1' : 'aspect-video',
        url ? 'bg-zinc-900' : 'border-2 border-dashed bg-zinc-50 dark:bg-zinc-900/40',
        !url &&
          (errorKey
            ? 'border-red-600 dark:border-red-500'
            : dragging
              ? 'border-zinc-500 bg-zinc-100 dark:bg-zinc-800'
              : 'border-zinc-300 dark:border-zinc-600 hover:border-zinc-400 dark:hover:border-zinc-500'),
        url && errorKey ? 'ring-2 ring-red-600' : '',
        disabled ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer',
      ]"
      data-testid="course-image-drop"
      @click="openPicker"
      @dragover.prevent="dragging = !disabled"
      @dragleave.prevent="dragging = false"
      @drop.prevent="onDrop"
    >
      <input
        ref="input"
        type="file"
        accept="image/jpeg,image/png,image/svg+xml"
        class="hidden"
        data-testid="course-image-input"
        :disabled="disabled"
        @change="onPick"
      />

      <template v-if="url">
        <img
          :src="url"
          :alt="t('course_image.label')"
          class="aspect-video h-full w-full object-cover"
          data-testid="course-image-preview"
        />
        <div
          class="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-black/55 opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100"
        >
          <p class="text-sm font-medium text-white">{{ t('course_image.change') }}</p>
          <button
            type="button"
            class="rounded-md bg-white/90 px-3 py-1 text-xs font-semibold text-red-600 hover:bg-white disabled:opacity-50"
            data-testid="course-image-remove"
            :disabled="disabled"
            @click.stop="$emit('clear')"
          >
            {{ t('course_image.remove') }}
          </button>
        </div>
      </template>

      <div
        v-else
        class="flex h-full flex-col items-center justify-center gap-1 px-4 text-center text-zinc-500 dark:text-zinc-400"
      >
        <svg
          class="mb-1 h-8 w-8 text-zinc-400"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <path
            stroke-linecap="round"
            stroke-linejoin="round"
            stroke-width="1.5"
            :d="formIcons.photo"
          />
        </svg>
        <p class="text-sm font-medium">{{ t('course_image.drop') }}</p>
        <p class="text-xs">{{ t('course_image.hint') }}</p>
      </div>
    </div>

    <p
      v-if="errorKey"
      class="mt-1.5 text-xs text-red-600 dark:text-red-400"
      data-testid="course-image-error"
    >
      {{ t(errorKey) }}
    </p>
    <p
      v-else-if="warningKey"
      class="mt-1.5 text-xs text-amber-700 dark:text-amber-400"
      data-testid="course-image-warning"
    >
      {{ t(warningKey) }}
    </p>
    <p v-else-if="uploading" class="mt-1.5 text-xs text-zinc-500 dark:text-zinc-400">
      {{ t('course_image.uploading') }}
    </p>
    <p v-else-if="url && !fill" class="mt-1.5 text-xs text-zinc-400 dark:text-zinc-500">
      {{ t('course_image.hint') }}
    </p>
  </div>
</template>

<script setup>
/**
 * CourseImageField — área de arrastar/clicar da imagem de capa do curso (apresentação).
 * O estado e o envio ficam em `useCourseImage`; aqui só emite `select` e `clear`.
 */
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { formIcons } from '@/config/formIcons'

const props = defineProps({
  /** Imagem a mostrar: a escolha recente (data URL) ou a capa já salva. */
  url: { type: String, default: '' },
  /** Chave i18n do erro de validação do arquivo. */
  errorKey: { type: String, default: '' },
  /** Aviso não bloqueante (proporção fora de 16:9 ou resolução baixa). */
  warningKey: { type: String, default: '' },
  uploading: { type: Boolean, default: false },
  disabled: { type: Boolean, default: false },
  /** Esconde o rótulo quando o cartão que envolve o campo já tem um título. */
  hideLabel: { type: Boolean, default: false },
  /** Ocupa a altura do pai (a moldura 16:9 vem das medidas do pai) em vez de definir a própria. */
  fill: { type: Boolean, default: false },
})

const emit = defineEmits(['select', 'clear'])

const { t } = useI18n()
const input = ref(null)
const dragging = ref(false)

const openPicker = () => {
  if (!props.disabled) input.value?.click()
}

const onPick = (event) => {
  const file = event.target.files?.[0]
  if (file) emit('select', file)
  event.target.value = '' // permite escolher o mesmo arquivo de novo
}

const onDrop = (event) => {
  dragging.value = false
  if (props.disabled) return
  const file = event.dataTransfer?.files?.[0]
  if (file) emit('select', file)
}
</script>
