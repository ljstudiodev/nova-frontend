import { nextTick } from 'vue'
import { useDarkMode } from '@/composables/useDarkMode'

// useDarkMode mantém estado no nível do módulo, então cada teste
// lida com o estado corrente e verifica comportamento relativo.

describe('useDarkMode', () => {
  afterEach(() => {
    localStorage.clear()
    document.documentElement.classList.remove('dark')
  })

  it('toggle alterna o valor de isDark', () => {
    const { isDark, toggle } = useDarkMode()
    const before = isDark.value
    toggle()
    expect(isDark.value).toBe(!before)
    // restaura
    toggle()
  })

  it('quando isDark é true, adiciona classe "dark" no html', async () => {
    const { isDark, toggle } = useDarkMode()

    if (!isDark.value) toggle()
    await nextTick()

    expect(document.documentElement.classList.contains('dark')).toBe(true)
  })

  it('quando isDark é false, remove classe "dark" do html', async () => {
    const { isDark, toggle } = useDarkMode()

    if (isDark.value) toggle()
    await nextTick()

    expect(document.documentElement.classList.contains('dark')).toBe(false)
  })

  it('persiste "dark" no localStorage quando ativado', async () => {
    const { isDark, toggle } = useDarkMode()

    if (!isDark.value) toggle()
    await nextTick()

    expect(localStorage.getItem('theme')).toBe('dark')
  })

  it('persiste "light" no localStorage quando desativado', async () => {
    const { isDark, toggle } = useDarkMode()

    if (isDark.value) toggle()
    await nextTick()

    expect(localStorage.getItem('theme')).toBe('light')
  })
})
