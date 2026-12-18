import { setActivePinia, createPinia } from 'pinia'
import { useSidebarStore } from '@/stores/sidebar.store'

describe('sidebar.store', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  it('inicia recolhida e sem pin', () => {
    const store = useSidebarStore()
    expect(store.isExpanded).toBe(false)
    expect(store.isPinned).toBe(false)
  })

  it('expand define isExpanded como true', () => {
    const store = useSidebarStore()
    store.expand()
    expect(store.isExpanded).toBe(true)
  })

  it('collapse define isExpanded como false', () => {
    const store = useSidebarStore()
    store.expand()
    store.collapse()
    expect(store.isExpanded).toBe(false)
  })

  it('togglePin ativa o pin e expande a sidebar', () => {
    const store = useSidebarStore()
    store.togglePin()
    expect(store.isPinned).toBe(true)
    expect(store.isExpanded).toBe(true)
  })

  it('togglePin chamado duas vezes desativa o pin', () => {
    const store = useSidebarStore()
    store.togglePin()
    store.togglePin()
    expect(store.isPinned).toBe(false)
  })

  it('collapse não desfaz o pin', () => {
    const store = useSidebarStore()
    store.togglePin()
    store.collapse()
    expect(store.isPinned).toBe(true)
    expect(store.isExpanded).toBe(false)
  })
})
