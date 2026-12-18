import { defineStore } from 'pinia'
import { ref, computed } from 'vue'

/**
 * Estado global da fila de uploads. Fica fora das telas para o envio continuar
 * enquanto o usuário navega pelo app. Só guarda dados serializáveis — o File e o
 * AbortController de cada envio vivem em `useUploadQueue`.
 *
 * status: 'queued' | 'uploading' | 'processing' | 'done' | 'error' | 'cancelled'
 *   - processing: arquivo já está no Azure; aguardando o webhook registrar no banco.
 */
const PENDING_STATUSES = ['queued', 'uploading']

export const useUploadStore = defineStore('upload', () => {
  const items = ref([])
  /** Última aula cujo arquivo terminou de ser registrado pelo backend (para atualizar listas abertas). */
  const lastReadyLesson = ref(null)

  /** Envios que ainda dependem desta aba (fechar a aba os interrompe). */
  const pendingUploads = computed(() => items.value.filter((i) => PENDING_STATUSES.includes(i.status)))
  const hasPendingUploads = computed(() => pendingUploads.value.length > 0)

  /** Progresso geral (0–100) dos envios pendentes, ponderado pelo tamanho. */
  const overallProgress = computed(() => {
    const total = pendingUploads.value.reduce((sum, i) => sum + i.size, 0)
    if (!total) return 0
    const sent = pendingUploads.value.reduce((sum, i) => sum + (i.progress / 100) * i.size, 0)
    return Math.round((sent / total) * 100)
  })

  const getItem = (id) => items.value.find((i) => i.id === id)
  const getByLesson = (lessonId) => items.value.filter((i) => i.lessonId === lessonId)

  function add(item) {
    items.value.push({
      status: 'queued',
      progress: 0,
      speed: 0,
      etaSeconds: null,
      error: null,
      ...item,
    })
  }

  function update(id, patch) {
    const item = getItem(id)
    if (item) Object.assign(item, patch)
  }

  function remove(id) {
    items.value = items.value.filter((i) => i.id !== id)
  }

  function setReadyLesson(lesson) {
    lastReadyLesson.value = lesson
  }

  return {
    items,
    lastReadyLesson,
    pendingUploads,
    hasPendingUploads,
    overallProgress,
    getItem,
    getByLesson,
    add,
    update,
    remove,
    setReadyLesson,
  }
})
