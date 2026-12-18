import { describe, it, expect, vi, beforeEach } from 'vitest'
import { ref } from 'vue'

vi.mock('vue-i18n', () => ({
  useI18n: vi.fn(),
}))

import { useI18n } from 'vue-i18n'
import { useLanguage } from '@/composables/useLanguage'

function setup(localeCode = 'pt') {
  const locale = ref(localeCode)
  useI18n.mockReturnValue({ locale })
  return { locale, ...useLanguage() }
}

beforeEach(() => {
  vi.clearAllMocks()
  localStorage.clear()
  document.documentElement.removeAttribute('lang')
})

describe('useLanguage', () => {
  // ─── languages list ────────────────────────────────────────────────────────

  it('expõe as três linguagens disponíveis', () => {
    const { languages } = setup()
    expect(languages).toHaveLength(3)
    const codes = languages.map((l) => l.code)
    expect(codes).toContain('pt')
    expect(codes).toContain('en')
    expect(codes).toContain('es')
  })

  // ─── currentLanguage computed ─────────────────────────────────────────────

  it('currentLanguage retorna o idioma correspondente ao locale atual', () => {
    const { currentLanguage } = setup('pt')
    expect(currentLanguage.value.code).toBe('pt')
    expect(currentLanguage.value.label).toBe('Português')
  })

  it('currentLanguage retorna inglês quando locale é "en"', () => {
    const { currentLanguage } = setup('en')
    expect(currentLanguage.value.code).toBe('en')
  })

  it('currentLanguage retorna espanhol quando locale é "es"', () => {
    const { currentLanguage } = setup('es')
    expect(currentLanguage.value.code).toBe('es')
  })

  it('currentLanguage faz fallback para pt quando locale é desconhecido', () => {
    const { currentLanguage } = setup('fr')
    expect(currentLanguage.value.code).toBe('pt')
  })

  // ─── setLanguage ──────────────────────────────────────────────────────────

  it('setLanguage atualiza locale', () => {
    const { locale, setLanguage } = setup('pt')
    setLanguage('en')
    expect(locale.value).toBe('en')
  })

  it('setLanguage persiste no localStorage', () => {
    const { setLanguage } = setup('pt')
    setLanguage('es')
    expect(localStorage.getItem('locale')).toBe('es')
  })

  it('setLanguage define o atributo lang no documentElement', () => {
    const { setLanguage } = setup('pt')
    setLanguage('en')
    expect(document.documentElement.getAttribute('lang')).toBe('en')
  })

  it('setLanguage atualiza currentLanguage reativamente', () => {
    const { setLanguage, currentLanguage } = setup('pt')
    setLanguage('en')
    expect(currentLanguage.value.code).toBe('en')
  })
})
