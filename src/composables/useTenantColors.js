import { computed } from 'vue'
import { useTenantStore } from '@/stores/tenant.store'
import { useDarkMode } from '@/composables/useDarkMode'

// ─── Harmonia de cores (cor análoga) ───────────────────────────────────────────────

// Cor usada quando o tenant não tem cor cadastrada (o vermelho do Nova)
const DEFAULT_BRAND_COLOR = '#dc2626'
// Contraste mínimo (WCAG) do texto branco sobre a cor secundária do tenant (texto grande: 3:1)
const MIN_TENANT_CONTRAST = 3
// Sem cor secundária: quantos graus a cor do segundo slide fica da do tenant no círculo de cores (análoga)
const ANALOGOUS_HUE_SHIFT = 30
// Cores derivadas ficam vivas: saturação mínima alta (também evita uma derivada cinza de um tenant cinza)
const MIN_HARMONIC_SATURATION = 0.8
// Contraste mínimo (WCAG) do texto branco sobre as cores derivadas. Os textos dos slides são grandes
// (a partir de 24px), para os quais o WCAG pede 3:1; 3,1 deixa uma pequena margem
const MIN_CONTRAST_WITH_WHITE = 3.1
// Faixa de luminosidade (HSL) da cor derivada: parte da mais clara e desce só até o contraste servir
const MAX_HARMONIC_LIGHTNESS = 0.62
const MIN_HARMONIC_LIGHTNESS = 0.1

const rgbToHsl = ({ r, g, b }) => {
  const rn = r / 255
  const gn = g / 255
  const bn = b / 255
  const max = Math.max(rn, gn, bn)
  const min = Math.min(rn, gn, bn)
  const l = (max + min) / 2
  if (max === min) return { h: 0, s: 0, l }

  const d = max - min
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min)
  let h
  if (max === rn) h = (gn - bn) / d + (gn < bn ? 6 : 0)
  else if (max === gn) h = (bn - rn) / d + 2
  else h = (rn - gn) / d + 4
  return { h: h * 60, s, l }
}

const hslToRgb = ({ h, s, l }) => {
  const c = (1 - Math.abs(2 * l - 1)) * s
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1))
  const m = l - c / 2
  const [r, g, b] =
    h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x]
  return { r: (r + m) * 255, g: (g + m) * 255, b: (b + m) * 255 }
}

const relativeLuminance = ({ r, g, b }) => {
  const channel = (v) => {
    const c = v / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  }
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b)
}

/** Contraste WCAG do texto branco sobre a cor (1 a 21). */
const contrastWithWhite = (rgb) => 1.05 / (relativeLuminance(rgb) + 0.05)

/**
 * Composable para usar cores do tenant adaptadas ao tema (light/dark)
 *
 * No dark mode, as cores são automaticamente escurecidas para melhor contraste
 *
 * @returns {Object} Cores adaptadas ao tema atual
 * @property {ComputedRef<string>} primaryColor - Cor primária adaptada
 * @property {ComputedRef<string>} secondaryColor - Cor secundária adaptada
 * @property {ComputedRef<string>} primaryLighter - Cor primária 20% mais clara
 * @property {ComputedRef<string>} primaryDarker - Cor primária 20% mais escura
 * @property {ComputedRef<string>} secondaryLighter - Cor secundária 20% mais clara
 * @property {ComputedRef<string>} secondaryDarker - Cor secundária 20% mais escura
 *
 * @example
 * import { useTenantColors } from '@/composables/useTenantColors'
 *
 * const { primaryColor, secondaryColor } = useTenantColors()
 *
 *
 * background-color: v-bind('primaryColor')
 */
export function useTenantColors() {
  const tenantStore = useTenantStore()
  const { isDark } = useDarkMode()

  /**
   * Converte HEX para RGB
   */
  const hexToRgb = (hex) => {
    const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex)
    return result
      ? {
          r: parseInt(result[1], 16),
          g: parseInt(result[2], 16),
          b: parseInt(result[3], 16),
        }
      : { r: 0, g: 0, b: 0 }
  }

  /**
   * Converte RGB para HEX
   */
  const rgbToHex = (r, g, b) => {
    return (
      '#' +
      [r, g, b]
        .map((x) => {
          const hex = Math.max(0, Math.min(255, Math.round(x))).toString(16)
          return hex.length === 1 ? '0' + hex : hex
        })
        .join('')
    )
  }

  /**
   * Escurece uma cor em X%
   * @param {string} color - Cor em formato HEX
   * @param {number} percent - Porcentagem para escurecer (0-100)
   */
  const darkenColor = (color, percent = 20) => {
    if (!color) return '#000000'

    const rgb = hexToRgb(color)
    const factor = 1 - percent / 100

    return rgbToHex(rgb.r * factor, rgb.g * factor, rgb.b * factor)
  }

  /**
   * Clareia uma cor em X%
   * @param {string} color - Cor em formato HEX
   * @param {number} percent - Porcentagem para clarear (0-100)
   */
  const lightenColor = (color, percent = 20) => {
    if (!color) return '#FFFFFF'

    const rgb = hexToRgb(color)
    const factor = percent / 100

    return rgbToHex(
      rgb.r + (255 - rgb.r) * factor,
      rgb.g + (255 - rgb.g) * factor,
      rgb.b + (255 - rgb.b) * factor,
    )
  }

  /**
   * Cor primária adaptada ao tema
   * No dark mode: escurece 20%
   */
  const primaryColor = computed(() => {
    const baseColor = tenantStore.dominantColor
    return isDark.value ? darkenColor(baseColor, 20) : baseColor
  })

  /**
   * Cor secundária adaptada ao tema
   * No dark mode: escurece 20%
   */
  const secondaryColor = computed(() => {
    const baseColor = tenantStore.secondaryColor
    return isDark.value ? darkenColor(baseColor, 20) : baseColor
  })

  /**
   * Variações da cor primária
   */
  const primaryLighter = computed(() => lightenColor(primaryColor.value, 20))
  const primaryDarker = computed(() => darkenColor(primaryColor.value, 20))

  /**
   * Variações da cor secundária
   */
  const secondaryLighter = computed(() => lightenColor(secondaryColor.value, 20))
  const secondaryDarker = computed(() => darkenColor(secondaryColor.value, 20))

  /**
   * Cor harmônica: gira o matiz da cor do tenant, mantém a saturação alta e usa a cor MAIS CLARA que
   * ainda dá contraste suficiente com o texto branco. Não parte da luminosidade da cor do tenant:
   * o mesmo valor de luminosidade em HSL parece vivo no azul e vira marrom no laranja, e uma cor
   * escurecida além do necessário fica apagada. Devolve HEX.
   */
  const harmonicColor = (baseHex, hueShift) => {
    const { h, s } = rgbToHsl(hexToRgb(baseHex))
    const hue = (h + hueShift) % 360
    const saturation = Math.min(1, Math.max(s, MIN_HARMONIC_SATURATION))

    let lightness = MAX_HARMONIC_LIGHTNESS
    let rgb = hslToRgb({ h: hue, s: saturation, l: lightness })
    while (contrastWithWhite(rgb) < MIN_CONTRAST_WITH_WHITE && lightness > MIN_HARMONIC_LIGHTNESS) {
      lightness = Math.max(MIN_HARMONIC_LIGHTNESS, lightness - 0.01)
      rgb = hslToRgb({ h: hue, s: saturation, l: lightness })
    }
    return rgbToHex(rgb.r, rgb.g, rgb.b)
  }

  /**
   * Escurece a cor, só o necessário, até o texto branco ter o contraste mínimo (3:1, texto grande).
   * Uma cor que já tem contraste suficiente volta como está.
   */
  const withReadableContrast = (hex) => {
    let color = hex
    for (let i = 0; i < 40 && contrastWithWhite(hexToRgb(color)) < MIN_TENANT_CONTRAST; i++) {
      color = darkenColor(color, 4)
    }
    return color
  }

  /**
   * Cores dos slides da home, alternadas: a cor do tenant e a cor SECUNDÁRIA dele. Sem secundária (ou
   * se ela for igual à primária) usa uma análoga, vizinha da primária no círculo de cores
   * (ANALOGOUS_HUE_SHIFT graus). Já adaptadas ao tema (no escuro, 20% mais escuras, como a primária).
   * Sem cor no tenant parte do vermelho do Nova.
   */
  const slideColors = computed(() => {
    const base = tenantStore.dominantColor || DEFAULT_BRAND_COLOR
    const secondary = tenantStore.secondaryColor
    const second =
      secondary && secondary.toLowerCase() !== base.toLowerCase()
        ? withReadableContrast(secondary)
        : harmonicColor(base, ANALOGOUS_HUE_SHIFT)
    const colors = [base, second]
    return isDark.value ? colors.map((c) => darkenColor(c, 20)) : colors
  })

  /**
   * Degradê de cada cor dos slides. A do tenant segue o estilo do banner (cor → 28% → 45% mais escura).
   * A segunda cor escurece menos (14% → 28%): escurecer muito uma cor viva a transforma em marrom
   * ou verde-escuro apagado.
   */
  const SLIDE_SHADES = [
    [28, 45],
    [14, 28],
  ]
  const slideGradients = computed(() =>
    slideColors.value.map(
      (c, i) =>
        `linear-gradient(135deg, ${c}, ${darkenColor(c, SLIDE_SHADES[i][0])}, ${darkenColor(c, SLIDE_SHADES[i][1])})`,
    ),
  )

  /**
   * Degradê dos banners e slides "vermelhos" da home, a partir da cor primária do tenant
   * (cor → 28% mais escura → 45% mais escura). Sem cor no tenant, mantém o vermelho do Nova.
   */
  const bannerGradient = computed(() => {
    if (!tenantStore.dominantColor) {
      return isDark.value
        ? 'linear-gradient(135deg, #b91c1c, #7f1d1d, #6b1616)'
        : 'linear-gradient(135deg, #dc2626, #991b1b, #7f1d1d)'
    }

    const from = primaryColor.value
    return `linear-gradient(135deg, ${from}, ${darkenColor(from, 28)}, ${darkenColor(from, 45)})`
  })

  return {
    primaryColor,
    secondaryColor,
    bannerGradient,
    slideColors,
    slideGradients,

    primaryLighter,
    primaryDarker,
    secondaryLighter,
    secondaryDarker,

    darkenColor,
    lightenColor,
  }
}
