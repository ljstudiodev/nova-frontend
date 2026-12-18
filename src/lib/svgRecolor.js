/**
 * Replaces colors written as hex in an SVG's text.
 *
 * Matching ignores case and only touches whole 6-digit hex values, so `#b91c1c` never
 * matches inside a longer value.
 *
 * @param {string} svgText
 * @param {Array<{ from: string, to: string }>} replacements  Hex (with `#`) to look for and its new color.
 * @returns {string}
 */
export function recolorSvg(svgText, replacements) {
  return replacements.reduce((text, { from, to }) => {
    const pattern = new RegExp(`${from}(?![0-9a-fA-F])`, 'gi')
    return text.replace(pattern, to)
  }, String(svgText ?? ''))
}

/**
 * Turns SVG text into a URL an `<img>` can load, with no request and nothing to revoke later.
 *
 * @param {string} svgText
 * @returns {string}
 */
export function svgToDataUrl(svgText) {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgText)}`
}
