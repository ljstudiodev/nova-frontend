<template>
  <Teleport to="body">
    <div
      class="fixed inset-0 z-[1000]"
      role="dialog"
      aria-modal="true"
      :aria-label="t(step.titleKey)"
      data-testid="tour-overlay"
      @wheel.prevent
      @touchmove.prevent
    >
      <!-- Impede cliques na página enquanto o tutorial está aberto -->
      <div class="absolute inset-0" @click.stop></div>

      <!-- Escurecimento: UM único elemento, sempre presente, para a tela nunca clarear nem
           escurecer entre os passos. Sem passo pronto ele é um ponto no centro (cujo escurecimento
           cobre a tela toda); com o passo pronto ele vira o "buraco" em volta do elemento. -->
      <div
        class="tour-dim pointer-events-none absolute rounded-xl"
        :style="dimStyle"
        data-testid="tour-dim"
      >
        <!-- Contorno claro do destaque: entra com fade, junto com o balão -->
        <Transition name="tour-fade">
          <div
            v-if="showSpotlight"
            class="tour-ring absolute inset-0 rounded-xl"
            data-testid="tour-spotlight"
          ></div>
        </Transition>
      </div>

      <div
        ref="popoverRef"
        class="tour-popover absolute w-[min(22rem,calc(100vw-1.5rem))] rounded-2xl border border-zinc-200 bg-white p-5 shadow-2xl dark:border-zinc-700 dark:bg-zinc-800"
        :class="{ 'tour-popover-hidden': !stepReady }"
        :style="popoverStyle"
        :aria-hidden="!stepReady"
      >
        <div class="mb-3 flex items-center justify-between">
          <span class="text-xs font-medium text-zinc-400" data-testid="tour-progress">
            {{ t('tour.progress', { current: index + 1, total }) }}
          </span>
          <button
            type="button"
            class="text-xs text-zinc-400 transition-colors hover:text-zinc-600 dark:hover:text-zinc-200"
            data-testid="tour-skip"
            @click="$emit('skip')"
          >
            {{ t('tour.skip') }}
          </button>
        </div>

        <h2 class="text-lg font-semibold text-zinc-900 dark:text-zinc-50">{{ t(step.titleKey) }}</h2>
        <p class="mt-1.5 text-sm leading-relaxed text-zinc-600 dark:text-zinc-300">
          {{ t(step.descriptionKey) }}
        </p>

        <div class="mt-5 flex items-center justify-between gap-3">
          <div class="flex items-center gap-1.5" aria-hidden="true">
            <span
              v-for="n in total"
              :key="n"
              class="h-1.5 rounded-full transition-all duration-300"
              :class="n - 1 === index ? 'w-4 bg-red-500' : 'w-1.5 bg-zinc-200 dark:bg-zinc-600'"
            ></span>
          </div>

          <div class="flex items-center gap-2">
            <button
              v-if="!isFirst"
              type="button"
              class="rounded-lg px-3 py-2 text-sm font-medium text-zinc-600 transition-colors hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-700"
              data-testid="tour-prev"
              @click="$emit('prev')"
            >
              {{ t('tour.prev') }}
            </button>
            <button
              ref="primaryRef"
              type="button"
              class="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-red-700"
              data-testid="tour-next"
              @click="$emit('next')"
            >
              {{ isLast ? t('tour.finish') : t('tour.next') }}
            </button>
          </div>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script setup>
import { ref, computed, watch, nextTick, onMounted, onBeforeUnmount } from 'vue'
import { useI18n } from 'vue-i18n'
import { useTourTarget } from '@/composables/useTourTarget'
import { useScrollLock } from '@/composables/useScrollLock'
import { computePopoverPosition } from '@/lib/tourPosition'

const props = defineProps({
  step: { type: Object, required: true },
  index: { type: Number, required: true },
  total: { type: Number, required: true },
  isFirst: { type: Boolean, default: false },
  isLast: { type: Boolean, default: false },
})

const emit = defineEmits(['next', 'prev', 'skip'])

// Tempo entre a troca de passo (e a rolagem) e a entrada do balão e do destaque, em ms.
const REVEAL_DELAY = 500

const { t } = useI18n()

// O usuário não rola a página durante o tutorial; o próprio tutorial continua rolando por código.
useScrollLock()

const { rect } = useTourTarget(
  computed(() => props.step.target),
  computed(() => props.step.scroll),
)

// A cada passo o balão e o destaque somem e só voltam juntos, depois do atraso.
const stepReady = ref(false)
const showSpotlight = computed(() => stepReady.value && !!rect.value)
let spotlightTimer = null

const scheduleReveal = () => {
  clearTimeout(spotlightTimer)
  stepReady.value = false
  spotlightTimer = setTimeout(() => {
    stepReady.value = true
  }, REVEAL_DELAY)
}

const popoverRef = ref(null)
const primaryRef = ref(null)
const popoverSize = ref({ width: 352, height: 200 })
const viewport = ref({ width: window.innerWidth, height: window.innerHeight })

const measurePopover = async () => {
  await nextTick()
  viewport.value = { width: window.innerWidth, height: window.innerHeight }
  if (popoverRef.value) {
    popoverSize.value = {
      width: popoverRef.value.offsetWidth,
      height: popoverRef.value.offsetHeight,
    }
  }
}

const dimStyle = computed(() =>
  showSpotlight.value
    ? {
        top: `${rect.value.top}px`,
        left: `${rect.value.left}px`,
        width: `${rect.value.width}px`,
        height: `${rect.value.height}px`,
      }
    : { top: '50%', left: '50%', width: '0px', height: '0px' },
)

const popoverStyle = computed(() => {
  const { top, left } = computePopoverPosition({
    rect: rect.value,
    popover: popoverSize.value,
    viewport: viewport.value,
  })
  return { top: `${top}px`, left: `${left}px` }
})

const onKeydown = (event) => {
  if (event.key === 'Escape') emit('skip')
  else if (event.key === 'ArrowRight') emit('next')
  else if (event.key === 'ArrowLeft' && !props.isFirst) emit('prev')
}

// O balão muda de altura a cada passo e a janela pode ser redimensionada:
// mede de novo para o posicionamento acompanhar. O foco vai para o botão principal.
watch(
  () => props.step.id,
  async () => {
    scheduleReveal()
    await measurePopover()
    primaryRef.value?.focus()
  },
)

onMounted(async () => {
  scheduleReveal()
  window.addEventListener('keydown', onKeydown)
  window.addEventListener('resize', measurePopover)
  await measurePopover()
  primaryRef.value?.focus()
})

onBeforeUnmount(() => {
  clearTimeout(spotlightTimer)
  window.removeEventListener('keydown', onKeydown)
  window.removeEventListener('resize', measurePopover)
})
</script>

<style scoped>
/* O escurecimento é a sombra gigante deste elemento — o miolo fica "furado". Ele nunca é
   removido nem muda de opacidade: só muda de lugar/tamanho, então a tela não pisca. */
.tour-dim {
  box-shadow: 0 0 0 9999px rgba(9, 9, 11, 0.6);
}

.tour-ring {
  box-shadow: 0 0 0 2px rgba(255, 255, 255, 0.85);
}

/* O balão e o contorno SOMEM na hora ao trocar de passo e só ENTRAM com fade depois do
   atraso (a transição fica só no estado de "entrada"). */
.tour-fade-enter-active {
  transition: opacity 0.3s ease;
}

.tour-fade-enter-from {
  opacity: 0;
}

.tour-popover:not(.tour-popover-hidden) {
  transition: opacity 0.3s ease;
}

.tour-popover-hidden {
  opacity: 0;
  pointer-events: none;
}

@media (prefers-reduced-motion: reduce) {
  .tour-fade-enter-active,
  .tour-popover:not(.tour-popover-hidden) {
    transition: none;
  }
}
</style>
