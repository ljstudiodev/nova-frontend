import { defineStore } from 'pinia'
import { ref } from 'vue'

export const useSidebarStore = defineStore('sidebar', () => {
  const isExpanded = ref(false)
  const isPinned = ref(false)

  function expand() {
    isExpanded.value = true
  }

  function collapse() {
    isExpanded.value = false
  }

  function togglePin() {
    isPinned.value = !isPinned.value
    if (isPinned.value) {
      isExpanded.value = true
    }
  }

  return {
    isExpanded,
    isPinned,
    expand,
    collapse,
    togglePin,
  }
})
