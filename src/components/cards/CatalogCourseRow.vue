<template>
  <article
    class="course-row"
    tabindex="0"
    data-testid="course-row"
    @click="$emit('view-details')"
    @keydown.enter.self="$emit('view-details')"
  >
    <!-- Miniatura 16:9; sem capa, as iniciais do curso sobre um fundo neutro. -->
    <div class="course-row__media">
      <CourseCover :course="course" v-slot="{ hasImage }">
        <span
          v-if="!hasImage"
          class="text-3xl font-bold tracking-tight text-zinc-300 dark:text-zinc-600"
          data-testid="course-initials"
        >
          {{ getInitials(course.name) }}
        </span>
      </CourseCover>
    </div>

    <div class="course-row__body">
      <p
        v-if="course.training?.name"
        class="mb-1 truncate text-[10px] font-semibold uppercase tracking-wider text-zinc-400 dark:text-zinc-500"
        data-testid="course-category"
      >
        {{ course.training.name }}
      </p>

      <h3 class="course-row__title line-clamp-2 text-base font-semibold leading-snug">
        {{ course.name }}
      </h3>

      <p
        v-if="course.description"
        class="mt-1 line-clamp-2 text-sm leading-snug text-zinc-500 dark:text-zinc-400"
        data-testid="course-description"
      >
        {{ course.description }}
      </p>

      <div
        v-if="course.instructor?.name"
        class="mt-3 flex min-w-0 items-center gap-2"
        data-testid="course-instructor"
      >
        <span class="instructor-avatar" aria-hidden="true" data-testid="instructor-avatar">
          <img
            v-if="instructorPhoto"
            :src="instructorPhoto"
            :alt="course.instructor.name"
            class="h-full w-full object-cover"
          />
          <template v-else>{{ getInitials(course.instructor.name) }}</template>
        </span>
        <span class="truncate text-xs font-medium text-zinc-600 dark:text-zinc-300">
          {{ course.instructor.name }}
        </span>
      </div>
    </div>

    <!-- Coluna da direita: salvar em cima; embaixo, o preço à esquerda do botão. No celular vira uma faixa no pé da linha. -->
    <div class="course-row__side">
      <button
        v-if="showWishlist"
        type="button"
        class="wishlist-icon"
        :class="{ 'wishlist-icon--active': inWishlist }"
        :disabled="isToggling"
        :aria-pressed="inWishlist"
        :aria-label="inWishlist ? 'Remover da lista de desejos' : 'Salvar na lista de desejos'"
        :title="inWishlist ? 'Remover da lista de desejos' : 'Salvar na lista de desejos'"
        data-testid="row-wishlist"
        @click.stop="handleWishlistToggle"
      >
        <svg
          class="h-[18px] w-[18px]"
          :fill="inWishlist ? 'currentColor' : 'none'"
          stroke="currentColor"
          stroke-width="2"
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <path stroke-linecap="round" stroke-linejoin="round" d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" />
        </svg>
      </button>

      <div class="course-row__buy">
        <div data-testid="course-price">
          <span
            v-if="course.price && course.price > 0"
            class="text-xl font-bold leading-none tracking-tight text-zinc-900 dark:text-white"
          >
            R$ {{ formatPrice(course.price) }}
          </span>
          <span
            v-else
            class="inline-block rounded-md bg-emerald-50 px-2.5 py-1 text-xs font-semibold leading-none text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300"
          >
            Gratuito
          </span>
        </div>

        <button
          v-if="course.price && course.price > 0"
          type="button"
          class="row-action"
          data-testid="row-add-to-cart"
          @click.stop="$emit('add-to-cart')"
        >
          Adicionar
        </button>
        <button
          v-else
          type="button"
          class="row-action"
          data-testid="row-enroll"
          @click.stop="$emit('enroll')"
        >
          Matricular
        </button>
      </div>
    </div>
  </article>
</template>

<script setup>
/**
 * CatalogCourseRow — curso em linha (miniatura à esquerda, texto no meio, preço e ação à direita),
 * no estilo de listagem de lojas de cursos. Emite `view-details`, `add-to-cart` e `enroll`. Quem já
 * tem o curso nem chega aqui (o catálogo o esconde). A lista de desejos fala direto com a store,
 * como o card.
 */
import { computed } from 'vue'
import CourseCover from '@/components/common/CourseCover.vue'
import { useTenantColors } from '@/composables/useTenantColors'
import { useWishlistStore } from '@/stores/wishlist.store'
import { getInitials, formatPrice } from '@/lib/utils'

const props = defineProps({
  course: { type: Object, required: true },
  /** Botão de salvar na lista de desejos. */
  showWishlist: { type: Boolean, default: true },
})

defineEmits(['view-details', 'add-to-cart', 'enroll'])

const { primaryColor } = useTenantColors()
const wishlistStore = useWishlistStore()

const instructorPhoto = computed(
  () => props.course.instructor?.avatar || props.course.instructor?.photo || '',
)

const inWishlist = computed(() => wishlistStore.isInWishlist(props.course.id))
const isToggling = computed(() => wishlistStore.isToggling(props.course.id))

async function handleWishlistToggle() {
  try {
    await wishlistStore.toggleWishlist(props.course.id)
  } catch {
    // o ícone volta sozinho: o estado da store não mudou
  }
}
</script>

<style scoped>
/* Mobile: miniatura e texto lado a lado; o preço e o botão formam uma faixa embaixo. */
.course-row {
  display: grid;
  grid-template-columns: 8.5rem minmax(0, 1fr);
  gap: 0.75rem 1rem;
  padding: 1rem 0.75rem;
  cursor: pointer;
  border-radius: 0.75rem;
  transition: background-color 0.18s;
}
.course-row:hover {
  background-color: rgb(244 244 245 / 0.8);
}
.dark .course-row:hover {
  background-color: rgb(63 63 70 / 0.35);
}
.course-row:focus-visible {
  outline: 2px solid v-bind('primaryColor');
  outline-offset: -2px;
}

.course-row__media {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  align-self: start;
  aspect-ratio: 16 / 9;
  overflow: hidden;
  border-radius: 0.5rem;
  background-color: rgb(244 244 245);
}
.dark .course-row__media {
  background-color: rgb(63 63 70);
}
/* Contorno fino por dentro: uma capa clara não se confunde com o fundo. */
.course-row__media::after {
  content: '';
  position: absolute;
  inset: 0;
  z-index: 1;
  pointer-events: none;
  border-radius: inherit;
  box-shadow: inset 0 0 0 1px rgb(24 24 27 / 0.07);
  background-color: rgb(0 0 0 / 0);
  transition: background-color 0.25s;
}
/* Ao passar o mouse na linha, a miniatura escurece um pouco. */
.course-row:hover .course-row__media::after {
  background-color: rgb(0 0 0 / 0.22);
}
.dark .course-row__media::after {
  box-shadow: inset 0 0 0 1px rgb(255 255 255 / 0.1);
}
.course-row__media :deep(img) {
  transition: transform 0.35s cubic-bezier(0.2, 0.7, 0.3, 1);
}
.course-row:hover .course-row__media :deep(img) {
  transform: scale(1.04);
}

.course-row__body {
  min-width: 0;
}
.course-row__title {
  color: rgb(24 24 27);
  transition: color 0.15s;
}
.dark .course-row__title {
  color: rgb(250 250 250);
}
.course-row:hover .course-row__title {
  color: v-bind('primaryColor');
}

.course-row__side {
  grid-column: 1 / -1;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  padding-top: 0.75rem;
  border-top: 1px solid rgb(228 228 231 / 0.7);
}
.dark .course-row__side {
  border-top-color: rgb(63 63 70 / 0.7);
}
.course-row__buy {
  display: flex;
  flex: 1;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
}

@media (min-width: 640px) {
  .course-row {
    grid-template-columns: 15rem minmax(0, 1fr) auto;
    gap: 1.5rem;
    padding: 1.25rem 1rem;
  }
  .course-row__side {
    grid-column: auto;
    flex-direction: column;
    align-items: flex-end;
    justify-content: space-between;
    min-width: 8rem;
    padding-top: 0;
    border-top: 0;
  }
  .course-row__buy {
    flex: 0 0 auto;
    margin-top: auto;
    gap: 1rem;
  }
}

.row-action {
  padding: 0.4375rem 0.875rem;
  font-size: 0.75rem;
  font-weight: 600;
  color: white;
  background-color: v-bind('primaryColor');
  border-radius: 0.5rem;
  box-shadow: 0 1px 2px rgb(24 24 27 / 0.12);
  transition:
    filter 0.15s,
    transform 0.15s,
    box-shadow 0.15s;
}
.row-action:hover {
  filter: brightness(0.92);
  transform: translateY(-1px);
  box-shadow: 0 4px 10px -2px rgb(24 24 27 / 0.25);
}
.row-action:active {
  transform: translateY(0) scale(0.98);
  box-shadow: 0 1px 2px rgb(24 24 27 / 0.12);
}
.row-action:focus-visible {
  outline: 2px solid v-bind('primaryColor');
  outline-offset: 2px;
}

.wishlist-icon {
  display: flex;
  height: 2rem;
  width: 2rem;
  align-items: center;
  justify-content: center;
  border-radius: 0.5rem;
  color: rgb(161 161 170);
  transition:
    background-color 0.15s,
    color 0.15s,
    transform 0.15s;
}
.wishlist-icon:hover:not(:disabled) {
  color: rgb(63 63 70);
  background-color: rgb(228 228 231 / 0.8);
}
.dark .wishlist-icon:hover:not(:disabled) {
  color: rgb(228 228 231);
  background-color: rgb(82 82 91 / 0.7);
}
.wishlist-icon:active:not(:disabled) {
  transform: scale(0.9);
}
.wishlist-icon:disabled {
  opacity: 0.5;
  cursor: wait;
}
.wishlist-icon:focus-visible {
  outline: 2px solid v-bind('primaryColor');
  outline-offset: 1px;
}
.wishlist-icon--active,
.dark .wishlist-icon--active {
  color: v-bind('primaryColor');
}

.instructor-avatar {
  display: flex;
  height: 1.75rem;
  width: 1.75rem;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  border-radius: 9999px;
  font-size: 0.625rem;
  font-weight: 700;
  color: v-bind('primaryColor');
  background-color: color-mix(in srgb, v-bind('primaryColor') 14%, transparent);
}

@media (prefers-reduced-motion: reduce) {
  .course-row,
  .course-row__title,
  .course-row__media :deep(img),
  .course-row__media::after,
  .row-action,
  .wishlist-icon {
    transition: none;
  }
  .course-row:hover .course-row__media :deep(img),
  .row-action:hover,
  .row-action:active {
    transform: none;
  }
}
</style>
