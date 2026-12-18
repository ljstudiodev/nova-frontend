import { describe, it, expect, beforeEach } from 'vitest'
import { ref } from 'vue'
import { setActivePinia, createPinia } from 'pinia'
import { useUploadStore } from '@/stores/upload.store'
import { useLessonUploadStatus } from '@/composables/useLessonUploadStatus'

let store
beforeEach(() => {
  setActivePinia(createPinia())
  store = useUploadStore()
})

const add = (id, lessonId, status, progress = 0) => {
  store.add({ id, lessonId, lessonName: 'A', kind: 'video', fileName: `${id}.mp4`, size: 100 })
  store.update(id, { status, progress })
}

describe('useLessonUploadStatus', () => {
  it('null quando a aula não tem envio', () => {
    expect(useLessonUploadStatus(ref({ id: 1 })).upload.value).toBeNull()
  })

  it('null sem aula/id', () => {
    expect(useLessonUploadStatus(ref(null)).upload.value).toBeNull()
  })

  it('envio em andamento mostra o percentual', () => {
    add('a', 1, 'uploading', 45)
    expect(useLessonUploadStatus(ref({ id: 1 })).upload.value).toEqual({
      status: 'uploading',
      progress: 45,
      label: 'Enviando 45%',
    })
  })

  it('rótulos de fila, processamento e erro', () => {
    add('a', 1, 'queued')
    expect(useLessonUploadStatus({ id: 1 }).upload.value.label).toBe('Na fila')
    store.update('a', { status: 'processing' })
    expect(useLessonUploadStatus({ id: 1 }).upload.value.label).toBe('Processando…')
    store.update('a', { status: 'error' })
    expect(useLessonUploadStatus({ id: 1 }).upload.value.label).toBe('Falha no envio')
  })

  it('concluído e cancelado não aparecem', () => {
    add('a', 1, 'done')
    add('b', 1, 'cancelled')
    expect(useLessonUploadStatus(ref({ id: 1 })).upload.value).toBeNull()
  })

  it('com vários envios, prioriza erro > enviando > fila > processando', () => {
    add('a', 1, 'processing')
    add('b', 1, 'queued')
    add('c', 1, 'uploading', 10)
    const { upload } = useLessonUploadStatus(ref({ id: 1 }))
    expect(upload.value.status).toBe('uploading')
    add('d', 1, 'error')
    expect(upload.value.status).toBe('error')
  })

  it('ignora envios de outras aulas', () => {
    add('a', 2, 'uploading', 50)
    expect(useLessonUploadStatus(ref({ id: 1 })).upload.value).toBeNull()
  })
})
