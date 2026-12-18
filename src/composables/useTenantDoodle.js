import { reactive } from 'vue'
import { useTenantStore } from '@/stores/tenant.store'
import { useTenantColors } from '@/composables/useTenantColors'
import { DOODLE_ACCENTS } from '@/config/doodleAccents'
import { recolorSvg, svgToDataUrl } from '@/lib/svgRecolor'

// Position of each slide theme in slideColors: the tenant's color, then its secondary one
const THEME_INDEX = { brand: 0, secondary: 1 }

// Shared by every component: the SVG text of each file is downloaded once...
const svgTexts = new Map()
// ...and each recolored result (file + color) is built once. Reactive, so a template re-renders
// when an image that was still being prepared becomes ready.
const recolored = reactive({})
const preparing = new Set()

/** Drops the shared caches (tests, or when the files change). */
export function resetTenantDoodleCache() {
  svgTexts.clear()
  preparing.clear()
  for (const key of Object.keys(recolored)) delete recolored[key]
}

const loadSvgText = (path) => {
  if (!svgTexts.has(path)) {
    svgTexts.set(
      path,
      fetch(path).then((response) => {
        if (!response.ok) throw new Error(`Could not load ${path}`)
        return response.text()
      }),
    )
  }
  return svgTexts.get(path)
}

/**
 * useTenantDoodle — carousel illustrations in the tenant's color.
 *
 * `doodleSrc(path, theme)` gives the `src` for an illustration:
 * - slides of the `brand` and `secondary` themes whose illustration has a known accent (see
 *   `DOODLE_ACCENTS`) get that accent swapped for the matching color of `slideColors`;
 * - everything else (other themes, other illustrations, and `brand` slides of a tenant without
 *   colors, which are already Nova red) keeps `path`;
 * - while the recolored image is being prepared it returns `''`, so the original color never
 *   flashes before the right one. If the file cannot be loaded, the original is used.
 *
 * @returns {{ doodleSrc: (path: string, theme?: string) => string }}
 */
export function useTenantDoodle() {
  const tenantStore = useTenantStore()
  const { slideColors, darkenColor } = useTenantColors()

  const prepare = async (path, key, accents, color) => {
    if (preparing.has(key)) return
    preparing.add(key)

    try {
      const text = await loadSvgText(path)
      const replacements = accents.map(({ from, darken }) => ({ from, to: darkenColor(color, darken) }))
      recolored[key] = svgToDataUrl(recolorSvg(text, replacements))
    } catch {
      recolored[key] = path
    }
  }

  const doodleSrc = (path, theme = 'brand') => {
    if (!path) return ''

    const accents = DOODLE_ACCENTS[path]
    const index = THEME_INDEX[theme]
    if (!accents || index === undefined) return path
    if (index === 0 && !tenantStore.dominantColor) return path

    const color = slideColors.value[index]
    const key = `${path}|${color}`

    if (recolored[key] !== undefined) return recolored[key]

    prepare(path, key, accents, color)
    return ''
  }

  return { doodleSrc }
}
