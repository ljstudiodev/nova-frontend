<template>
  <section>
    <h2 class="section-label mb-3 flex items-center gap-2">
      Prova Final
      <span v-if="optional" class="optional-tag" data-testid="final-exam-optional">{{
        optionalLabel
      }}</span>
    </h2>

    <!-- Com prova: o card mostra só o que é dela (nome, descrição e números) — o título da seção já diz "Prova Final". -->
    <div v-if="courseExam" class="exam-card" data-testid="final-exam-card">
      <span class="exam-icon">
        <ClipboardCheck class="w-5 h-5" />
      </span>

      <div class="flex-1 min-w-0">
        <div class="flex items-center gap-2 min-w-0">
          <h3 class="exam-name">{{ courseExam.name }}</h3>
          <span
            v-if="!courseExam.is_active"
            class="exam-inactive"
            data-testid="final-exam-inactive"
          >
            Inativa
          </span>
        </div>
        <p v-if="courseExam.description" class="exam-description">{{ courseExam.description }}</p>
      </div>

      <p class="exam-stats">
        <span class="exam-stat" title="Duração">
          <Clock class="w-3.5 h-3.5" />
          {{ courseExam.duration_minutes }} min
        </span>
        <span class="exam-stat" title="Nota mínima para aprovação">
          <BadgeCheck class="w-3.5 h-3.5" />
          {{ courseExam.passing_score }}%
        </span>
        <span class="exam-stat" title="Tentativas permitidas">
          <RotateCw class="w-3.5 h-3.5" />
          {{ courseExam.max_attempts }}
          {{ Number(courseExam.max_attempts) === 1 ? 'tentativa' : 'tentativas' }}
        </span>
      </p>

      <!-- Menu de três pontos: editar e excluir -->
      <div ref="menuRoot" class="relative flex-shrink-0">
        <button
          type="button"
          class="exam-menu-btn"
          title="Ações da prova"
          aria-label="Ações da prova"
          aria-haspopup="menu"
          :aria-expanded="menuOpen"
          data-testid="final-exam-menu-btn"
          @click="menuOpen = !menuOpen"
        >
          <EllipsisVertical class="w-4 h-4" />
        </button>
        <div v-if="menuOpen" class="exam-menu" role="menu" data-testid="final-exam-menu">
          <router-link
            :to="{ name: 'exam-edit', params: { courseId, examId: courseExam.id } }"
            role="menuitem"
            class="exam-menu__item"
            data-testid="final-exam-edit"
            @click="menuOpen = false"
          >
            <Pencil class="w-4 h-4" />
            Editar
          </router-link>
          <button
            type="button"
            role="menuitem"
            class="exam-menu__item exam-menu__item--danger"
            data-testid="final-exam-delete"
            @click="removeExam"
          >
            <Trash2 class="w-4 h-4" />
            Excluir
          </button>
        </div>
      </div>
    </div>

    <!-- Sem prova: só o botão tracejado (mesmo padrão de adicionar módulo e aula), sem texto de vazio. -->
    <router-link
      v-else
      :to="{ name: 'exam-create', params: { courseId } }"
      class="add-exam-button"
      data-testid="final-exam-add"
    >
      <Plus class="w-4 h-4" />
      Adicionar prova final
    </router-link>
  </section>
</template>

<script setup>
import { ref, onMounted, onBeforeUnmount, watch } from 'vue'
import {
  BadgeCheck,
  ClipboardCheck,
  Clock,
  EllipsisVertical,
  Pencil,
  Plus,
  RotateCw,
  Trash2,
} from 'lucide-vue-next'
import { useTenantColors } from '@/composables/useTenantColors'
import examService from '@/services/exam.service'

const { primaryColor } = useTenantColors()

const props = defineProps({
  courseId: {
    type: [String, Number],
    required: true,
  },
  /** Mostra o marcador "Opcional" ao lado do título (ex.: no assistente de criação do curso). */
  optional: { type: Boolean, default: false },
  optionalLabel: { type: String, default: 'Opcional' },
})

const courseExam = ref(null)

const loadCourseExam = async () => {
  if (!props.courseId) return
  try {
    const response = await examService.listByCourse(props.courseId)
    const exams = response.data || response || []
    courseExam.value = exams[0] ?? null
  } catch {
    // falha silenciosa — mantém o estado "sem prova"
  }
}

watch(() => props.courseId, loadCourseExam)
onMounted(loadCourseExam)

const deleteExam = async () => {
  if (!courseExam.value) return
  if (
    !confirm(
      `Excluir a prova final "${courseExam.value.name}"? Todas as perguntas cadastradas também serão perdidas.`,
    )
  )
    return
  try {
    await examService.delete(courseExam.value.id)
    courseExam.value = null
  } catch {
    alert('Erro ao excluir prova final. Tente novamente.')
  }
}

// Menu de três pontos: clique fora e Esc fecham; os ouvintes só existem com o menu aberto.
const menuOpen = ref(false)
const menuRoot = ref(null)

const removeExam = () => {
  menuOpen.value = false
  deleteExam()
}
const onDocumentClick = (event) => {
  if (menuRoot.value && !menuRoot.value.contains(event.target)) menuOpen.value = false
}
const onDocumentKeydown = (event) => {
  if (event.key === 'Escape') menuOpen.value = false
}
watch(menuOpen, (open) => {
  if (open) {
    document.addEventListener('click', onDocumentClick)
    document.addEventListener('keydown', onDocumentKeydown)
  } else {
    document.removeEventListener('click', onDocumentClick)
    document.removeEventListener('keydown', onDocumentKeydown)
  }
})
onBeforeUnmount(() => {
  document.removeEventListener('click', onDocumentClick)
  document.removeEventListener('keydown', onDocumentKeydown)
})

defineExpose({ hasExam: courseExam, reload: loadCourseExam })
</script>

<style scoped>
.section-label {
  font-size: 0.75rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: rgb(161, 161, 170);
}

/* Marcador discreto de opcionalidade, ao lado do rótulo. */
.optional-tag {
  padding: 0.0625rem 0.5rem;
  font-size: 0.6875rem;
  font-weight: 500;
  text-transform: none;
  letter-spacing: 0;
  border-radius: 9999px;
  background-color: rgb(244, 244, 245);
  color: rgb(113, 113, 122);
}
.dark .optional-tag {
  background-color: rgb(63, 63, 70);
  color: rgb(161, 161, 170);
}

/* Cartão: mesma base do cartão de módulo (branco, cantos grandes, sombra em duas camadas). */
.exam-card {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 1rem;
  padding: 1rem 1rem 1rem 1.25rem;
  border-radius: 0.75rem;
  background-color: white;
  box-shadow:
    0 1px 2px 0 rgb(0 0 0 / 0.06),
    0 1px 3px 0 rgb(0 0 0 / 0.04);
  transition: box-shadow 0.2s;
}
.exam-card:hover {
  box-shadow:
    0 1px 2px 0 rgb(0 0 0 / 0.06),
    0 6px 16px -4px rgb(0 0 0 / 0.1);
}
.dark .exam-card {
  background-color: rgb(55, 55, 60);
}

.exam-icon {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 2.5rem;
  height: 2.5rem;
  border-radius: 0.625rem;
  background-color: v-bind('primaryColor + "14"');
  color: v-bind('primaryColor');
}
.dark .exam-icon {
  background-color: v-bind('primaryColor + "26"');
  filter: brightness(1.3);
}

.exam-name {
  font-weight: 600;
  color: rgb(24, 24, 27);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.dark .exam-name {
  color: white;
}

.exam-inactive {
  flex-shrink: 0;
  padding: 0.125rem 0.5rem;
  font-size: 0.6875rem;
  font-weight: 500;
  border-radius: 9999px;
  background-color: rgb(244, 244, 245);
  color: rgb(113, 113, 122);
}
.dark .exam-inactive {
  background-color: rgb(63, 63, 70);
  color: rgb(161, 161, 170);
}

.exam-description {
  margin-top: 0.125rem;
  font-size: 0.8125rem;
  color: rgb(113, 113, 122);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.dark .exam-description {
  color: rgb(161, 161, 170);
}

/* Números à direita, junto do menu; em tela estreita descem para uma linha própria. */
.exam-stats {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  gap: 0.25rem 1.125rem;
}
@media (max-width: 639px) {
  .exam-stats {
    order: 3;
    width: 100%;
    flex-wrap: wrap;
    padding-left: 3.5rem;
  }
}
.exam-stat {
  display: inline-flex;
  align-items: center;
  gap: 0.25rem;
  font-size: 0.75rem;
  font-weight: 600;
  color: v-bind('primaryColor');
}
.dark .exam-stat {
  filter: brightness(1.35);
}

.exam-menu-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 2.25rem;
  height: 2.25rem;
  border-radius: 0.5rem;
  color: rgb(161, 161, 170);
  transition: all 0.15s;
}
.exam-menu-btn:hover {
  color: rgb(24, 24, 27);
  background-color: rgb(244, 244, 245);
}
.dark .exam-menu-btn:hover {
  color: rgb(244, 244, 245);
  background-color: rgb(63, 63, 70);
}

.exam-menu {
  position: absolute;
  top: calc(100% + 0.25rem);
  right: 0;
  z-index: 20;
  min-width: 9.5rem;
  padding: 0.25rem;
  border-radius: 0.5rem;
  background-color: #ffffff;
  box-shadow:
    0 10px 20px -4px rgb(24 24 27 / 0.16),
    0 3px 6px rgb(24 24 27 / 0.08);
}
.dark .exam-menu {
  background-color: #38383d;
  box-shadow:
    0 10px 20px -4px rgb(0 0 0 / 0.5),
    0 3px 6px rgb(0 0 0 / 0.3);
}
.exam-menu__item {
  display: flex;
  width: 100%;
  align-items: center;
  gap: 0.5rem;
  padding: 0.5rem 0.75rem;
  border-radius: 0.375rem;
  font-size: 0.875rem;
  text-align: left;
  color: rgb(63, 63, 70);
  transition: background-color 0.15s;
}
.exam-menu__item:hover {
  background-color: rgb(244, 244, 245);
}
.exam-menu__item--danger {
  color: rgb(220, 38, 38);
}
.exam-menu__item--danger:hover {
  background-color: rgb(254, 242, 242);
}
.dark .exam-menu__item {
  color: rgb(228, 228, 231);
}
.dark .exam-menu__item:hover {
  background-color: rgb(63, 63, 70);
}
.dark .exam-menu__item--danger {
  color: rgb(248, 113, 113);
}
.dark .exam-menu__item--danger:hover {
  background-color: rgba(127, 29, 29, 0.35);
}

/* Adicionar: linha tracejada discreta (mesmo padrão de adicionar módulo e aula). */
.add-exam-button {
  display: flex;
  width: 100%;
  align-items: center;
  justify-content: center;
  gap: 0.375rem;
  padding: 0.625rem 0.75rem;
  font-size: 0.8125rem;
  font-weight: 500;
  color: rgb(113, 113, 122);
  border: 1px dashed rgb(212, 212, 216);
  border-radius: 0.75rem;
  opacity: 0.6;
  transition: all 0.15s;
}
.add-exam-button:hover {
  opacity: 1;
  color: v-bind('primaryColor');
  border-color: v-bind('primaryColor + "66"');
  background-color: v-bind('primaryColor + "0D"');
}
.dark .add-exam-button {
  color: rgb(161, 161, 170);
  border-color: rgb(82, 82, 91);
}
</style>
