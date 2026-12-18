import { ref, watch, onMounted, onBeforeUnmount, nextTick } from 'vue'

/**
 * useSelectSearch — manages the searchable teleported dropdown behaviour used
 * by FormSelect: open/close state, viewport-aware positioning, search query,
 * click-outside and scroll/resize repositioning.
 *
 * @param {Object} options
 * @param {Function} options.getLabel    (option) → string: returns the display
 *                                        label for an option (used to filter).
 * @param {boolean}  options.searchable  Whether the dropdown has a search input.
 * @param {Function} [options.onSelect]  Called after an option is selected.
 */
export function useSelectSearch({ getLabel = (o) => String(o), searchable = false, onSelect } = {}) {
  // ─── State ────────────────────────────────────────────────────────────────
  const isOpen = ref(false)
  const searchQuery = ref('')
  const dropdownStyle = ref({})

  // ─── Template refs ────────────────────────────────────────────────────────
  const dropdownRef = ref(null)      // trigger button container
  const buttonRef = ref(null)        // positioning anchor
  const teleportedRef = ref(null)    // teleported dropdown container
  const searchInputRef = ref(null)   // search input inside dropdown

  // ─── Positioning ─────────────────────────────────────────────────────────
  const updateDropdownPosition = () => {
    if (!buttonRef.value) return
    const rect = buttonRef.value.getBoundingClientRect()
    const spaceBelow = window.innerHeight - rect.bottom
    const spaceAbove = rect.top
    const estimated = Math.min(300, window.innerHeight * 0.4)
    const openUpward = spaceBelow < estimated && spaceAbove > spaceBelow

    dropdownStyle.value = {
      top: openUpward ? `${rect.top - 8}px` : `${rect.bottom + 8}px`,
      left: `${rect.left}px`,
      width: `${rect.width}px`,
      transformOrigin: openUpward ? 'bottom center' : 'top center',
      ...(openUpward ? { transform: 'translateY(-100%)' } : {}),
    }
  }

  // ─── Open / Close ─────────────────────────────────────────────────────────
  const openDropdown = () => {
    updateDropdownPosition()
    isOpen.value = true
    if (searchable) {
      nextTick(() => searchInputRef.value?.focus())
    }
  }

  const closeDropdown = () => {
    isOpen.value = false
    searchQuery.value = ''
  }

  const toggleDropdown = (disabled = false) => {
    if (disabled) return
    isOpen.value ? closeDropdown() : openDropdown()
  }

  // ─── Click outside ────────────────────────────────────────────────────────
  const handleClickOutside = (event) => {
    const insideButton   = dropdownRef.value?.contains(event.target)
    const insideDropdown = teleportedRef.value?.contains(event.target)
    if (!insideButton && !insideDropdown) {
      closeDropdown()
    }
  }

  // ─── Scroll / Resize repositioning ───────────────────────────────────────
  const onScrollOrResize = () => {
    if (isOpen.value) updateDropdownPosition()
  }

  watch(isOpen, (open) => {
    if (open) {
      window.addEventListener('scroll', onScrollOrResize, true)
      window.addEventListener('resize', onScrollOrResize)
    } else {
      window.removeEventListener('scroll', onScrollOrResize, true)
      window.removeEventListener('resize', onScrollOrResize)
    }
  })

  onMounted(() => document.addEventListener('click', handleClickOutside))
  onBeforeUnmount(() => {
    document.removeEventListener('click', handleClickOutside)
    window.removeEventListener('scroll', onScrollOrResize, true)
    window.removeEventListener('resize', onScrollOrResize)
  })

  // ─── Search filter helper ─────────────────────────────────────────────────
  /**
   * Returns a filtered version of `options` that match `searchQuery`.
   * When the query is empty, all options are returned unchanged.
   */
  const filterOptions = (options) => {
    if (!searchQuery.value) return options
    const query = searchQuery.value.toLowerCase()
    return options.filter((opt) => getLabel(opt).toLowerCase().includes(query))
  }

  return {
    isOpen,
    searchQuery,
    dropdownStyle,
    dropdownRef,
    buttonRef,
    teleportedRef,
    searchInputRef,
    openDropdown,
    closeDropdown,
    toggleDropdown,
    filterOptions,
    updateDropdownPosition,
  }
}
