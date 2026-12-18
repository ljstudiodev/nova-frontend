<template>
  <div
    v-if="isOpen"
    class="fixed inset-0 bg-black bg-opacity-50 dark:bg-opacity-70 flex items-center justify-center z-50 p-4"
  >
    <div
      class="relative bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-500 rounded-lg shadow-xl dark:shadow-2xl dark:shadow-black/40 w-full max-w-2xl overflow-hidden max-h-[90vh] flex flex-col"
    >
      <div class="modal-header relative text-white flex-shrink-0 p-6">
        <div class="noise-overlay"></div>

        <div class="relative z-10 flex items-center justify-between">
          <h2 class="text-xl font-bold drop-shadow-lg">
            {{ isEditing ? 'Editar Organização' : 'Nova Organização' }}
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
          label="Nome da Organização"
          placeholder="Digite o nome da organização"
          required
          :error="errors.name"
        />

        <FormInput
          v-model="form.domain"
          :icon="formIcons.globe"
          label="Domínio"
          placeholder="empresa.com.br"
          :required="!isEditing"
          :error="errors.domain"
        />

        <div class="grid grid-cols-2 gap-4">
          <div>
            <p class="text-xs font-semibold uppercase tracking-wider text-zinc-400 dark:text-zinc-500 mb-3">
              Logo *
            </p>
            <div
              class="upload-zone relative bg-white/60 dark:bg-zinc-800/60 border-2 border-dashed border-zinc-300 dark:border-zinc-500 rounded-md p-4 text-center transition cursor-pointer"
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
                  class="mx-auto h-20 object-contain bg-zinc-100 dark:bg-zinc-700 p-2 rounded"
                  @load="onLogoImageLoad"
                  @error="
                    (e) =>
                      (e.target.src =
                        'data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%22100%22 height=%22100%22%3E%3Crect fill=%22%23ddd%22 width=%22100%22 height=%22100%22/%3E%3Ctext x=%2250%25%22 y=%2250%25%22 text-anchor=%22middle%22 dy=%22.3em%22 fill=%22%23999%22%3ELogo%3C/text%3E%3C/svg%3E')
                  "
                />
                <button
                  type="button"
                  @click.stop="removeLogo"
                  class="text-xs text-red-600 dark:text-red-400 hover:underline"
                >
                  Remover
                </button>
              </div>

              <div v-else class="text-zinc-500 dark:text-zinc-400">
                <svg
                  class="mx-auto h-10 w-10 mb-2"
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
                <p class="text-sm">Clique ou arraste a logo</p>
                <p class="text-xs mt-1">PNG, JPG até 2MB</p>
              </div>
            </div>
            <p v-if="errors.logo" class="text-red-600 dark:text-red-400 text-xs mt-1">
              {{ errors.logo }}
            </p>
            <p v-if="extractingColors" class="extracting-text text-xs mt-1">
              Extraindo cores da logo...
            </p>
          </div>

          <div>
            <p class="text-xs font-semibold uppercase tracking-wider text-zinc-400 dark:text-zinc-500 mb-3">
              Ícone
            </p>
            <div
              class="upload-zone relative bg-white/60 dark:bg-zinc-800/60 border-2 border-dashed border-zinc-300 dark:border-zinc-500 rounded-md p-4 text-center transition cursor-pointer"
              :class="{ 'border-red-600 dark:border-red-500': errors.icon }"
              @click="$refs.iconInput.click()"
              @dragover.prevent
              @drop.prevent="handleIconDrop"
            >
              <input
                ref="iconInput"
                type="file"
                accept=".jpeg,.jpg,.png,.svg"
                class="hidden"
                @change="handleIconChange"
              />

              <div v-if="iconPreview" class="space-y-2">
                <img
                  :src="iconUrl"
                  alt="Icon preview"
                  class="mx-auto h-20 w-20 object-contain bg-zinc-100 dark:bg-zinc-700 p-2 rounded"
                />
                <button
                  type="button"
                  @click.stop="removeIcon"
                  class="text-xs text-red-600 dark:text-red-400 hover:underline"
                >
                  Remover
                </button>
              </div>

              <div v-else class="text-zinc-500 dark:text-zinc-400">
                <svg
                  class="mx-auto h-10 w-10 mb-2"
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
                <p class="text-sm">Clique ou arraste o ícone</p>
                <p class="text-xs mt-1">PNG, JPG até 2MB</p>
              </div>
            </div>
            <p v-if="errors.icon" class="text-red-600 dark:text-red-400 text-xs mt-1">
              {{ errors.icon }}
            </p>
          </div>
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

      <UploadWaitOverlay :visible="isUploading" />
    </div>
  </div>
</template>

<script setup>
import { formIcons } from '@/config/formIcons'
import ModalBody from '@/components/modals/ModalBody.vue'
import { ref, watch, computed } from 'vue'
import ColorThief from 'colorthief'
import { ColorPalettePicker, FormInput } from '@/components/forms'
import { UploadWaitOverlay } from '@/components/feedback'
import { useTenantColors } from '@/composables/useTenantColors'
import { useTenantForm } from '@/composables/useTenantForm'
import { useBlobImage } from '@/composables/useBlobImage'

const { primaryColor, secondaryColor } = useTenantColors()

const props = defineProps({
  isOpen: {
    type: Boolean,
    default: false,
  },
  tenant: {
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
} = useTenantForm(computed(() => props.tenant))

// A new logo/icon file is uploaded to Azure while saving: show the "please wait" animation then.
const isUploading = computed(
  () => loading.value && (form.value.logo instanceof File || form.value.icon instanceof File),
)

const extractingColors = ref(false)
const colorPalette = ref([])
const logoPreview = ref(null)
const iconPreview = ref(null)
const logoImage = ref(null)

const colorThief = new ColorThief()

// Sync local preview refs when the tenant prop changes
watch(
  () => props.tenant,
  (newTenant) => {
    if (newTenant) {
      logoPreview.value = newTenant.logo || null
      iconPreview.value = newTenant.icon || null
      if (newTenant.dominant_color && newTenant.secondary_color) {
        colorPalette.value = [newTenant.dominant_color, newTenant.secondary_color]
      } else {
        colorPalette.value = []
      }
    } else {
      logoPreview.value = null
      iconPreview.value = null
      colorPalette.value = []
    }
  },
  { immediate: true },
)

// Logo/ícone já salvos: gravados pelo webhook do Azure, precisam de URL de leitura (container privado)
const legacyImageUrl = (value) =>
  value.startsWith('/storage/') ? `${import.meta.env.VITE_API_URL}${value}` : value

const { url: storedLogoUrl } = useBlobImage({
  stored: () => props.tenant?.logo,
  originId: () => props.tenant?.id,
  origin: 'tenants',
  inputAlias: 'logo',
  fallback: legacyImageUrl,
})
const { url: storedIconUrl } = useBlobImage({
  stored: () => props.tenant?.icon,
  originId: () => props.tenant?.id,
  origin: 'tenants',
  inputAlias: 'icon',
  fallback: legacyImageUrl,
})

const logoUrl = computed(() => {
  if (!logoPreview.value) return null
  if (logoPreview.value.startsWith('data:')) return logoPreview.value // arquivo recém-escolhido
  return storedLogoUrl.value || null
})

const iconUrl = computed(() => {
  if (!iconPreview.value) return null
  if (iconPreview.value.startsWith('data:')) return iconPreview.value
  return storedIconUrl.value || null
})

const rgbToHex = (r, g, b) => {
  return '#' + [r, g, b].map((x) => x.toString(16).padStart(2, '0')).join('')
}

const onLogoImageLoad = () => {
  if (
    logoImage.value &&
    logoImage.value.complete &&
    colorPalette.value.length === 0 &&
    logoPreview.value &&
    logoPreview.value.startsWith('data:')
  ) {
    extractColorsFromLogo()
  }
}

const extractColorsFromLogo = () => {
  if (!logoImage.value) return

  extractingColors.value = true

  const img = logoImage.value

  const processImage = () => {
    try {
      const palette = colorThief.getPalette(img, 10)
      if (palette && palette.length > 0) {
        colorPalette.value = palette.map((rgb) => rgbToHex(rgb[0], rgb[1], rgb[2]))

        form.value.dominant_color = colorPalette.value[0]
        form.value.secondary_color = colorPalette.value[1] || colorPalette.value[0]
      }
    } catch {
      // color extraction failure is non-critical
    } finally {
      extractingColors.value = false
    }
  }

  if (img.complete) {
    processImage()
  } else {
    img.addEventListener('load', processImage, { once: true })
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

const ALLOWED_IMAGE_MIMES = ['image/jpeg', 'image/png', 'image/svg+xml']

const processLogoFile = (file) => {
  if (file.size > 2 * 1024 * 1024) {
    errors.value.logo = 'A imagem deve ter no máximo 2MB'
    return
  }

  if (!ALLOWED_IMAGE_MIMES.includes(file.type)) {
    errors.value.logo = 'Formato não permitido. Use JPEG, PNG ou SVG.'
    return
  }

  form.value.logo = file
  unmarkRemoved('logo')
  errors.value.logo = ''

  const reader = new FileReader()
  reader.onload = (e) => {
    logoPreview.value = e.target.result
    colorPalette.value = []
    setTimeout(() => {
      extractColorsFromLogo()
    }, 100)
  }
  reader.readAsDataURL(file)
}

const removeLogo = () => {
  // logo já salva no servidor → o update leva `remove_logo`.
  if (props.tenant?.logo) markRemoved('logo')
  form.value.logo = null
  form.value.dominant_color = ''
  form.value.secondary_color = ''
  logoPreview.value = null
  colorPalette.value = []
  errors.value.logo = ''
}

const handleIconChange = (event) => {
  const file = event.target.files[0]
  if (file) {
    processIconFile(file)
  }
}

const handleIconDrop = (event) => {
  const file = event.dataTransfer.files[0]
  if (file) processIconFile(file)
}

const processIconFile = (file) => {
  if (file.size > 2 * 1024 * 1024) {
    errors.value.icon = 'A imagem deve ter no máximo 2MB'
    return
  }

  if (!ALLOWED_IMAGE_MIMES.includes(file.type)) {
    errors.value.icon = 'Formato não permitido. Use JPEG, PNG ou SVG.'
    return
  }

  form.value.icon = file
  unmarkRemoved('icon')
  errors.value.icon = ''

  const reader = new FileReader()
  reader.onload = (e) => {
    iconPreview.value = e.target.result
  }
  reader.readAsDataURL(file)
}

const removeIcon = () => {
  if (props.tenant?.icon) markRemoved('icon')
  form.value.icon = null
  iconPreview.value = null
  errors.value.icon = ''
}

const handleSave = async () => {
  const saved = await save(props.tenant?.id, logoPreview.value)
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
      domain: '',
      logo: null,
      icon: null,
      dominant_color: '',
      secondary_color: '',
    }
    logoPreview.value = null
    iconPreview.value = null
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
