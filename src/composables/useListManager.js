import { ref, computed } from 'vue'

/**
 * useListManager — centralises the boilerplate shared by every admin list view:
 *   items, loading/error state, filters, pagination, debounced search,
 *   view-mode toggle, modal open/close, and delete-confirmation flow.
 *
 * @param {Object} initialFilters  Plain object with the default filter values.
 * @param {Object} options
 * @param {string} [options.defaultViewMode='cards']  Initial view mode.
 */
export function useListManager(initialFilters = {}, { defaultViewMode = 'cards' } = {}) {
  // ─── Core list state ─────────────────────────────────────────────────────
  const items = ref([])
  const isLoading = ref(false)
  const error = ref('')

  // ─── View mode ───────────────────────────────────────────────────────────
  const viewMode = ref(defaultViewMode)

  // ─── Filters ─────────────────────────────────────────────────────────────
  const filters = ref({ ...initialFilters })

  const hasActiveFilters = computed(() =>
    Object.keys(initialFilters).some((key) => filters.value[key] !== initialFilters[key]),
  )

  // ─── Server-side pagination ───────────────────────────────────────────────
  const pagination = ref({
    currentPage: 1,
    totalPages: 1,
    total: 0,
    from: 0,
    to: 0,
  })

  /**
   * Normalises a Laravel-style pagination meta object into the local shape.
   */
  const setPaginationFromMeta = (meta) => {
    pagination.value = {
      currentPage: meta.current_page || 1,
      totalPages: meta.last_page || 1,
      total: meta.total || 0,
      from: meta.from || 0,
      to: meta.to || 0,
    }
  }

  // ─── Debounced search ─────────────────────────────────────────────────────
  let _searchTimeout = null

  /**
   * Runs `callback` after `delay` ms, cancelling any pending call.
   */
  const debouncedSearch = (callback, delay = 500) => {
    if (_searchTimeout) clearTimeout(_searchTimeout)
    _searchTimeout = setTimeout(callback, delay)
  }

  // ─── Filter helpers ───────────────────────────────────────────────────────
  /**
   * Resets filters to their initial values and optionally calls `onClear`.
   */
  const clearFilters = (onClear) => {
    filters.value = { ...initialFilters }
    if (typeof onClear === 'function') onClear()
  }

  // ─── Pagination helper ────────────────────────────────────────────────────
  /**
   * Fetches a page and scrolls to the top of the window.
   * @param {number} page
   * @param {Function} fetchFn   Async function that accepts a page number.
   */
  const handlePageChange = (page, fetchFn) => {
    fetchFn(page)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  // ─── Modal (create / edit) ────────────────────────────────────────────────
  const isModalOpen = ref(false)
  const selectedItem = ref(null)

  const openModal = (item = null) => {
    selectedItem.value = item
    isModalOpen.value = true
  }

  const closeModal = () => {
    isModalOpen.value = false
    selectedItem.value = null
  }

  // ─── Delete confirmation ──────────────────────────────────────────────────
  const showDeleteModal = ref(false)
  const itemToDelete = ref(null)
  const isDeleting = ref(false)

  const confirmDelete = (item) => {
    itemToDelete.value = item
    showDeleteModal.value = true
  }

  const cancelDelete = () => {
    itemToDelete.value = null
    showDeleteModal.value = false
  }

  return {
    // state
    items,
    isLoading,
    error,
    viewMode,
    filters,
    pagination,
    hasActiveFilters,
    // modal
    isModalOpen,
    selectedItem,
    // delete
    showDeleteModal,
    itemToDelete,
    isDeleting,
    // methods
    setPaginationFromMeta,
    debouncedSearch,
    clearFilters,
    handlePageChange,
    openModal,
    closeModal,
    confirmDelete,
    cancelDelete,
  }
}
