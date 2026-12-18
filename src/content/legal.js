/**
 * Legal documents (Terms of Use and Privacy Policy).
 *
 * The official text comes from the legal/product team and must NOT be written
 * here by developers. While a document has no `sections`, its page shows a
 * "text being prepared" notice instead of inventing content.
 *
 * To publish a document, fill `sections` (and `updatedAt`, ISO date) for each
 * locale. Paragraphs are plain strings (rendered as text, never as HTML):
 *
 *   terms: {
 *     updatedAt: '2026-10-01',
 *     sections: [
 *       { heading: '1. Aceitação', paragraphs: ['Texto do parágrafo 1', 'Texto do parágrafo 2'] },
 *     ],
 *   }
 *
 * A locale without sections falls back to `pt`.
 */
const empty = () => ({ updatedAt: null, sections: [] })

export const legalContent = {
  pt: { terms: empty(), privacy: empty() },
  en: { terms: empty(), privacy: empty() },
  es: { terms: empty(), privacy: empty() },
}

export const LEGAL_DOCS = ['terms', 'privacy']
export const FALLBACK_LOCALE = 'pt'
