import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { useDropdown } from '@/composables/useDropdown'

// Runs a composable inside a real Vue component context so
// onMounted/onBeforeUnmount lifecycle hooks fire correctly.
function withSetup(composable) {
  let result
  const app = mount({
    setup() {
      result = composable()
      return () => null
    },
  })
  return { result, app }
}

describe('useDropdown', () => {
  // ─── Estado inicial ────────────────────────────────────────────────────────

  it('inicia fechado', () => {
    const { result } = withSetup(useDropdown)
    expect(result.isOpen.value).toBe(false)
  })

  it('triggerRef e dropdownRef iniciam null', () => {
    const { result } = withSetup(useDropdown)
    expect(result.triggerRef.value).toBeNull()
    expect(result.dropdownRef.value).toBeNull()
  })

  // ─── open / close / toggle ────────────────────────────────────────────────

  it('open define isOpen como true', () => {
    const { result } = withSetup(useDropdown)
    result.open()
    expect(result.isOpen.value).toBe(true)
  })

  it('close define isOpen como false', () => {
    const { result } = withSetup(useDropdown)
    result.open()
    result.close()
    expect(result.isOpen.value).toBe(false)
  })

  it('toggle abre quando fechado', () => {
    const { result } = withSetup(useDropdown)
    result.toggle()
    expect(result.isOpen.value).toBe(true)
  })

  it('toggle fecha quando aberto', () => {
    const { result } = withSetup(useDropdown)
    result.open()
    result.toggle()
    expect(result.isOpen.value).toBe(false)
  })

  // ─── handleEscape ─────────────────────────────────────────────────────────

  it('fecha ao pressionar ESC quando aberto', () => {
    const { result } = withSetup(useDropdown)
    result.open()
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    expect(result.isOpen.value).toBe(false)
  })

  it('não fecha ao pressionar outra tecla', () => {
    const { result } = withSetup(useDropdown)
    result.open()
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }))
    expect(result.isOpen.value).toBe(true)
  })

  it('ESC com dropdown fechado não lança erro', () => {
    const { result } = withSetup(useDropdown)
    expect(() => {
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    }).not.toThrow()
    expect(result.isOpen.value).toBe(false)
  })

  // ─── handleClickOutside ───────────────────────────────────────────────────

  it('fecha ao clicar fora do trigger e do dropdown', () => {
    const { result } = withSetup(useDropdown)
    result.open()

    const trigger = document.createElement('button')
    const menu = document.createElement('ul')
    const outside = document.createElement('div')
    document.body.appendChild(trigger)
    document.body.appendChild(menu)
    document.body.appendChild(outside)

    result.triggerRef.value = trigger
    result.dropdownRef.value = menu

    outside.dispatchEvent(new MouseEvent('click', { bubbles: true }))

    expect(result.isOpen.value).toBe(false)

    trigger.remove()
    menu.remove()
    outside.remove()
  })

  it('não fecha ao clicar dentro do trigger', () => {
    const { result } = withSetup(useDropdown)
    result.open()

    const trigger = document.createElement('button')
    const menu = document.createElement('ul')
    document.body.appendChild(trigger)
    document.body.appendChild(menu)

    result.triggerRef.value = trigger
    result.dropdownRef.value = menu

    trigger.dispatchEvent(new MouseEvent('click', { bubbles: true }))

    expect(result.isOpen.value).toBe(true)

    trigger.remove()
    menu.remove()
  })
})
