<template>
  <article
    class="course-card"
    tabindex="0"
    @click="$emit('view-details')"
    @keydown.enter.self="$emit('view-details')"
  >
    <!-- Mídia em 16:9. Com capa, nada fica por cima da imagem; sem capa, o logo da entidade. -->
    <div
      class="relative aspect-video flex items-center justify-center"
      :class="{ 'bg-zinc-100 dark:bg-zinc-800': neutral }"
      :style="neutral ? undefined : { backgroundColor: getCourseColor() }"
    >
      <CourseCover :course="course" v-slot="{ hasImage }">
        <template v-if="!hasImage">
          <!-- Logo da entidade: precisa de fundo claro para aparecer em qualquer cor. -->
          <div
            v-if="course.training?.entity?.logo && !logoError"
            class="relative z-10 flex h-24 w-24 items-center justify-center rounded-lg bg-white p-3 shadow-lg dark:bg-zinc-600"
            data-testid="entity-badge"
          >
            <BlobImg
              :stored="course.training.entity.logo"
              :origin-id="course.training.entity.id"
              origin="entities"
              input-alias="logo"
              :alt="course.training.entity.name"
              class="h-full w-full object-contain"
              @error="logoError = true"
            />
          </div>
          <!-- Sem logo: só as iniciais (ou o ícone) direto sobre a cor, sem quadrado dentro do quadrado. -->
          <PhGraduationCap
            v-else-if="logoError"
            class="relative z-10 h-14 w-14"
            :class="neutral ? 'text-zinc-400 dark:text-zinc-500' : 'text-white/80'"
            weight="duotone"
            data-testid="course-initials"
          />
          <span
            v-else
            class="relative z-10 text-5xl font-bold tracking-tight"
            :class="neutral ? 'text-zinc-300 dark:text-zinc-600' : 'text-white/80'"
            data-testid="course-initials"
          >
            {{ getInitials(course.name) }}
          </span>
        </template>
      </CourseCover>

      <!-- Contorno fino por dentro da imagem: evita que uma capa clara se confunda com o fundo -->
      <div class="course-card__ring" aria-hidden="true"></div>

      <div v-if="$slots.badge" class="absolute top-3 z-10" :class="showMenu ? 'right-10' : 'right-3'">
        <slot name="badge"></slot>
      </div>

      <!-- Menu de ações do cartão (administração): três pontos no canto superior direito -->
      <div v-if="showMenu" ref="menuRoot" class="absolute right-0 top-1 z-20" @click.stop>
        <button
          type="button"
          class="card-menu-btn"
          :class="menuOnImage ? 'card-menu-btn--on-image' : 'card-menu-btn--on-light'"
          :aria-label="menuLabel"
          aria-haspopup="menu"
          :aria-expanded="menuOpen"
          data-testid="card-menu-btn"
          @click.stop="toggleMenu"
        >
          <svg class="h-4 w-4" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="12" cy="5" r="1.75" />
            <circle cx="12" cy="12" r="1.75" />
            <circle cx="12" cy="19" r="1.75" />
          </svg>
        </button>

        <div v-if="menuOpen" class="card-menu" role="menu" data-testid="card-menu">
          <button
            type="button"
            role="menuitem"
            class="card-menu__item"
            data-testid="card-menu-edit"
            @click.stop="pick('edit')"
          >
            <svg class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
              />
            </svg>
            {{ editLabel }}
          </button>
          <button
            type="button"
            role="menuitem"
            class="card-menu__item card-menu__item--danger"
            data-testid="card-menu-delete"
            @click.stop="pick('delete')"
          >
            <svg class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
              />
            </svg>
            {{ deleteLabel }}
          </button>
        </div>
      </div>

      <button
        v-if="showWishlist"
        class="wishlist-btn"
        :class="{ 'wishlist-btn--active': inWishlist, 'wishlist-btn--neutral': neutral }"
        :disabled="isToggling"
        @click.stop="handleWishlistToggle"
        :title="inWishlist ? 'Remover da lista de desejos' : 'Salvar na lista de desejos'"
      >
        <svg v-if="isToggling" class="h-4 w-4 animate-spin" fill="none" viewBox="0 0 24 24">
          <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4" />
          <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
        </svg>
        <svg
          v-else
          class="h-4 w-4"
          :fill="inWishlist ? 'currentColor' : 'none'"
          stroke="currentColor"
          stroke-width="2"
          viewBox="0 0 24 24"
        >
          <path stroke-linecap="round" stroke-linejoin="round" d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" />
        </svg>
      </button>

      <!-- Só o banner colorido (sem capa) é escurecido; a imagem do curso nunca -->
      <div v-if="!neutral && !course.thumbnail_path" class="absolute inset-0 bg-black/10"></div>
    </div>

    <div class="flex flex-1 flex-col p-5">
      <!-- Hierarquia: categoria em texto pequeno, título em destaque, quem ensina (com avatar)
           e, no pé, o preço. -->
      <p
        v-if="course.training?.name"
        class="mb-1 truncate text-xs font-semibold uppercase tracking-wider text-zinc-400 dark:text-zinc-500"
        :title="course.training.name"
        data-testid="course-category"
      >
        {{ course.training.name }}
      </p>

      <h3
        class="line-clamp-2 min-h-[2.5rem] text-sm font-semibold leading-snug text-zinc-900 dark:text-zinc-50"
      >
        {{ course.name }}
      </h3>

      <div
        v-if="course.instructor?.name"
        class="mt-3 flex min-w-0 items-center gap-2"
        data-testid="course-instructor"
      >
        <span
          class="instructor-avatar"
          aria-hidden="true"
          data-testid="instructor-avatar"
        >
          <img
            v-if="instructorPhoto"
            :src="instructorPhoto"
            :alt="course.instructor.name"
            class="h-full w-full object-cover"
          />
          <template v-else>{{ getInitials(course.instructor.name) }}</template>
        </span>
        <span
          class="truncate text-xs font-medium text-zinc-700 dark:text-zinc-200"
          :title="course.instructor.name"
          data-testid="instructor-name"
        >
          {{ course.instructor.name }}
        </span>
      </div>

      <div v-if="showProgress && course.progress !== undefined" class="mt-4">
        <div class="mb-1.5 flex items-center justify-between text-[11px] text-zinc-500 dark:text-zinc-400">
          <span>Progresso</span>
          <span class="font-semibold text-zinc-700 dark:text-zinc-200">{{ course.progress }}%</span>
        </div>
        <div class="h-1.5 overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-600">
          <div class="progress-bar" :style="{ width: `${course.progress}%` }"></div>
        </div>
      </div>

      <div class="flex-grow"></div>

      <!-- Quem ensina vem logo abaixo do título; o preço fica no pé do cartão (quando a tela não o põe no rodapé
           com o botão). Quem já está matriculado não precisa dele. -->
      <p v-if="!owned && ($slots.actions || !showActions)" class="mt-4" data-testid="course-price">
        <span
          v-if="course.price && course.price > 0"
          class="text-lg font-bold leading-none text-zinc-900 dark:text-white"
        >
          R$ {{ formatPrice(course.price) }}
        </span>
        <span v-else class="text-sm font-bold text-emerald-700 dark:text-emerald-400">Gratuito</span>
      </p>

      <!-- Sem linha divisória: o espaço maior em volta do rodapé já o separa do conteúdo -->
      <div v-if="$slots.actions || owned || showActions" class="mt-5">
        <div v-if="$slots.actions" class="flex gap-2">
          <slot name="actions"></slot>
        </div>

        <div
          v-else-if="owned"
          data-testid="owned-footer"
          class="flex items-center justify-between gap-3"
        >
          <span class="inline-flex items-center gap-1.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
            <svg class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7" />
            </svg>
            Matriculado
          </span>
          <button class="enroll-button" data-testid="owned-btn" @click.stop="$emit('view-details')">
            <span>Continuar</span>
          </button>
        </div>

        <!-- Preço à esquerda e o botão, pequeno, à direita. -->
        <div v-else class="flex items-center justify-between gap-3">
          <div data-testid="course-price">
            <span
              v-if="course.price && course.price > 0"
              class="text-lg font-bold leading-none text-zinc-900 dark:text-white"
            >
              R$ {{ formatPrice(course.price) }}
            </span>
            <span v-else class="text-sm font-bold text-emerald-700 dark:text-emerald-400">Gratuito</span>
          </div>

          <button
            v-if="course.price && course.price > 0"
            class="add-to-cart-button"
            @click.stop="$emit('add-to-cart')"
          >
            <svg class="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z"
              ></path>
            </svg>
            <span>Adicionar</span>
          </button>

          <button v-else class="enroll-button" @click.stop="$emit('enroll')">
            <svg class="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
              ></path>
            </svg>
            <span>Matricular</span>
          </button>
        </div>
      </div>
    </div>
  </article>
</template>

<script setup>
import BlobImg from '@/components/common/BlobImg.vue'
import CourseCover from '@/components/common/CourseCover.vue'
import { ref, computed, watch, onBeforeUnmount } from 'vue'
import { PhGraduationCap } from '@phosphor-icons/vue'
import { useTenantColors } from '@/composables/useTenantColors'
import { useWishlistStore } from '@/stores/wishlist.store'
import { getInitials, formatPrice } from '@/lib/utils'
import { getCourseEntityColor } from '@/lib/entityColors'

const logoError = ref(false)

const { primaryColor } = useTenantColors()
const wishlistStore = useWishlistStore()

const props = defineProps({
  course: {
    type: Object,
    required: true,
  },
  showProgress: {
    type: Boolean,
    default: false,
  },
  /** The logged-in user is already enrolled: offers "Continuar" instead of buying/enrolling. */
  owned: {
    type: Boolean,
    default: false,
  },
  /** Banner sem a cor da entidade: cinza neutro, só o logo em destaque. */
  neutral: {
    type: Boolean,
    default: false,
  },
  /** Menu de três pontos com editar e excluir (administração). Emite `edit` e `delete`. */
  showMenu: {
    type: Boolean,
    default: false,
  },
  menuLabel: { type: String, default: 'Ações' },
  editLabel: { type: String, default: 'Editar' },
  deleteLabel: { type: String, default: 'Excluir' },
  /** Botões de compra e matrícula do rodapé. A administração os desliga: o card só informa o preço. */
  showActions: {
    type: Boolean,
    default: true,
  },
  /** Botão de lista de desejos. Só faz sentido no catálogo; a administração o desliga. */
  showWishlist: {
    type: Boolean,
    default: true,
  },
})

const emit = defineEmits(['view-details', 'add-to-cart', 'enroll', 'edit', 'delete'])

// ─── Menu de ações ───────────────────────────────────────────────────────────
// Sem fundo nem borda, os pontos precisam de contraste com o que está atrás: brancos (com um brilho
// escuro) sobre a capa ou sobre o banner colorido, e escuros só sobre o banner cinza neutro.
const menuOnImage = computed(() => !!props.course.thumbnail_path || !props.neutral)
const menuOpen = ref(false)
const menuRoot = ref(null)

const toggleMenu = () => {
  menuOpen.value = !menuOpen.value
}
const closeMenu = () => {
  menuOpen.value = false
}
const pick = (action) => {
  closeMenu()
  emit(action)
}

// Clique fora e Esc fecham o menu; os ouvintes só existem enquanto ele está aberto.
const onDocumentClick = (event) => {
  if (menuRoot.value && !menuRoot.value.contains(event.target)) closeMenu()
}
const onDocumentKeydown = (event) => {
  if (event.key === 'Escape') closeMenu()
}
watch(menuOpen, (open) => {
  if (open) {
    document.addEventListener('click', onDocumentClick, true)
    document.addEventListener('keydown', onDocumentKeydown)
  } else {
    document.removeEventListener('click', onDocumentClick, true)
    document.removeEventListener('keydown', onDocumentKeydown)
  }
})
onBeforeUnmount(() => {
  document.removeEventListener('click', onDocumentClick, true)
  document.removeEventListener('keydown', onDocumentKeydown)
})

const inWishlist = computed(() => wishlistStore.isInWishlist(props.course.id))
const isToggling = computed(() => wishlistStore.isToggling(props.course.id))

const instructorPhoto = computed(
  () => props.course.instructor?.avatar || props.course.instructor?.photo || '',
)
async function handleWishlistToggle() {
  try {
    await wishlistStore.toggleWishlist(props.course.id)
  } catch {
    // silently fail — the icon will revert automatically since store state didn't change
  }
}

const getCourseColor = () => {
  const entityColor = getCourseEntityColor(props.course)
  if (entityColor) return entityColor

  const colors = [
    '#dc2626',
    '#ea580c',
    '#d97706',
    '#ca8a04',
    '#65a30d',
    '#16a34a',
    '#059669',
    '#0d9488',
    '#0891b2',
    '#0284c7',
    '#2563eb',
    '#4f46e5',
    '#7c3aed',
    '#9333ea',
    '#c026d3',
  ]

  const name = props.course.name || ''
  let hash = 0
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash)
  }
  const index = Math.abs(hash) % colors.length
  return colors[index]
}
</script>

<style scoped>
/* Profundidade em vez de borda: sombra em duas partes (uma ampla e suave, uma curta e mais escura).
   No hover o cartão "sobe": sombra maior e um leve deslocamento. */
.course-card {
  background-color: #ffffff;
  border-radius: 0.5rem;
  overflow: hidden;
  box-shadow:
    0 1px 3px rgb(24 24 27 / 0.1),
    0 1px 2px rgb(24 24 27 / 0.06);
  cursor: pointer;
  display: flex;
  flex-direction: column;
  height: 100%;
  transition:
    box-shadow 0.2s,
    transform 0.2s,
    background-color 0.2s;
}

/* Avatar do instrutor: círculo pequeno com a cor do tenant bem suave e as iniciais. */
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

.course-card:hover {
  transform: translateY(-2px);
  box-shadow:
    0 12px 24px -6px rgb(24 24 27 / 0.14),
    0 4px 8px -2px rgb(24 24 27 / 0.06);
}

.course-card:focus-visible {
  outline: 2px solid v-bind('primaryColor');
  outline-offset: 2px;
}

/* Escuro: o cartão fica um degrau mais claro que a página (zinc-800) e, no hover, mais um. */
.dark .course-card {
  background-color: #2f2f34;
  box-shadow:
    0 1px 3px rgb(0 0 0 / 0.4),
    0 1px 2px rgb(0 0 0 / 0.3);
}

.dark .course-card:hover {
  background-color: #38383d;
  box-shadow:
    0 12px 24px -6px rgb(0 0 0 / 0.5),
    0 4px 8px -2px rgb(0 0 0 / 0.3);
}

.course-card__ring {
  position: absolute;
  inset: 0;
  z-index: 10;
  pointer-events: none;
  box-shadow: inset 0 0 0 1px rgb(24 24 27 / 0.06);
}

.dark .course-card__ring {
  box-shadow: inset 0 0 0 1px rgb(255 255 255 / 0.08);
}

.progress-bar {
  height: 100%;
  background-color: v-bind('primaryColor');
  transition: all 0.3s;
}

/* Ação principal: uma só cor de destaque (a do tema) para comprar, matricular e continuar. */
.add-to-cart-button,
.enroll-button {
  display: flex;
  align-items: center;
  gap: 0.25rem;
  padding: 0.375rem 0.625rem;
  background-color: v-bind('primaryColor');
  color: white;
  font-size: 0.75rem;
  font-weight: 600;
  border-radius: 0.5rem;
  transition: filter 0.2s;
}

.add-to-cart-button:hover,
.enroll-button:hover {
  filter: brightness(0.9);
}

/* Menu de três pontos: mesmo visual do botão de lista de desejos, no canto oposto. */
/* Só os três pontos, sem fundo e sem borda. Em telas com mouse aparecem no hover do cartão (ou com o
   foco do teclado, ou com o menu aberto); em telas de toque, onde não existe hover, ficam sempre visíveis. */
.card-menu-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 2rem;
  height: 2rem;
  background: transparent;
  border: 0;
  transition:
    opacity 0.15s,
    transform 0.15s;
}

.card-menu-btn:hover {
  transform: scale(1.15);
}

.card-menu-btn--on-image {
  color: #ffffff;
  filter: drop-shadow(0 0 3px rgb(0 0 0 / 0.55));
}

.card-menu-btn--on-light {
  color: rgb(82, 82, 91);
}

.dark .card-menu-btn--on-light {
  color: rgb(212, 212, 216);
}

@media (hover: hover) {
  .card-menu-btn {
    opacity: 0;
  }

  .course-card:hover .card-menu-btn,
  .course-card:focus-within .card-menu-btn,
  .card-menu-btn[aria-expanded='true'],
  .card-menu-btn:focus-visible {
    opacity: 1;
  }
}

.card-menu {
  position: absolute;
  top: calc(100% + 0.25rem);
  right: 0;
  min-width: 9rem;
  padding: 0.25rem;
  border-radius: 0.5rem;
  background-color: #ffffff;
  box-shadow:
    0 10px 20px -4px rgb(24 24 27 / 0.16),
    0 3px 6px rgb(24 24 27 / 0.08);
}

.dark .card-menu {
  background-color: #38383d;
  box-shadow:
    0 10px 20px -4px rgb(0 0 0 / 0.5),
    0 3px 6px rgb(0 0 0 / 0.3);
}

.card-menu__item {
  display: flex;
  width: 100%;
  align-items: center;
  gap: 0.5rem;
  padding: 0.5rem 0.75rem;
  border-radius: 0.375rem;
  font-size: 0.75rem;
  text-align: left;
  color: rgb(63, 63, 70);
  transition: background-color 0.15s;
}

.card-menu__item:hover {
  background-color: rgb(244, 244, 245);
}

.card-menu__item--danger {
  color: rgb(220, 38, 38);
}

.card-menu__item--danger:hover {
  background-color: rgb(254, 242, 242);
}

.dark .card-menu__item {
  color: rgb(228, 228, 231);
}

.dark .card-menu__item:hover {
  background-color: rgb(63, 63, 70);
}

.dark .card-menu__item--danger {
  color: rgb(248, 113, 113);
}

.dark .card-menu__item--danger:hover {
  background-color: rgba(127, 29, 29, 0.35);
}

.line-clamp-2 {
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.wishlist-btn {
  position: absolute;
  top: 0.75rem;
  left: 0.75rem;
  z-index: 10;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 2rem;
  height: 2rem;
  border-radius: 0.5rem;
  background-color: rgba(255, 255, 255, 0.85);
  color: rgb(113, 113, 122);
  backdrop-filter: blur(4px);
  transition: all 0.2s;
}

.wishlist-btn:hover:not(:disabled) {
  background-color: white;
  color: v-bind('primaryColor');
}

.wishlist-btn--neutral {
  background-color: white;
  border: 1px solid rgb(228, 228, 231);
}

.wishlist-btn--active {
  background-color: white;
  color: v-bind('primaryColor');
}

.wishlist-btn:disabled {
  opacity: 0.7;
  cursor: not-allowed;
}

.dark .wishlist-btn {
  background-color: rgba(39, 39, 42, 0.85);
  color: rgb(161, 161, 170);
}

.dark .wishlist-btn:hover:not(:disabled),
.dark .wishlist-btn--active {
  background-color: rgb(39, 39, 42);
  color: v-bind('primaryColor');
}
</style>
