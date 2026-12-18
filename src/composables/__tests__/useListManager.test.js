import { describe, it, expect, vi, beforeEach } from 'vitest'
import { useListManager } from '@/composables/useListManager'

// window.scrollTo não existe em jsdom
vi.stubGlobal('scrollTo', vi.fn())

describe('useListManager', () => {
  const initialFilters = { name: '', sortOrder: '', dateRange: null }

  let manager

  beforeEach(() => {
    manager = useListManager(initialFilters, { defaultViewMode: 'table' })
  })

  // ─── Estado inicial ───────────────────────────────────────────────────────
  it('inicia com items vazio, não carregando e sem erro', () => {
    expect(manager.items.value).toEqual([])
    expect(manager.isLoading.value).toBe(false)
    expect(manager.error.value).toBe('')
  })

  it('inicia viewMode com o valor passado em options', () => {
    expect(manager.viewMode.value).toBe('table')
  })

  it('inicia com o defaultViewMode "cards" quando não informado', () => {
    const { viewMode } = useListManager(initialFilters)
    expect(viewMode.value).toBe('cards')
  })

  it('inicia filters como cópia de initialFilters', () => {
    expect(manager.filters.value).toEqual(initialFilters)
  })

  it('inicia pagination com zeros e página 1', () => {
    expect(manager.pagination.value.currentPage).toBe(1)
    expect(manager.pagination.value.total).toBe(0)
  })

  // ─── hasActiveFilters ─────────────────────────────────────────────────────
  it('hasActiveFilters é false quando filters igual a initialFilters', () => {
    expect(manager.hasActiveFilters.value).toBe(false)
  })

  it('hasActiveFilters é true quando algum filtro muda', () => {
    manager.filters.value.name = 'teste'
    expect(manager.hasActiveFilters.value).toBe(true)
  })

  // ─── setPaginationFromMeta ────────────────────────────────────────────────
  it('setPaginationFromMeta normaliza meta do Laravel', () => {
    manager.setPaginationFromMeta({
      current_page: 2,
      last_page: 5,
      total: 50,
      from: 13,
      to: 24,
    })
    expect(manager.pagination.value.currentPage).toBe(2)
    expect(manager.pagination.value.totalPages).toBe(5)
    expect(manager.pagination.value.total).toBe(50)
  })

  it('setPaginationFromMeta usa defaults para campos ausentes', () => {
    manager.setPaginationFromMeta({})
    expect(manager.pagination.value.currentPage).toBe(1)
    expect(manager.pagination.value.totalPages).toBe(1)
    expect(manager.pagination.value.total).toBe(0)
  })

  // ─── clearFilters ─────────────────────────────────────────────────────────
  it('clearFilters restaura filters para o estado inicial', () => {
    manager.filters.value.name = 'abc'
    manager.clearFilters()
    expect(manager.filters.value).toEqual(initialFilters)
  })

  it('clearFilters chama o callback onClear quando fornecido', () => {
    const onClear = vi.fn()
    manager.clearFilters(onClear)
    expect(onClear).toHaveBeenCalledOnce()
  })

  it('clearFilters não lança erro sem callback', () => {
    expect(() => manager.clearFilters()).not.toThrow()
  })

  // ─── debouncedSearch ──────────────────────────────────────────────────────
  it('debouncedSearch executa callback após o delay padrão', async () => {
    vi.useFakeTimers()
    const cb = vi.fn()
    manager.debouncedSearch(cb)
    expect(cb).not.toHaveBeenCalled()
    vi.advanceTimersByTime(500)
    expect(cb).toHaveBeenCalledOnce()
    vi.useRealTimers()
  })

  it('debouncedSearch cancela chamada anterior quando chamada novamente', async () => {
    vi.useFakeTimers()
    const cb = vi.fn()
    manager.debouncedSearch(cb)
    vi.advanceTimersByTime(200)
    manager.debouncedSearch(cb)
    vi.advanceTimersByTime(500)
    expect(cb).toHaveBeenCalledOnce()
    vi.useRealTimers()
  })

  // ─── handlePageChange ─────────────────────────────────────────────────────
  it('handlePageChange chama fetchFn com a página e rola para o topo', () => {
    const fetchFn = vi.fn()
    manager.handlePageChange(3, fetchFn)
    expect(fetchFn).toHaveBeenCalledWith(3)
    expect(window.scrollTo).toHaveBeenCalledWith({ top: 0, behavior: 'smooth' })
  })

  // ─── openModal / closeModal ───────────────────────────────────────────────
  it('openModal define selectedItem e abre o modal', () => {
    const item = { id: 1, name: 'Foo' }
    manager.openModal(item)
    expect(manager.isModalOpen.value).toBe(true)
    expect(manager.selectedItem.value).toEqual(item)
  })

  it('openModal sem argumento define selectedItem como null', () => {
    manager.openModal()
    expect(manager.selectedItem.value).toBeNull()
  })

  it('closeModal fecha o modal e limpa selectedItem', () => {
    manager.openModal({ id: 1 })
    manager.closeModal()
    expect(manager.isModalOpen.value).toBe(false)
    expect(manager.selectedItem.value).toBeNull()
  })

  // ─── confirmDelete / cancelDelete ─────────────────────────────────────────
  it('confirmDelete define itemToDelete e exibe modal de exclusão', () => {
    const item = { id: 99 }
    manager.confirmDelete(item)
    expect(manager.showDeleteModal.value).toBe(true)
    expect(manager.itemToDelete.value).toEqual(item)
  })

  it('cancelDelete fecha o modal de exclusão e limpa itemToDelete', () => {
    manager.confirmDelete({ id: 99 })
    manager.cancelDelete()
    expect(manager.showDeleteModal.value).toBe(false)
    expect(manager.itemToDelete.value).toBeNull()
  })
})
