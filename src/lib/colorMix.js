/**
 * colorMix — small hex color math helpers, generic enough to reuse anywhere
 * two hex colors need to be blended (currently: achievement background ×
 * level tone in achievementLevels.js).
 */
function hexToRgb(hex) {
  const clean = hex.replace('#', '')
  return {
    r: parseInt(clean.substring(0, 2), 16),
    g: parseInt(clean.substring(2, 4), 16),
    b: parseInt(clean.substring(4, 6), 16),
  }
}

function rgbToHex({ r, g, b }) {
  const toHex = (v) => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, '0')
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`
}

/**
 * Linearly interpolates between two hex colors.
 * `ratio` is how much of `hexB` to mix in (0 = pure hexA, 1 = pure hexB).
 */
export function mixHexColors(hexA, hexB, ratio = 0.5) {
  const a = hexToRgb(hexA)
  const b = hexToRgb(hexB)
  return rgbToHex({
    r: a.r + (b.r - a.r) * ratio,
    g: a.g + (b.g - a.g) * ratio,
    b: a.b + (b.b - a.b) * ratio,
  })
}
