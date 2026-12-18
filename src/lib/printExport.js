/**
 * printExport — triggers the browser's own print pipeline (window.print())
 * instead of rasterizing the page into an image. Whatever the browser
 * turns that into (a PDF via "Salvar como PDF", or actual paper) keeps
 * real, selectable/copyable text and crisp vector icons — a screenshot
 * (e.g. html2canvas) can only ever produce a flat image of pixels.
 *
 * What actually prints is controlled by the `@media print` rules in
 * src/assets/main.css: everything outside a `.print-area` element is
 * hidden, so a caller only needs to mark its own content root with that
 * class — see DashboardView.vue.
 */

/**
 * Prints with the app's dark mode forced off for the duration, regardless
 * of the user's current theme, then restores it once the print flow ends.
 *
 * Dark mode here is class-based (`dark` on <html>, tailwind.config.js
 * darkMode: ['class']) — removing that one class makes every `dark:`
 * utility across every component fall back to its light counterpart on
 * its own, with no per-component print override needed. Printed output
 * always lands on white paper (or a PDF meant to be read like paper), so
 * forcing light avoids wasting ink on a dark background and text that
 * wouldn't contrast against it.
 */
export function printCurrentPage() {
  const root = document.documentElement
  const wasDark = root.classList.contains('dark')
  if (wasDark) root.classList.remove('dark')

  // `afterprint` fires once the print flow ends either way — dialog
  // confirmed, saved, or cancelled — so this is the one hook that reliably
  // restores the theme regardless of what the user did with the dialog.
  const restoreTheme = () => {
    if (wasDark) root.classList.add('dark')
    window.removeEventListener('afterprint', restoreTheme)
  }
  window.addEventListener('afterprint', restoreTheme)

  window.print()
}
