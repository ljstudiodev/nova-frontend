import { ref, computed } from 'vue'
import { helpArticles, HELP_CATEGORIES, CATEGORY_LABELS } from '@/data/helpArticles'
import i18n from '@/i18n/index'

const LIKES_KEY = 'help_article_likes'

// ── Likes persistidos no localStorage ────────────────────────────────────────

function loadLikes() {
  try {
    return JSON.parse(localStorage.getItem(LIKES_KEY) || '{}')
  } catch {
    return {}
  }
}

function saveLikes(likes) {
  try {
    localStorage.setItem(LIKES_KEY, JSON.stringify(likes))
  } catch {}
}

/**
 * Estado compartilhado (singleton) — instanciado uma única vez no módulo.
 * Isso garante que o botão no Header e o HelpDrawer usem o mesmo isOpen.
 */
const isOpen = ref(false)
const searchQuery = ref('')
const activeArticle = ref(null)
const activeCategory = ref(null)
const likes = ref(loadLikes()) // { [articleId]: true }

// ── Localização de artigos ────────────────────────────────────────────────────

function pick(obj) {
  const locale = i18n.global.locale.value
  return obj[locale] ?? obj.pt ?? Object.values(obj)[0]
}

function localizeArticle(article) {
  return {
    ...article,
    title:    pick(article.title),
    summary:  pick(article.summary),
    category: pick(CATEGORY_LABELS[article.category] ?? { pt: article.category }),
    content:  article.content.map((block) => ({
      heading: pick(block.heading),
      text:    pick(block.text),
    })),
  }
}

/**
 * Gerencia o estado do drawer de ajuda:
 *  - abertura/fechamento do drawer
 *  - busca por artigos
 *  - navegação entre lista e artigo aberto
 */
export function useHelp() {

  // ── Artigos localizados ───────────────────────────────────────────────────

  const localizedArticles = computed(() => helpArticles.map(localizeArticle))

  // ── Abrir / Fechar ────────────────────────────────────────────────────────

  const openHelp = () => {
    isOpen.value = true
  }

  const closeHelp = () => {
    isOpen.value = false
    // Reseta para a lista ao fechar
    activeArticle.value = null
    searchQuery.value = ''
    activeCategory.value = null
  }

  // ── Navegação ─────────────────────────────────────────────────────────────

  const openArticle = (article) => {
    activeArticle.value = article
    searchQuery.value = ''
  }

  const backToList = () => {
    activeArticle.value = null
  }

  const filterByCategory = (category) => {
    activeCategory.value = activeCategory.value === category ? null : category
    searchQuery.value = ''
  }

  // ── Busca e filtro ────────────────────────────────────────────────────────

  /**
   * Retorna os artigos divididos em 3 grupos por relevância:
   *  - byTitle:   termo encontrado no título
   *  - bySummary: termo encontrado no resumo (mas não no título)
   *  - byContent: termo encontrado apenas no conteúdo interno
   */
  const searchGroups = computed(() => {
    const q = searchQuery.value.toLowerCase().trim()
    if (!q) return null

    const byTitle = []
    const bySummary = []
    const byContent = []

    for (const a of localizedArticles.value) {
      const inTitle = a.title.toLowerCase().includes(q)
      const inSummary = a.summary.toLowerCase().includes(q)
      const inContent = a.content.some(
        (b) => b.heading.toLowerCase().includes(q) || b.text.toLowerCase().includes(q),
      )

      if (inTitle) {
        byTitle.push(a)
      } else if (inSummary) {
        bySummary.push(a)
      } else if (inContent) {
        byContent.push(a)
      }
    }

    return { byTitle, bySummary, byContent }
  })

  // Sempre retorna um objeto seguro — nunca null — para o template não quebrar
  const safeSearchGroups = computed(() => searchGroups.value ?? { byTitle: [], bySummary: [], byContent: [] })

  const filteredArticles = computed(() => {
    if (!searchGroups.value) return localizedArticles.value
    const { byTitle, bySummary, byContent } = searchGroups.value
    return [...byTitle, ...bySummary, ...byContent]
  })

  const hasResults = computed(() => filteredArticles.value.length > 0)
  const isSearching = computed(() => searchQuery.value.trim().length > 0)

  // ── Likes ─────────────────────────────────────────────────────────────────

  const toggleLike = (articleId) => {
    const updated = { ...likes.value }
    if (updated[articleId]) {
      delete updated[articleId]
    } else {
      updated[articleId] = true
    }
    likes.value = updated
    saveLikes(updated)
  }

  const isLiked = (articleId) => !!likes.value[articleId]

  const likeCount = (articleId) => (likes.value[articleId] ? 1 : 0)

  return {
    // estado
    isOpen,
    searchQuery,
    activeArticle,
    activeCategory,
    // ações
    openHelp,
    closeHelp,
    openArticle,
    backToList,
    filterByCategory,
    // dados computados
    filteredArticles,
    searchGroups: safeSearchGroups,
    hasResults,
    isSearching,
    categories: HELP_CATEGORIES,
    // likes
    toggleLike,
    isLiked,
    likeCount,
  }
}
