import { computed } from 'vue'
import { legalContent, LEGAL_DOCS, FALLBACK_LOCALE } from '@/content/legal'

/**
 * useLegalDocument — resolves which legal document a route shows (`terms` or
 * `privacy`, from `route.meta.legalDoc`) and its content for the current locale.
 *
 * @param {Object} deps
 * @param {Object} deps.route                       Current route (reads `meta.legalDoc`).
 * @param {import('vue').Ref<string>} deps.locale   Current vue-i18n locale.
 * @param {Object} [deps.content]                   Content source (defaults to `legalContent`).
 */
export function useLegalDocument({ route, locale, content = legalContent }) {
  const docKey = computed(() => {
    const key = route.meta?.legalDoc
    return LEGAL_DOCS.includes(key) ? key : null
  })

  const otherDocKey = computed(() =>
    docKey.value ? LEGAL_DOCS.find((k) => k !== docKey.value) : null,
  )

  const pick = (loc) => (docKey.value ? content[loc]?.[docKey.value] : null)

  // Current locale when it has text; otherwise the fallback locale's text.
  const doc = computed(() => {
    const own = pick(locale.value)
    if (own?.sections?.length) return own
    return pick(FALLBACK_LOCALE) ?? own ?? null
  })

  const sections = computed(() => doc.value?.sections ?? [])
  const updatedAt = computed(() => doc.value?.updatedAt ?? null)
  const hasContent = computed(() => sections.value.length > 0)

  return { docKey, otherDocKey, sections, updatedAt, hasContent }
}
