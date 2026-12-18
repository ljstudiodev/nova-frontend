import { describe, it, expect, vi, beforeEach } from 'vitest'
import { ref } from 'vue'
import { useDragAndDrop } from '@/composables/useDragAndDrop'

function makeItems(count = 3) {
  return ref(
    Array.from({ length: count }, (_, i) => ({ id: i + 1, order: i + 1 })),
  )
}

describe('useDragAndDrop', () => {
  let updateCallback

  beforeEach(() => {
    updateCallback = vi.fn().mockResolvedValue(undefined)
  })

  // ─── Estado inicial ────────────────────────────────────────────────────────

  it('inicia isDragging como false', () => {
    const { isDragging } = useDragAndDrop(makeItems(), updateCallback)
    expect(isDragging.value).toBe(false)
  })

  // ─── onDragStart ──────────────────────────────────────────────────────────

  it('onDragStart define isDragging como true', () => {
    const { isDragging, onDragStart } = useDragAndDrop(makeItems(), updateCallback)
    onDragStart()
    expect(isDragging.value).toBe(true)
  })

  // ─── onDragEnd — sem mudança ───────────────────────────────────────────────

  it('onDragEnd com oldIndex === newIndex não chama updateCallback', async () => {
    const items = makeItems()
    const { onDragEnd } = useDragAndDrop(items, updateCallback)
    await onDragEnd({ oldIndex: 1, newIndex: 1 })
    expect(updateCallback).not.toHaveBeenCalled()
  })

  it('onDragEnd define isDragging como false mesmo sem mudança', async () => {
    const items = makeItems()
    const { isDragging, onDragStart, onDragEnd } = useDragAndDrop(items, updateCallback)
    onDragStart()
    await onDragEnd({ oldIndex: 0, newIndex: 0 })
    expect(isDragging.value).toBe(false)
  })

  // ─── onDragEnd — reorder ───────────────────────────────────────────────────

  it('onDragEnd reordena os items no ref', async () => {
    const items = makeItems(3) // [1,2,3]
    const { onDragEnd } = useDragAndDrop(items, updateCallback)
    // Move item de index 0 para index 2
    await onDragEnd({ oldIndex: 0, newIndex: 2 })
    expect(items.value.map((i) => i.id)).toEqual([2, 3, 1])
  })

  it('onDragEnd atualiza o campo order de cada item', async () => {
    const items = makeItems(3)
    const { onDragEnd } = useDragAndDrop(items, updateCallback)
    await onDragEnd({ oldIndex: 0, newIndex: 2 })
    expect(items.value[0].order).toBe(1)
    expect(items.value[1].order).toBe(2)
    expect(items.value[2].order).toBe(3)
  })

  it('onDragEnd chama updateCallback para cada item com order alterada', async () => {
    const items = makeItems(3)
    const { onDragEnd } = useDragAndDrop(items, updateCallback)
    // Mover index 0 para index 2: item 1 fica no final → sua order muda de 1 para 3
    // itens 2 e 3 sobem uma posição → orders 1 e 2
    await onDragEnd({ oldIndex: 0, newIndex: 2 })
    expect(updateCallback).toHaveBeenCalledTimes(3)
  })

  it('onDragEnd não chama updateCallback para itens cuja order não mudou', async () => {
    // 4 items, mover o 1º para o 2º lugar → apenas itens 1 e 2 mudam de order
    const items = ref([
      { id: 1, order: 1 },
      { id: 2, order: 2 },
      { id: 3, order: 3 },
      { id: 4, order: 4 },
    ])
    const { onDragEnd } = useDragAndDrop(items, updateCallback)
    await onDragEnd({ oldIndex: 0, newIndex: 1 })
    // item 1: order 1→2 (changed), item 2: order 2→1 (changed), items 3,4: unchanged
    expect(updateCallback).toHaveBeenCalledTimes(2)
  })

  it('onDragEnd é resiliente a falha no updateCallback — não lança erro', async () => {
    updateCallback.mockRejectedValue(new Error('network error'))
    const items = makeItems(2)
    const { onDragEnd } = useDragAndDrop(items, updateCallback)
    await expect(onDragEnd({ oldIndex: 0, newIndex: 1 })).resolves.not.toThrow()
  })

  it('onDragEnd define isDragging como false após o drag', async () => {
    const items = makeItems()
    const { isDragging, onDragStart, onDragEnd } = useDragAndDrop(items, updateCallback)
    onDragStart()
    await onDragEnd({ oldIndex: 0, newIndex: 1 })
    expect(isDragging.value).toBe(false)
  })
})
