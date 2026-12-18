<template>
  <img v-if="url && !broken" :src="url" :alt="alt" @error="onError" />
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { useBlobImage } from '@/composables/useBlobImage'

/**
 * <img> para imagens guardadas no Azure Blob. Troca o valor gravado no banco
 * (que não é uma URL carregável) pela URL de leitura, e some se a imagem não
 * carregar — avisando por `error` para o pai mostrar o substituto (iniciais, ícone…).
 * Classes e atributos (`class`, `data-testid`…) vão para o <img>.
 */
const props = defineProps({
  /** Valor gravado no banco (`logo`, `icon`, `media_path`…). */
  stored: { type: String, default: null },
  originId: { type: [Number, String], default: null },
  origin: { type: String, required: true },
  inputAlias: { type: String, required: true },
  alt: { type: String, default: '' },
})

const emit = defineEmits(['error'])

const broken = ref(false)

const { url, loading } = useBlobImage({
  stored: () => props.stored,
  originId: () => props.originId,
  origin: props.origin,
  inputAlias: props.inputAlias,
})

const onError = () => {
  broken.value = true
  emit('error')
}

// Há valor gravado mas não saiu URL (falha ao pedir a leitura, ou sem login): mesmo aviso de imagem quebrada
const unavailable = computed(() => !!props.stored && !url.value && !loading.value)
watch(unavailable, (isUnavailable) => isUnavailable && emit('error'), { immediate: true })

// Valor novo: tenta de novo
watch(
  () => props.stored,
  () => {
    broken.value = false
  },
)
</script>
