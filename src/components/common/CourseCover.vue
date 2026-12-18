<template>
  <div class="absolute inset-0 flex items-center justify-center overflow-hidden">
    <img
      v-if="hasImage"
      :src="src"
      :alt="course?.name || ''"
      loading="lazy"
      data-testid="course-cover-img"
      class="absolute inset-0 w-full h-full object-cover"
      @error="failed = true"
    />
    <!-- com capa, nada é desenhado por cima dela; o slot é só o visual de reserva. -->
    <slot v-if="!hasImage" :has-image="false" />
  </div>
</template>

<script setup>
/**
 * CourseCover — capa do curso.
 *
 * Ocupa o espaço do pai (que deve ser `relative` e ter altura) e mostra a imagem
 * de capa, que fica no container público do Azure: `<img>` direto, sem SAS.
 * Sem imagem, ou se ela falhar ao carregar, não desenha nada: o conteúdo do slot
 * (o visual de antes, com logo/iniciais sobre a cor da entidade) fica à mostra.
 *
 * COM capa, o slot não é renderizado — nenhum logo, iniciais ou ícone fica por cima
 * da imagem. O slot é só o visual de reserva (sem capa ou capa quebrada). O pai define a moldura
 * 16:9 (`aspect-video`); o componente apenas preenche o espaço, sem distorcer (`object-cover`).
 */
import { ref, computed, watch } from 'vue'

const props = defineProps({
  course: {
    type: Object,
    default: null,
  },
})

const failed = ref(false)

const src = computed(() => props.course?.thumbnail_path || props.course?.thumbnailPath || '')
const hasImage = computed(() => !!src.value && !failed.value)

watch(src, () => {
  failed.value = false
})
</script>
