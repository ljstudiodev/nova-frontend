import { computed, unref } from 'vue'
import { useUploadStore } from '@/stores/upload.store'

const LABELS = {
  error: 'Falha no envio',
  uploading: 'Enviando',
  queued: 'Na fila',
  processing: 'Processando…',
}
// O que mostrar quando uma aula tem vários envios (ex.: vários anexos).
const PRIORITY = ['error', 'uploading', 'queued', 'processing']

/**
 * useLessonUploadStatus — estado do envio em andamento de uma aula, para o card
 * da lista mostrar "Enviando 45%" / "Processando…" em vez de parecer vazia.
 * Devolve `null` quando não há envio ativo (concluídos e cancelados somem).
 *
 * @param {import('vue').Ref<{ id: number }>|{ id: number }} lessonRef
 */
export function useLessonUploadStatus(lessonRef) {
  const store = useUploadStore()

  const upload = computed(() => {
    const lessonId = unref(lessonRef)?.id
    if (lessonId == null) return null
    const mine = store.getByLesson(lessonId)
    for (const status of PRIORITY) {
      const item = mine.find((i) => i.status === status)
      if (item) {
        return {
          status,
          progress: item.progress,
          label: status === 'uploading' ? `${LABELS[status]} ${item.progress}%` : LABELS[status],
        }
      }
    }
    return null
  })

  return { upload }
}
