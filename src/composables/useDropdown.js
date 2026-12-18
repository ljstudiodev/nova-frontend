import { ref, onMounted, onBeforeUnmount } from 'vue'

/**
 * Composable para gerenciar estado e comportamento de dropdowns
 * Segue as melhores práticas do Vue 3 Composition API
 */
export function useDropdown() {
  const isOpen = ref(false)
  const triggerRef = ref(null)
  const dropdownRef = ref(null)

  /**
   * Alterna o estado do dropdown
   */
  const toggle = () => {
    isOpen.value = !isOpen.value
  }

  /**
   * Abre o dropdown
   */
  const open = () => {
    isOpen.value = true
  }

  /**
   * Fecha o dropdown
   */
  const close = () => {
    isOpen.value = false
  }

  /**
   * Fecha o dropdown ao clicar fora dele
   */
  const handleClickOutside = (event) => {
    if (!triggerRef.value || !dropdownRef.value) return

    const clickedTrigger = triggerRef.value.contains(event.target)
    const clickedDropdown = dropdownRef.value.contains(event.target)

    if (!clickedTrigger && !clickedDropdown && isOpen.value) {
      close()
    }
  }

  /**
   * Fecha o dropdown ao pressionar ESC
   */
  const handleEscape = (event) => {
    if (event.key === 'Escape' && isOpen.value) {
      close()
    }
  }

  onMounted(() => {
    document.addEventListener('click', handleClickOutside, true)
    document.addEventListener('keydown', handleEscape)
  })

  onBeforeUnmount(() => {
    document.removeEventListener('click', handleClickOutside, true)
    document.removeEventListener('keydown', handleEscape)
  })

  return {
    isOpen,
    triggerRef,
    dropdownRef,
    toggle,
    open,
    close,
  }
}
