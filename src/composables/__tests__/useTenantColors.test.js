import { describe, it, expect, vi, beforeEach } from 'vitest'
import { ref } from 'vue'

vi.mock('@/stores/tenant.store', () => ({
  useTenantStore: vi.fn(),
}))
vi.mock('@/composables/useDarkMode', () => ({
  useDarkMode: vi.fn(),
}))

import { useTenantStore } from '@/stores/tenant.store'
import { useDarkMode } from '@/composables/useDarkMode'
import { useTenantColors } from '@/composables/useTenantColors'

function setupMocks({ dominantColor = '#3B82F6', secondaryColor = '#10B981', dark = false } = {}) {
  useTenantStore.mockReturnValue({
    dominantColor,
    secondaryColor,
  })
  useDarkMode.mockReturnValue({ isDark: ref(dark) })
}

beforeEach(() => vi.clearAllMocks())

describe('useTenantColors', () => {
  // ─── darkenColor ──────────────────────────────────────────────────────────

  describe('darkenColor', () => {
    it('escurece uma cor em 20%', () => {
      setupMocks()
      const { darkenColor } = useTenantColors()
      // #ffffff = rgb(255,255,255) → 20% darker = rgb(204,204,204) = #cccccc
      expect(darkenColor('#ffffff', 20)).toBe('#cccccc')
    })

    it('retorna #000000 para cor null/undefined', () => {
      setupMocks()
      const { darkenColor } = useTenantColors()
      expect(darkenColor(null)).toBe('#000000')
      expect(darkenColor(undefined)).toBe('#000000')
    })

    it('escurece preto — continua preto', () => {
      setupMocks()
      const { darkenColor } = useTenantColors()
      expect(darkenColor('#000000', 20)).toBe('#000000')
    })

    it('escurece sem # no hex', () => {
      setupMocks()
      const { darkenColor } = useTenantColors()
      // Same result with or without leading #
      expect(darkenColor('ffffff', 20)).toBe('#cccccc')
    })
  })

  // ─── lightenColor ─────────────────────────────────────────────────────────

  describe('lightenColor', () => {
    it('clareia uma cor em 20%', () => {
      setupMocks()
      const { lightenColor } = useTenantColors()
      // #000000 = rgb(0,0,0) → 20% lighter = rgb(51,51,51) = #333333
      expect(lightenColor('#000000', 20)).toBe('#333333')
    })

    it('retorna #FFFFFF para cor null/undefined', () => {
      setupMocks()
      const { lightenColor } = useTenantColors()
      expect(lightenColor(null)).toBe('#FFFFFF')
      expect(lightenColor(undefined)).toBe('#FFFFFF')
    })

    it('clareia branco — continua branco', () => {
      setupMocks()
      const { lightenColor } = useTenantColors()
      expect(lightenColor('#ffffff', 20)).toBe('#ffffff')
    })
  })

  // ─── primaryColor computed ────────────────────────────────────────────────

  it('primaryColor retorna dominantColor no modo light', () => {
    setupMocks({ dominantColor: '#3B82F6', dark: false })
    const { primaryColor } = useTenantColors()
    expect(primaryColor.value).toBe('#3B82F6')
  })

  it('primaryColor escurece dominantColor no dark mode', () => {
    setupMocks({ dominantColor: '#ffffff', dark: true })
    const { primaryColor, darkenColor } = useTenantColors()
    expect(primaryColor.value).toBe(darkenColor('#ffffff', 20))
  })

  // ─── secondaryColor computed ──────────────────────────────────────────────

  it('secondaryColor retorna secondaryColor do store no modo light', () => {
    setupMocks({ secondaryColor: '#10B981', dark: false })
    const { secondaryColor } = useTenantColors()
    expect(secondaryColor.value).toBe('#10B981')
  })

  it('secondaryColor escurece no dark mode', () => {
    setupMocks({ secondaryColor: '#ffffff', dark: true })
    const { secondaryColor, darkenColor } = useTenantColors()
    expect(secondaryColor.value).toBe(darkenColor('#ffffff', 20))
  })

  // ─── variações ────────────────────────────────────────────────────────────

  it('primaryLighter é 20% mais claro que primaryColor', () => {
    setupMocks({ dominantColor: '#000000', dark: false })
    const { primaryColor, primaryLighter, lightenColor } = useTenantColors()
    expect(primaryLighter.value).toBe(lightenColor(primaryColor.value, 20))
  })

  it('primaryDarker é 20% mais escuro que primaryColor', () => {
    setupMocks({ dominantColor: '#ffffff', dark: false })
    const { primaryColor, primaryDarker, darkenColor } = useTenantColors()
    expect(primaryDarker.value).toBe(darkenColor(primaryColor.value, 20))
  })

  it('secondaryLighter é 20% mais claro que secondaryColor', () => {
    setupMocks({ secondaryColor: '#000000', dark: false })
    const { secondaryColor, secondaryLighter, lightenColor } = useTenantColors()
    expect(secondaryLighter.value).toBe(lightenColor(secondaryColor.value, 20))
  })

  it('secondaryDarker é 20% mais escuro que secondaryColor', () => {
    setupMocks({ secondaryColor: '#ffffff', dark: false })
    const { secondaryColor, secondaryDarker, darkenColor } = useTenantColors()
    expect(secondaryDarker.value).toBe(darkenColor(secondaryColor.value, 20))
  })

  // ─── degradê dos banners da home ──────────────────────────────────────────

  describe('bannerGradient', () => {
    it('parte da cor primária do tenant e escurece em duas etapas', () => {
      setupMocks({ dominantColor: '#0c4394', dark: false })
      const { bannerGradient, darkenColor } = useTenantColors()
      expect(bannerGradient.value).toBe(
        `linear-gradient(135deg, #0c4394, ${darkenColor('#0c4394', 28)}, ${darkenColor('#0c4394', 45)})`,
      )
    })

    it('no tema escuro parte da cor primária já escurecida', () => {
      setupMocks({ dominantColor: '#0c4394', dark: true })
      const { bannerGradient, primaryColor } = useTenantColors()
      expect(bannerGradient.value.startsWith(`linear-gradient(135deg, ${primaryColor.value},`)).toBe(true)
    })

    it('muda com a cor do tenant', () => {
      setupMocks({ dominantColor: '#0c4394' })
      const blue = useTenantColors().bannerGradient.value
      setupMocks({ dominantColor: '#a00404' })
      const red = useTenantColors().bannerGradient.value
      expect(blue).not.toBe(red)
    })

    it('mantém o vermelho do Nova quando o tenant não tem cor (tema claro)', () => {
      setupMocks({ dominantColor: null, dark: false })
      expect(useTenantColors().bannerGradient.value).toBe(
        'linear-gradient(135deg, #dc2626, #991b1b, #7f1d1d)',
      )
    })

    it('mantém o vermelho do Nova quando o tenant não tem cor (tema escuro)', () => {
      setupMocks({ dominantColor: null, dark: true })
      expect(useTenantColors().bannerGradient.value).toBe(
        'linear-gradient(135deg, #b91c1c, #7f1d1d, #6b1616)',
      )
    })
  })

  // ─── cores dos slides (tenant + secundária) ───────────────────────────────

  describe('slideColors', () => {
    const hue = (hex) => {
      const r = parseInt(hex.slice(1, 3), 16) / 255
      const g = parseInt(hex.slice(3, 5), 16) / 255
      const b = parseInt(hex.slice(5, 7), 16) / 255
      const max = Math.max(r, g, b)
      const min = Math.min(r, g, b)
      if (max === min) return 0
      const d = max - min
      let h
      if (max === r) h = (g - b) / d + (g < b ? 6 : 0)
      else if (max === g) h = (b - r) / d + 2
      else h = (r - g) / d + 4
      return h * 60
    }
    const luminance = (hex) => {
      const ch = (i) => {
        const c = parseInt(hex.slice(i, i + 2), 16) / 255
        return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
      }
      return 0.2126 * ch(1) + 0.7152 * ch(3) + 0.0722 * ch(5)
    }
    const contrastWithWhite = (hex) => 1.05 / (luminance(hex) + 0.05)
    const hueDistance = (a, b) => Math.abs(((a - b + 540) % 360) - 180)

    it('devolve duas cores: a do tenant e a secundária dele', () => {
      setupMocks({ dominantColor: '#a00404', secondaryColor: '#fb241c', dark: false })
      const { slideColors } = useTenantColors()
      expect(slideColors.value).toHaveLength(2)
      expect(slideColors.value[0]).toBe('#a00404')
    })

    it('usa a cor secundária do tenant como ela é, quando já tem contraste suficiente', () => {
      setupMocks({ dominantColor: '#a00404', secondaryColor: '#fb241c', dark: false })
      expect(useTenantColors().slideColors.value[1]).toBe('#fb241c')
    })

    it('escurece a secundária só o necessário quando o texto branco não tem contraste', () => {
      setupMocks({ dominantColor: '#0c4394', secondaryColor: '#ffe600', dark: false })
      const second = useTenantColors().slideColors.value[1]
      expect(second).not.toBe('#ffe600')
      expect(contrastWithWhite(second)).toBeGreaterThanOrEqual(3)
      // continua amarelo, só mais escuro
      expect(hueDistance(hue(second), hue('#ffe600'))).toBeLessThan(6)
    })

    it('não escurece mais que o necessário (o contraste fica perto de 3)', () => {
      setupMocks({ dominantColor: '#0c4394', secondaryColor: '#ffe600', dark: false })
      expect(contrastWithWhite(useTenantColors().slideColors.value[1])).toBeLessThan(3.6)
    })

    it('sem cor secundária usa uma análoga, a 30° da cor do tenant', () => {
      setupMocks({ dominantColor: '#a00404', secondaryColor: null, dark: false })
      const [base, second] = useTenantColors().slideColors.value
      expect(second).not.toBe(base)
      expect(hueDistance(hue(second), hue(base) + 30)).toBeLessThan(4)
      expect(contrastWithWhite(second)).toBeGreaterThanOrEqual(3)
    })

    it('com a secundária igual à primária também usa a análoga', () => {
      setupMocks({ dominantColor: '#a00404', secondaryColor: '#A00404', dark: false })
      const [base, second] = useTenantColors().slideColors.value
      expect(second).not.toBe(base)
      expect(hueDistance(hue(second), hue(base) + 30)).toBeLessThan(4)
    })

    it('sem nenhuma cor no tenant parte do vermelho do Nova', () => {
      setupMocks({ dominantColor: null, secondaryColor: null, dark: false })
      const [base, second] = useTenantColors().slideColors.value
      expect(base).toBe('#dc2626')
      expect(hueDistance(hue(second), 30)).toBeLessThan(4)
    })

    it('no tema escuro as duas cores ficam 20% mais escuras', () => {
      setupMocks({ dominantColor: '#a00404', secondaryColor: '#fb241c', dark: false })
      const lightColors = useTenantColors().slideColors.value
      setupMocks({ dominantColor: '#a00404', secondaryColor: '#fb241c', dark: true })
      const dark = useTenantColors()
      expect(dark.slideColors.value).toEqual(lightColors.map((c) => dark.darkenColor(c, 20)))
    })

    it('muda quando a cor secundária do tenant muda', () => {
      setupMocks({ dominantColor: '#a00404', secondaryColor: '#fb241c' })
      const first = useTenantColors().slideColors.value
      setupMocks({ dominantColor: '#a00404', secondaryColor: '#049ce4' })
      expect(useTenantColors().slideColors.value).not.toEqual(first)
    })
  })

  describe('slideGradients', () => {
    it('gera um degradê por cor dos slides', () => {
      setupMocks({ dominantColor: '#0c4394', dark: false })
      expect(useTenantColors().slideGradients.value).toHaveLength(2)
    })

    it('o degradê da cor do tenant segue o estilo do banner (28% e 45% mais escuro)', () => {
      setupMocks({ dominantColor: '#0c4394', dark: false })
      const { slideColors, slideGradients, darkenColor } = useTenantColors()
      const c = slideColors.value[0]
      expect(slideGradients.value[0]).toBe(
        `linear-gradient(135deg, ${c}, ${darkenColor(c, 28)}, ${darkenColor(c, 45)})`,
      )
    })

    it('o degradê da segunda cor escurece menos (14% e 28%), para não virar marrom', () => {
      setupMocks({ dominantColor: '#0c4394', dark: false })
      const { slideColors, slideGradients, darkenColor } = useTenantColors()
      const c = slideColors.value[1]
      expect(slideGradients.value[1]).toBe(
        `linear-gradient(135deg, ${c}, ${darkenColor(c, 14)}, ${darkenColor(c, 28)})`,
      )
    })

    it('o primeiro degradê é o do banner', () => {
      setupMocks({ dominantColor: '#0c4394', dark: false })
      const { slideGradients, bannerGradient } = useTenantColors()
      expect(slideGradients.value[0]).toBe(bannerGradient.value)
    })
  })
})
