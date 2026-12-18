import { ref } from 'vue'

export function useDragAndDrop(items, updateCallback) {
  const isDragging = ref(false)

  const onDragStart = () => {
    isDragging.value = true
  }

  const onDragEnd = async (event) => {
    isDragging.value = false

    const { oldIndex, newIndex } = event

    if (oldIndex === newIndex) {
      return
    }

    const itemsCopy = [...items.value]
    const [movedItem] = itemsCopy.splice(oldIndex, 1)
    itemsCopy.splice(newIndex, 0, movedItem)

    const updates = []
    itemsCopy.forEach((item, index) => {
      const newOrder = index + 1
      if (item.order !== newOrder) {
        updates.push({ id: item.id, order: newOrder })
      }
      item.order = newOrder
    })

    items.value = itemsCopy

    try {
      await Promise.all(updates.map(({ id, order }) => updateCallback(id, order)))
    } catch {
      // order update failed — UI already reflects reorder optimistically
    }
  }

  return {
    isDragging,
    onDragStart,
    onDragEnd,
  }
}
