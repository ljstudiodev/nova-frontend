import { describe, it, expect, beforeEach } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'
import { useUploadStore } from '@/stores/upload.store'

const make = (overrides = {}) => ({
  id: 'u1',
  lessonId: 1,
  lessonName: 'Aula',
  kind: 'video',
  fileName: 'a.mp4',
  size: 1000,
  ...overrides,
})

beforeEach(() => setActivePinia(createPinia()))

describe('useUploadStore — add / getItem', () => {
  it('adiciona com valores iniciais de um envio na fila', () => {
    const store = useUploadStore()
    store.add(make())
    expect(store.getItem('u1')).toMatchObject({
      status: 'queued',
      progress: 0,
      speed: 0,
      etaSeconds: null,
      error: null,
    })
  })

  it('getItem devolve undefined para id desconhecido', () => {
    expect(useUploadStore().getItem('x')).toBeUndefined()
  })
})

describe('useUploadStore — update / remove', () => {
  it('update mescla campos do item', () => {
    const store = useUploadStore()
    store.add(make())
    store.update('u1', { status: 'uploading', progress: 40 })
    expect(store.getItem('u1')).toMatchObject({ status: 'uploading', progress: 40 })
  })

  it('update em id inexistente não faz nada', () => {
    const store = useUploadStore()
    expect(() => store.update('x', { progress: 1 })).not.toThrow()
  })

  it('remove tira só o item indicado', () => {
    const store = useUploadStore()
    store.add(make())
    store.add(make({ id: 'u2' }))
    store.remove('u1')
    expect(store.items.map((i) => i.id)).toEqual(['u2'])
  })
})

describe('useUploadStore — getByLesson', () => {
  it('filtra por aula', () => {
    const store = useUploadStore()
    store.add(make())
    store.add(make({ id: 'u2', lessonId: 2 }))
    store.add(make({ id: 'u3', lessonId: 1 }))
    expect(store.getByLesson(1).map((i) => i.id)).toEqual(['u1', 'u3'])
  })
})

describe('useUploadStore — pendentes e progresso geral', () => {
  it('só queued e uploading contam como pendentes', () => {
    const store = useUploadStore()
    store.add(make({ id: 'a' }))
    store.add(make({ id: 'b' }))
    store.add(make({ id: 'c' }))
    store.add(make({ id: 'd' }))
    store.update('b', { status: 'uploading' })
    store.update('c', { status: 'processing' })
    store.update('d', { status: 'done' })
    expect(store.pendingUploads.map((i) => i.id)).toEqual(['a', 'b'])
    expect(store.hasPendingUploads).toBe(true)
  })

  it('sem pendentes: hasPendingUploads false e progresso 0', () => {
    const store = useUploadStore()
    expect(store.hasPendingUploads).toBe(false)
    expect(store.overallProgress).toBe(0)
  })

  it('progresso geral é ponderado pelo tamanho', () => {
    const store = useUploadStore()
    store.add(make({ id: 'a', size: 100 }))
    store.add(make({ id: 'b', size: 300 }))
    store.update('a', { status: 'uploading', progress: 100 }) // 100 B
    store.update('b', { status: 'uploading', progress: 0 }) //   0 B
    expect(store.overallProgress).toBe(25) // 100 de 400
  })
})

describe('useUploadStore — setReadyLesson', () => {
  it('guarda a última aula pronta', () => {
    const store = useUploadStore()
    expect(store.lastReadyLesson).toBeNull()
    store.setReadyLesson({ id: 7 })
    expect(store.lastReadyLesson).toEqual({ id: 7 })
  })
})
