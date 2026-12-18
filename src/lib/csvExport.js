/**
 * csvExport — pure CSV serialization plus a browser download trigger.
 * Used by the dashboards' "Exportar" action (see useDashboard.js) but has
 * no dashboard-specific knowledge of its own, so it stays reusable for any
 * future export button.
 */

/**
 * Escapes one CSV field per RFC 4180: wrapped in quotes (with embedded
 * quotes doubled) whenever the value contains a comma, quote, or newline —
 * left bare otherwise, since quoting every field just adds noise when
 * opened in Excel/Sheets.
 * @param {string|number|null|undefined} value
 * @returns {string}
 */
function escapeCsvField(value) {
  const str = value === null || value === undefined ? '' : String(value)
  return /[",\n]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str
}

/**
 * Serializes a header row + data rows into a single CSV string.
 * @param {string[]} headers
 * @param {Array<Array<string|number>>} rows
 * @returns {string}
 */
export function rowsToCsv(headers, rows) {
  return [headers, ...rows].map((row) => row.map(escapeCsvField).join(',')).join('\r\n')
}

/**
 * Concatenates multiple {heading, headers, rows} sections into one CSV,
 * with a blank line + a "# heading" comment line between sections so it
 * still reads as one coherent report when opened in a spreadsheet.
 * @param {Array<{heading: string, headers: string[], rows: Array<Array<string|number>>}>} sections
 * @returns {string}
 */
export function sectionsToCsv(sections) {
  return sections
    .map((section) => `# ${section.heading}\r\n${rowsToCsv(section.headers, section.rows)}`)
    .join('\r\n\r\n')
}

/**
 * Triggers a browser download for text content, via a throwaway Blob URL +
 * anchor click — the standard client-side "save this string as a file"
 * pattern (no server round-trip needed).
 * @param {string} filename
 * @param {string} content
 * @param {string} mimeType
 */
export function downloadTextFile(filename, content, mimeType = 'text/csv;charset=utf-8;') {
  const blob = new Blob([content], { type: mimeType })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}
