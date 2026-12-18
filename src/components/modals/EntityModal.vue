<template>
  <div
    v-if="isOpen"
    class="fixed inset-0 bg-black bg-opacity-50 dark:bg-opacity-70 flex items-center justify-center z-50 p-4"
  >
    <div
      class="bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-500 rounded-lg shadow-xl dark:shadow-2xl dark:shadow-black/40 w-full max-w-2xl overflow-hidden max-h-[90vh] flex flex-col"
    >
      <div class="modal-header relative text-white flex-shrink-0 p-6">
        <div class="noise-overlay"></div>

        <div class="relative z-10 flex items-center justify-between">
          <h2 class="text-xl font-bold drop-shadow-lg">
            {{ isEditing ? 'Editar Entidade' : 'Nova Entidade' }}
          </h2>
          <button @click="handleClose" class="text-white/80 hover:text-white transition">
            <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>
        </div>
      </div>

      <ModalBody>
        <div class="p-6 space-y-4">
        <FormInput
          v-model="form.name"
          :icon="formIcons.building"
          label="Nome da Entidade"
          placeholder="Digite o nome da entidade"
          required
          :error="errors.name"
        />

        <div>
          <p class="text-xs font-semibold uppercase tracking-wider text-zinc-400 dark:text-zinc-500 mb-3">
            Logo *
          </p>
          <div
            class="upload-zone relative bg-white/60 dark:bg-zinc-800/60 border-2 border-dashed border-zinc-300 dark:border-zinc-500 rounded-md p-6 text-center transition cursor-pointer"
            :class="{ 'border-red-600 dark:border-red-500': errors.logo }"
            @click="$refs.logoInput.click()"
            @dragover.prevent
            @drop.prevent="handleLogoDrop"
          >
            <input
              ref="logoInput"
              type="file"
              accept=".jpeg,.jpg,.png,.svg"
              class="hidden"
              @change="handleLogoChange"
            />

            <div v-if="logoPreview" class="space-y-2">
              <img
                ref="logoImage"
                :src="logoUrl"
                alt="Logo preview"
                class="mx-auto h-32 object-contain bg-white dark:bg-zinc-700 p-4 rounded-md shadow-sm"
                crossorigin="anonymous"
                @load="onLogoImageLoad"
                @error="onLogoError"
              />
              <button
                type="button"
                @click.stop="removeLogo"
                class="text-sm text-red-600 dark:text-red-400 hover:underline"
              >
                Remover logo
              </button>
            </div>

            <div v-else class="text-zinc-500 dark:text-zinc-400">
              <svg
                class="mx-auto h-12 w-12 mb-3"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="2"
                  d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                />
              </svg>
              <p class="text-sm font-medium">Clique ou arraste a logo aqui</p>
              <p class="text-xs mt-1">PNG, JPG, SVG até 2MB</p>
            </div>
          </div>
          <p v-if="errors.logo" class="text-red-600 dark:text-red-400 text-xs mt-1">
            {{ errors.logo }}
          </p>
          <p v-if="extractingColors" class="extracting-text text-xs mt-1">
            Extraindo cores da logo...
          </p>
        </div>

        <div class="grid grid-cols-2 gap-4">
          <ColorPalettePicker
            v-model="form.dominant_color"
            :palette="colorPalette"
            label="Cor Dominante"
            placeholder="Adicione uma logo primeiro"
            :error="errors.dominant_color"
            :disabled="!form.logo && !logoPreview"
            required
          />

          <ColorPalettePicker
            v-model="form.secondary_color"
            :palette="colorPalette"
            label="Cor Secundária"
            placeholder="Adicione uma logo primeiro"
            :error="errors.secondary_color"
            :disabled="!form.logo && !logoPreview"
            required
          />
        </div>

        <div
          v-if="errorMessage"
          class="text-red-700 dark:text-red-300 text-sm p-3 bg-red-50 dark:bg-red-900/20 rounded-lg border border-red-100 dark:border-red-800"
        >
          {{ errorMessage }}
        </div>

        <div
          v-if="successMessage"
          class="text-green-700 dark:text-green-300 text-sm p-3 bg-green-50 dark:bg-green-900/20 rounded-lg border border-green-100 dark:border-green-800"
        >
          {{ successMessage }}
        </div>
        </div>
      </ModalBody>

      <div
        class="flex-shrink-0 flex items-center justify-end gap-3 p-6 border-t dark:border-none border-zinc-200 dark:border-zinc-600 bg-zinc-50 dark:bg-zinc-800"
      >
        <button
          @click="handleClose"
          :disabled="loading"
          class="px-4 py-2 bg-zinc-200 dark:bg-zinc-600 hover:bg-zinc-300 dark:hover:bg-zinc-500 text-zinc-800 dark:text-zinc-100 rounded-lg transition disabled:opacity-50 shadow-sm"
        >
          Cancelar
        </button>
        <button
          @click="handleSave"
          :disabled="loading"
          class="submit-button px-4 py-2 text-white rounded-lg transition disabled:opacity-50 shadow-sm"
        >
          {{ loading ? 'Salvando...' : isEditing ? 'Salvar' : 'Adicionar' }}
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { formIcons } from '@/config/formIcons'
import ModalBody from '@/components/modals/ModalBody.vue'
import { ref, computed, watch } from 'vue'
import ColorThief from 'colorthief'

const ALLOWED_IMAGE_MIMES = ['image/jpeg', 'image/png', 'image/svg+xml']
import { ColorPalettePicker, FormInput } from '@/components/forms'
import { useTenantColors } from '@/composables/useTenantColors'
import { useEntityForm } from '@/composables/useEntityForm'
import { useBlobImage } from '@/composables/useBlobImage'

const { primaryColor, secondaryColor } = useTenantColors()

const props = defineProps({
  isOpen: {
    type: Boolean,
    default: false,
  },
  entity: {
    type: Object,
    default: null,
  },
})

const emit = defineEmits(['close', 'saved'])

const {
  form,
  errors,
  loading,
  errorMessage,
  successMessage,
  isEditing,
  validateForm,
  save,
  markRemoved,
  unmarkRemoved,
} = useEntityForm(computed(() => props.entity))

const extractingColors = ref(false)
const colorPalette = ref([])
const logoPreview = ref(null)
const logoImage = ref(null)

const colorThief = new ColorThief()

// Sync local preview refs when the entity prop changes
watch(
  () => props.entity,
  (entity) => {
    logoPreview.value = entity?.logo || null
    colorPalette.value = []
  },
  { immediate: true },
)

// Logo já salva: gravada pelo webhook do Azure, precisa de URL de leitura (container privado)
const legacyLogoUrl = (value) => {
  if (value.startsWith('http')) return value
  if (value.startsWith('/')) return `${import.meta.env.VITE_API_URL}${value}`
  return `${import.meta.env.VITE_API_URL}/${value}`
}

const { url: storedLogoUrl } = useBlobImage({
  stored: () => props.entity?.logo,
  originId: () => props.entity?.id,
  origin: 'entities',
  inputAlias: 'logo',
  fallback: legacyLogoUrl,
})

const logoUrl = computed(() => {
  if (!logoPreview.value) return null
  if (logoPreview.value.startsWith('data:')) return logoPreview.value // arquivo recém-escolhido
  return storedLogoUrl.value || null
})

const rgbToHex = (r, g, b) => {
  return '#' + [r, g, b].map((x) => x.toString(16).padStart(2, '0')).join('')
}

const hexToRgb = (hex) => {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex)
  return result
    ? {
        r: parseInt(result[1], 16),
        g: parseInt(result[2], 16),
        b: parseInt(result[3], 16),
      }
    : null
}

const rgbToHsl = (r, g, b) => {
  r /= 255
  g /= 255
  b /= 255

  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  let h,
    s,
    l = (max + min) / 2

  if (max === min) {
    h = s = 0
  } else {
    const d = max - min
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min)

    switch (max) {
      case r:
        h = ((g - b) / d + (g < b ? 6 : 0)) / 6
        break
      case g:
        h = ((b - r) / d + 2) / 6
        break
      case b:
        h = ((r - g) / d + 4) / 6
        break
    }
  }

  return { h: h * 360, s: s * 100, l: l * 100 }
}

const hslToRgb = (h, s, l) => {
  h /= 360
  s /= 100
  l /= 100

  let r, g, b

  if (s === 0) {
    r = g = b = l
  } else {
    const hue2rgb = (p, q, t) => {
      if (t < 0) t += 1
      if (t > 1) t -= 1
      if (t < 1 / 6) return p + (q - p) * 6 * t
      if (t < 1 / 2) return q
      if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6
      return p
    }

    const q = l < 0.5 ? l * (1 + s) : l + s - l * s
    const p = 2 * l - q

    r = hue2rgb(p, q, h + 1 / 3)
    g = hue2rgb(p, q, h)
    b = hue2rgb(p, q, h - 1 / 3)
  }

  return {
    r: Math.round(r * 255),
    g: Math.round(g * 255),
    b: Math.round(b * 255),
  }
}

const sortColorsByHarmony = (colors) => {
  const colorsWithHsl = colors
    .map((color) => {
      const rgb = hexToRgb(color)
      if (!rgb) return null
      const hsl = rgbToHsl(rgb.r, rgb.g, rgb.b)
      return { color, hsl }
    })
    .filter(Boolean)

  colorsWithHsl.sort((a, b) => {
    const lightnessDiff = b.hsl.l - a.hsl.l

    if (Math.abs(lightnessDiff) < 3) {
      return a.hsl.h - b.hsl.h
    }

    return lightnessDiff
  })

  return colorsWithHsl.map((c) => c.color)
}

const onLogoImageLoad = () => {
  if (
    logoImage.value &&
    logoImage.value.complete &&
    colorPalette.value.length === 0 &&
    logoPreview.value
  ) {
    extractColorsFromLogo()
  }
}

const onLogoError = (e) => {
  e.target.src =
    'data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%22100%22 height=%22100%22%3E%3Crect fill=%22%23ddd%22 width=%22100%22 height=%22100%22/%3E%3Ctext x=%2250%25%22 y=%2250%25%22 text-anchor=%22middle%22 dy=%22.3em%22 fill=%22%23999%22%3ELogo%3C/text%3E%3C/svg%3E'
}

const extractColorsFromLogo = () => {
  if (!logoImage.value) return

  extractingColors.value = true

  const img = logoImage.value

  const processImage = () => {
    try {
      let imageToProcess = img

      if (!logoPreview.value.startsWith('data:')) {
        const canvas = document.createElement('canvas')
        const ctx = canvas.getContext('2d')
        canvas.width = img.naturalWidth
        canvas.height = img.naturalHeight

        try {
          ctx.drawImage(img, 0, 0)
          const tempImg = new Image()
          tempImg.src = canvas.toDataURL()
          imageToProcess = tempImg

          if (!tempImg.complete) {
            tempImg.onload = () => processWithColorThief(imageToProcess)
            return
          }
        } catch {
          // canvas not available — fallback to direct processing below
        }
      }

      processWithColorThief(imageToProcess)
    } catch {
      errorMessage.value = 'Erro ao extrair cores da logo. Tente outra imagem.'
      extractingColors.value = false
    }
  }

  const processWithColorThief = (imageElement) => {
    try {
      const dominantColor = colorThief.getColor(imageElement, 10)
      const palette = colorThief.getPalette(imageElement, 20, 10)

      if (palette && palette.length > 0) {
        const hexColors = [
          rgbToHex(dominantColor[0], dominantColor[1], dominantColor[2]),
          ...palette.map((rgb) => rgbToHex(rgb[0], rgb[1], rgb[2])),
        ]

        const uniqueColors = [...new Set(hexColors)]

        const filteredColors = uniqueColors.filter((color) => {
          const hex = color.replace('#', '')
          const r = parseInt(hex.substr(0, 2), 16)
          const g = parseInt(hex.substr(2, 2), 16)
          const b = parseInt(hex.substr(4, 2), 16)
          const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255
          return luminance > 0.05 && luminance < 0.95
        })

        const sortedColors = sortColorsByHarmony(filteredColors)
        colorPalette.value = sortedColors.slice(0, 20)

        if (!form.value.dominant_color && colorPalette.value.length > 0) {
          form.value.dominant_color = colorPalette.value[0]
        }
        if (!form.value.secondary_color && colorPalette.value.length > 1) {
          form.value.secondary_color = colorPalette.value[1]
        }
      }
    } catch {
      errorMessage.value = 'Erro ao extrair cores da logo. Tente outra imagem.'
    } finally {
      extractingColors.value = false
    }
  }

  if (img.complete && img.naturalWidth > 0) {
    setTimeout(() => processImage(), 100)
  } else {
    img.addEventListener(
      'load',
      () => {
        setTimeout(() => processImage(), 100)
      },
      { once: true },
    )
  }
}

const handleLogoChange = (event) => {
  const file = event.target.files[0]
  if (file) {
    processLogoFile(file)
  }
}

const handleLogoDrop = (event) => {
  const file = event.dataTransfer.files[0]
  if (file) processLogoFile(file)
}

const processLogoFile = (file) => {
  if (!ALLOWED_IMAGE_MIMES.includes(file.type)) {
    errors.value.logo = 'Formato não permitido. Use JPEG, PNG ou SVG.'
    return
  }

  if (file.size > 2 * 1024 * 1024) {
    errors.value.logo = 'A imagem deve ter no máximo 2MB'
    return
  }

  form.value.logo = file
  unmarkRemoved('logo')
  errors.value.logo = ''

  const reader = new FileReader()
  reader.onload = (e) => {
    logoPreview.value = e.target.result
    colorPalette.value = []
    form.value.dominant_color = ''
    form.value.secondary_color = ''
  }
  reader.readAsDataURL(file)
}

const removeLogo = () => {
  // logo já salva no servidor → o update leva `remove_logo`.
  if (props.entity?.logo) markRemoved('logo')
  form.value.logo = null
  form.value.dominant_color = ''
  form.value.secondary_color = ''
  logoPreview.value = null
  colorPalette.value = []
  errors.value.logo = ''
}

const handleSave = async () => {
  const saved = await save(props.entity?.id, logoPreview.value)
  if (saved) {
    setTimeout(() => {
      emit('saved')
      handleClose()
    }, 1000)
  }
}

const handleClose = () => {
  if (!loading.value) {
    form.value = {
      name: '',
      logo: null,
      dominant_color: '',
      secondary_color: '',
    }
    logoPreview.value = null
    colorPalette.value = []
    errors.value = {}
    errorMessage.value = ''
    successMessage.value = ''
    emit('close')
  }
}
</script>

<style scoped>
.modal-header {
  position: relative;
  background-color: v-bind('primaryColor');
}

.noise-overlay {
  position: absolute;
  inset: 0;
  background-image: url("data:image/svg+xml,%3Csvg width='100' height='100' xmlns='http://www.w3.org/2000/svg'%3E%3Cdefs%3E%3Cpattern id='grain' x='0' y='0' width='100' height='100' patternUnits='userSpaceOnUse'%3E%3Ccircle cx='25' cy='25' r='1.5' fill='rgba(255,255,255,0.04)'/%3E%3Ccircle cx='75' cy='25' r='1' fill='rgba(0,0,0,0.03)'/%3E%3Ccircle cx='50' cy='50' r='1.2' fill='rgba(255,255,255,0.03)'/%3E%3Ccircle cx='25' cy='75' r='1' fill='rgba(0,0,0,0.02)'/%3E%3Ccircle cx='75' cy='75' r='1.5' fill='rgba(255,255,255,0.04)'/%3E%3C/pattern%3E%3C/defs%3E%3Crect width='100' height='100' fill='url(%23grain)'/%3E%3C/svg%3E");
  pointer-events: none;
}

.upload-zone:hover {
  border-color: v-bind('primaryColor');
}

.extracting-text {
  color: v-bind('primaryColor');
}

.dark .extracting-text {
  color: v-bind('primaryColor');
  filter: brightness(1.2);
}

.submit-button {
  background-color: v-bind('primaryColor');
}

.submit-button:hover:not(:disabled) {
  filter: brightness(0.9);
}

.dark .submit-button {
  filter: brightness(0.9);
}

.dark .submit-button:hover:not(:disabled) {
  filter: brightness(0.8);
}
</style>
