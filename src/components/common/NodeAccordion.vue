<template>
  <div class="border border-zinc-200 dark:border-zinc-600 rounded-lg overflow-hidden">
    <button
      @click="toggleNode"
      class="w-full flex items-center justify-between gap-4 p-4 bg-zinc-50 dark:bg-zinc-600/50 hover:bg-zinc-100 dark:hover:bg-zinc-600 transition-colors"
    >
      <div class="flex items-center gap-3 flex-1 text-left">
        <div
          class="flex-shrink-0 w-8 h-8 rounded-full bg-zinc-700 dark:bg-zinc-500 text-white flex items-center justify-center font-semibold text-sm"
        >
          {{ index + 1 }}
        </div>

        <div class="flex-1 min-w-0">
          <h3 class="font-semibold text-zinc-900 dark:text-white truncate">
            {{ node.name }}
          </h3>
          <div class="text-sm text-zinc-500 dark:text-zinc-400 mt-1">
            <span v-if="lessonsCount === 0">Sem aulas</span>
            <span v-else-if="lessonsCount === 1">1 aula</span>
            <span v-else>{{ lessonsCount }} aulas</span>
          </div>
        </div>
      </div>

      <div class="flex items-center gap-3 flex-shrink-0">
        <div
          v-if="isNodeCompleted"
          class="flex items-center gap-1 text-green-600 dark:text-green-400 text-sm font-medium"
        >
          <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
            />
          </svg>
          Completo
        </div>

        <svg
          class="w-5 h-5 text-zinc-400 transition-transform duration-200"
          :class="{ 'rotate-180': isOpen }"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            stroke-linecap="round"
            stroke-linejoin="round"
            stroke-width="2"
            d="M19 9l-7 7-7-7"
          />
        </svg>
      </div>
    </button>

    <transition name="accordion" @enter="enter" @after-enter="afterEnter" @leave="leave">
      <div v-show="isOpen" class="overflow-hidden">
        <div class="bg-white dark:bg-zinc-700 divide-y divide-zinc-200 dark:divide-zinc-600">
          <LoadingSpinner v-if="loadingLessons" class="p-4" />

          <AlertBox v-else-if="lessonsError" variant="error" :message="lessonsError" class="m-4" />

          <template v-else-if="lessons.length > 0">
            <component
              :is="readonly ? 'div' : 'button'"
              v-for="(lesson, lessonIndex) in lessons"
              :key="lesson.id"
              :type="readonly ? undefined : 'button'"
              :class="rowClass"
              data-testid="node-lesson"
              @click="!readonly && handleLessonClick(lesson)"
            >
              <div class="flex-shrink-0">
                <!-- Miniatura da aula no lugar do ícone (quando a aula tem thumbnail) -->
                <div
                  v-if="lesson.thumbnail_path && !thumbnailErrors.has(lesson.id)"
                  class="relative w-20 h-[45px] rounded-md overflow-hidden bg-zinc-200 dark:bg-zinc-600"
                  data-testid="lesson-thumbnail"
                >
                  <BlobImg
                    :stored="lesson.thumbnail_path"
                    :origin-id="lesson.id"
                    origin="lessons"
                    input-alias="thumbnail"
                    :alt="lesson.name"
                    class="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                    @error="onThumbnailError(lesson.id)"
                  />
                  <!-- Ícone sobre a miniatura: mesmo play da home (pequeno e claro); documento quando só há anexo.
                       Só aparece ao passar o mouse (ou focar) na aula. -->
                  <div
                    class="absolute inset-0 flex items-center justify-center pointer-events-none opacity-0 transition-opacity duration-200 group-hover:opacity-100 group-focus-visible:opacity-100"
                    data-testid="lesson-thumbnail-overlay"
                  >
                    <PhPlay
                      v-if="lesson.video_path"
                      weight="fill"
                      :size="24"
                      class="text-zinc-200 drop-shadow transition-transform duration-300 group-hover:scale-110"
                      data-testid="lesson-thumbnail-play"
                    />
                    <PhFileText
                      v-else
                      weight="fill"
                      :size="22"
                      class="text-zinc-200 drop-shadow transition-transform duration-300 group-hover:scale-110"
                      data-testid="lesson-thumbnail-document"
                    />
                  </div>
                  <div
                    v-if="lesson.is_completed"
                    class="absolute bottom-0.5 right-0.5 w-4 h-4 rounded-full bg-green-500 flex items-center justify-center"
                    data-testid="lesson-completed-badge"
                  >
                    <svg class="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="3" d="M5 13l4 4L19 7" />
                    </svg>
                  </div>
                </div>
                <div
                  v-else-if="lesson.is_completed"
                  class="w-6 h-6 rounded-full bg-green-500 flex items-center justify-center"
                >
                  <svg
                    class="w-4 h-4 text-white"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      stroke-linecap="round"
                      stroke-linejoin="round"
                      stroke-width="2"
                      d="M5 13l4 4L19 7"
                    />
                  </svg>
                </div>
                <div
                  v-else
                  class="w-6 h-6 rounded-full border-2 border-zinc-300 dark:border-zinc-500 flex items-center justify-center group-hover:border-zinc-700 dark:group-hover:border-zinc-400 transition-colors"
                >
                  <svg
                    class="w-4 h-4 text-zinc-400 group-hover:text-zinc-700 dark:group-hover:text-zinc-300"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <!-- play: aula em vídeo · documento: aula só de anexo -->
                    <template v-if="lesson.video_path">
                      <path
                        stroke-linecap="round"
                        stroke-linejoin="round"
                        stroke-width="2"
                        d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z"
                      />
                      <path
                        stroke-linecap="round"
                        stroke-linejoin="round"
                        stroke-width="2"
                        d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                      />
                    </template>
                    <path
                      v-else
                      stroke-linecap="round"
                      stroke-linejoin="round"
                      stroke-width="2"
                      d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                    />
                  </svg>
                </div>
              </div>

              <div class="flex-1 min-w-0">
                <div class="flex items-center gap-2">
                  <span class="text-sm text-zinc-500 dark:text-zinc-400 font-medium">
                    Aula {{ lessonIndex + 1 }}
                  </span>
                  <span
                    class="text-zinc-900 dark:text-white group-hover:text-zinc-700 dark:group-hover:text-zinc-200 transition-colors truncate"
                  >
                    {{ lesson.name }}
                  </span>
                </div>
              </div>

              <div v-if="!readonly" class="flex-shrink-0" data-testid="lesson-chevron">
                <svg
                  class="w-5 h-5 text-zinc-400 group-hover:text-zinc-700 dark:group-hover:text-zinc-300 transition-colors"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    stroke-width="2"
                    d="M9 5l7 7-7 7"
                  />
                </svg>
              </div>
            </component>

            <component
              :is="readonly ? 'div' : 'button'"
              v-if="node.exam"
              :type="readonly ? undefined : 'button'"
              :class="rowClass"
              data-testid="node-exam"
              @click="!readonly && handleExamClick()"
            >
              <div class="flex-shrink-0">
                <div
                  class="w-6 h-6 rounded-full border-2 border-zinc-300 dark:border-zinc-500 flex items-center justify-center group-hover:border-zinc-700 dark:group-hover:border-zinc-400 transition-colors"
                >
                  <svg
                    class="w-3.5 h-3.5 text-zinc-400 group-hover:text-zinc-700 dark:group-hover:text-zinc-300 transition-colors"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      stroke-linecap="round"
                      stroke-linejoin="round"
                      stroke-width="2"
                      d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"
                    />
                  </svg>
                </div>
              </div>

              <span
                class="flex-1 min-w-0 truncate text-zinc-900 dark:text-white group-hover:text-zinc-700 dark:group-hover:text-zinc-200 transition-colors"
              >
                Teste de conhecimento
              </span>

              <svg
                v-if="!readonly"
                class="flex-shrink-0 w-5 h-5 text-zinc-400 group-hover:text-zinc-700 dark:group-hover:text-zinc-300 transition-colors"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                data-testid="exam-chevron"
              >
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7" />
              </svg>
            </component>
          </template>

          <div v-else class="p-4 text-center text-sm text-zinc-500 dark:text-zinc-400">
            Nenhuma aula cadastrada neste módulo
          </div>
        </div>
      </div>
    </transition>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useRouter } from 'vue-router'
import { LoadingSpinner, AlertBox } from '@/components/feedback'
import BlobImg from '@/components/common/BlobImg.vue'
import { PhPlay, PhFileText } from '@phosphor-icons/vue'

const props = defineProps({
  node: {
    type: Object,
    required: true,
  },
  index: {
    type: Number,
    required: true,
  },
  courseId: {
    type: [String, Number],
    required: false,
  },
  /** Só mostruário: aulas e prova aparecem, mas não são clicáveis (sem hover, seta nem navegação). */
  readonly: {
    type: Boolean,
    default: false,
  },
})

const emit = defineEmits(['lesson-click', 'exam-click'])

const router = useRouter()
const isOpen = ref(false)
// Computed, não uma cópia feita na montagem: o progresso do aluno chega DEPOIS do módulo (as aulas são
// recriadas com is_completed), e a cópia antiga deixava todas as aulas sem o "concluída".
const lessons = computed(() => props.node.lessons || [])
const loadingLessons = ref(false)
const lessonsError = ref(null)

// Aulas cuja miniatura não carregou: voltam ao ícone
const thumbnailErrors = ref(new Set())
const onThumbnailError = (lessonId) => {
  thumbnailErrors.value = new Set(thumbnailErrors.value).add(lessonId)
}

const rowClass = computed(() =>
  props.readonly
    ? 'w-full flex items-center gap-4 p-4 text-left cursor-default'
    : 'w-full flex items-center gap-4 p-4 hover:bg-zinc-50 dark:hover:bg-zinc-600/50 transition-colors text-left group',
)

const lessonsCount = computed(() => lessons.value.length)

// Módulo completo: o backend pode mandar o flag; senão, todas as aulas (e há pelo menos uma) concluídas.
const isNodeCompleted = computed(
  () =>
    props.node.is_completed === true ||
    (lessons.value.length > 0 && lessons.value.every((lesson) => lesson.is_completed)),
)

const toggleNode = () => {
  isOpen.value = !isOpen.value
}

const handleLessonClick = (lesson) => {
  emit('lesson-click', lesson)

  if (props.courseId) {
    router.push({ name: 'lesson-details', params: { courseId: props.courseId, lessonId: lesson.id } })
  }
}

const handleExamClick = () => {
  emit('exam-click', props.node)
}

const enter = (element) => {
  element.style.height = '0'
}

const afterEnter = (element) => {
  element.style.height = 'auto'
}

const leave = (element) => {
  element.style.height = element.scrollHeight + 'px'

  element.offsetHeight
  element.style.height = '0'
}
</script>

<style scoped>
.accordion-enter-active,
.accordion-leave-active {
  transition: height 0.3s ease;
  overflow: hidden;
}

.accordion-enter-from,
.accordion-leave-to {
  height: 0;
}
</style>
