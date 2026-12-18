import { describe, it, expect, beforeEach, vi } from 'vitest'
import { useSelectSearch } from '@/composables/useSelectSearch'

beforeEach(() => {
  vi.stubGlobal('document', {
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  })
})

afterEach(() => vi.unstubAllGlobals())

function make(options = {}) {
  return useSelectSearch(options)
}

describe('useSelectSearch', () => {
  // ─── Estado inicial ────────────────────────────────────────────────────────

  it('inicia fechado com searchQuery vazio', () => {
    const s = make()
    expect(s.isOpen.value).toBe(false)
    expect(s.searchQuery.value).toBe('')
  })

  // ─── open / close / toggle ────────────────────────────────────────────────

  it('openDropdown abre o dropdown', () => {
    const s = make()
    s.openDropdown()
    expect(s.isOpen.value).toBe(true)
  })

  it('closeDropdown fecha e limpa searchQuery', () => {
    const s = make({ searchable: true })
    s.openDropdown()
    s.searchQuery.value = 'teste'
    s.closeDropdown()
    expect(s.isOpen.value).toBe(false)
    expect(s.searchQuery.value).toBe('')
  })

  it('toggleDropdown abre quando fechado', () => {
    const s = make()
    s.toggleDropdown()
    expect(s.isOpen.value).toBe(true)
  })

  it('toggleDropdown fecha quando aberto', () => {
    const s = make()
    s.openDropdown()
    s.toggleDropdown()
    expect(s.isOpen.value).toBe(false)
  })

  it('toggleDropdown não faz nada quando disabled=true', () => {
    const s = make()
    s.toggleDropdown(true)
    expect(s.isOpen.value).toBe(false)
  })

  // ─── filterOptions ─────────────────────────────────────────────────────────

  it('retorna todos os options quando searchQuery está vazio', () => {
    const s = make({ getLabel: (o) => o.name })
    const options = [{ name: 'Vue' }, { name: 'React' }, { name: 'Angular' }]
    expect(s.filterOptions(options)).toHaveLength(3)
  })

  it('filtra options pelo label (case-insensitive)', () => {
    const s = make({ getLabel: (o) => o.name })
    s.searchQuery.value = 'vue'
    const options = [{ name: 'Vue' }, { name: 'React' }, { name: 'VueRouter' }]
    const result = s.filterOptions(options)
    expect(result).toHaveLength(2)
    expect(result.map((o) => o.name)).toEqual(['Vue', 'VueRouter'])
  })

  it('filtra options com getLabel padrão (String)', () => {
    const s = make()
    s.searchQuery.value = 'foo'
    const options = ['foo', 'bar', 'foobar']
    expect(s.filterOptions(options)).toEqual(['foo', 'foobar'])
  })

  it('retorna array vazio quando nenhum option bate', () => {
    const s = make({ getLabel: (o) => o })
    s.searchQuery.value = 'xyz'
    expect(s.filterOptions(['foo', 'bar'])).toEqual([])
  })

  // ─── refs ─────────────────────────────────────────────────────────────────

  it('expõe os template refs necessários', () => {
    const s = make()
    expect(s.dropdownRef).toBeDefined()
    expect(s.buttonRef).toBeDefined()
    expect(s.teleportedRef).toBeDefined()
    expect(s.searchInputRef).toBeDefined()
  })

  // ─── updateDropdownPosition ───────────────────────────────────────────────

  it('openDropdown não lança erro quando buttonRef é null (updateDropdownPosition guarda null)', () => {
    vi.unstubAllGlobals()
    const s = make()
    s.buttonRef.value = null
    expect(() => s.openDropdown()).not.toThrow()
  })

  it('updateDropdownPosition preenche dropdownStyle quando buttonRef tem getBoundingClientRect', () => {
    vi.unstubAllGlobals()
    const s = make()
    s.buttonRef.value = {
      getBoundingClientRect: () => ({ top: 100, bottom: 140, left: 50, width: 200 }),
    }
    s.openDropdown()
    expect(s.dropdownStyle.value).toHaveProperty('left', '50px')
    expect(s.dropdownStyle.value).toHaveProperty('width', '200px')
  })

  // ─── scroll/resize listeners via watch ───────────────────────────────────

  it('watch(isOpen) adiciona listeners scroll/resize ao abrir', async () => {
    vi.unstubAllGlobals()
    const addSpy = vi.spyOn(window, 'addEventListener')
    const s = make()
    s.openDropdown()
    // watch é lazy por padrão, mas já muda isOpen.value = true via openDropdown
    // next tick garante que o watcher rodou
    await Promise.resolve()
    expect(addSpy).toHaveBeenCalledWith('scroll', expect.any(Function), true)
    addSpy.mockRestore()
  })

  it('watch(isOpen) remove listeners ao fechar', async () => {
    vi.unstubAllGlobals()
    const removeSpy = vi.spyOn(window, 'removeEventListener')
    const s = make()
    s.openDropdown()
    await Promise.resolve()
    s.closeDropdown()
    await Promise.resolve()
    expect(removeSpy).toHaveBeenCalledWith('scroll', expect.any(Function), true)
    removeSpy.mockRestore()
  })
})
