import { describe, it, expect, beforeAll, beforeEach, afterEach, vi } from 'vitest'

/**
 * useHelp usa estado singleton (refs fora da função).
 * Para cada teste precisamos de um módulo fresco — usamos vi.resetModules() + reimport dinâmico.
 */
async function freshUseHelp() {
  vi.resetModules()
  const { useHelp } = await import('@/composables/useHelp')
  return useHelp()
}

// A primeira importação do módulo (e dos dados de ajuda) é a mais lenta e, com a máquina ocupada pelos outros
// testes, estourava o limite do primeiro teste. Aquecer aqui paga esse custo fora do limite de cada teste.
beforeAll(async () => {
  await import('@/composables/useHelp')
}, 30000)

beforeEach(() => {
  localStorage.clear()
  vi.clearAllMocks()
})

afterEach(() => {
  localStorage.clear()
})

// ─── Estado inicial ───────────────────────────────────────────────────────────

describe('useHelp — estado inicial', () => {
  it('isOpen inicia como false', async () => {
    const { isOpen } = await freshUseHelp()
    expect(isOpen.value).toBe(false)
  })

  it('searchQuery inicia vazio', async () => {
    const { searchQuery } = await freshUseHelp()
    expect(searchQuery.value).toBe('')
  })

  it('activeArticle inicia como null', async () => {
    const { activeArticle } = await freshUseHelp()
    expect(activeArticle.value).toBeNull()
  })

  it('filteredArticles retorna todos os artigos sem busca', async () => {
    const { filteredArticles } = await freshUseHelp()
    expect(filteredArticles.value.length).toBeGreaterThan(0)
  })

  it('isSearching inicia como false', async () => {
    const { isSearching } = await freshUseHelp()
    expect(isSearching.value).toBe(false)
  })
})

// ─── openHelp / closeHelp ─────────────────────────────────────────────────────

describe('useHelp — openHelp / closeHelp', () => {
  it('openHelp define isOpen como true', async () => {
    const { isOpen, openHelp } = await freshUseHelp()
    openHelp()
    expect(isOpen.value).toBe(true)
  })

  it('closeHelp define isOpen como false', async () => {
    const { isOpen, openHelp, closeHelp } = await freshUseHelp()
    openHelp()
    closeHelp()
    expect(isOpen.value).toBe(false)
  })

  it('closeHelp limpa searchQuery e activeArticle', async () => {
    const { searchQuery, activeArticle, openHelp, closeHelp, openArticle, filteredArticles } = await freshUseHelp()
    openHelp()
    searchQuery.value = 'curso'
    openArticle(filteredArticles.value[0])
    closeHelp()
    expect(searchQuery.value).toBe('')
    expect(activeArticle.value).toBeNull()
  })
})

// ─── openArticle / backToList ─────────────────────────────────────────────────

describe('useHelp — navegação de artigo', () => {
  it('openArticle define activeArticle e limpa searchQuery', async () => {
    const { searchQuery, activeArticle, openArticle, filteredArticles } = await freshUseHelp()
    searchQuery.value = 'teste'
    const article = filteredArticles.value[0]
    openArticle(article)
    expect(activeArticle.value).toBe(article)
    expect(searchQuery.value).toBe('')
  })

  it('backToList define activeArticle como null', async () => {
    const { activeArticle, openArticle, backToList, filteredArticles } = await freshUseHelp()
    openArticle(filteredArticles.value[0])
    backToList()
    expect(activeArticle.value).toBeNull()
  })
})

// ─── filterByCategory ────────────────────────────────────────────────────────

describe('useHelp — filterByCategory', () => {
  it('define activeCategory ao chamar com uma categoria', async () => {
    const { activeCategory, filterByCategory } = await freshUseHelp()
    filterByCategory('Aprendizado')
    expect(activeCategory.value).toBe('Aprendizado')
  })

  it('toggle: chamar com a mesma categoria limpa activeCategory', async () => {
    const { activeCategory, filterByCategory } = await freshUseHelp()
    filterByCategory('Aprendizado')
    filterByCategory('Aprendizado')
    expect(activeCategory.value).toBeNull()
  })
})

// ─── Busca — searchGroups ─────────────────────────────────────────────────────

describe('useHelp — busca: searchGroups', () => {
  it('searchGroups retorna objeto vazio quando não há busca', async () => {
    const { searchGroups } = await freshUseHelp()
    expect(searchGroups.value).toEqual({ byTitle: [], bySummary: [], byContent: [] })
  })

  it('artigo com termo no título vai para byTitle', async () => {
    const { searchQuery, searchGroups, filteredArticles } = await freshUseHelp()
    // Pega a primeira palavra do título do primeiro artigo
    const firstTitle = filteredArticles.value[0].title.split(' ')[0]
    searchQuery.value = firstTitle
    expect(searchGroups.value.byTitle.length).toBeGreaterThan(0)
    expect(
      searchGroups.value.byTitle.some((a) =>
        a.title.toLowerCase().includes(firstTitle.toLowerCase()),
      ),
    ).toBe(true)
  })

  it('artigo com termo só no resumo vai para bySummary (não byTitle)', async () => {
    const { searchQuery, searchGroups } = await freshUseHelp()
    // "automaticamente" aparece em resumos mas não em títulos
    searchQuery.value = 'automaticamente'
    const titles = searchGroups.value.byTitle.map((a) => a.title.toLowerCase())
    expect(titles.every((t) => !t.includes('automaticamente'))).toBe(true)
  })

  it('artigo com termo só no conteúdo interno vai para byContent', async () => {
    const { searchQuery, searchGroups } = await freshUseHelp()
    // "gabarito" aparece apenas no conteúdo do artigo de exames
    searchQuery.value = 'gabarito'
    expect(searchGroups.value.byContent.length).toBeGreaterThan(0)
    expect(searchGroups.value.byTitle).toHaveLength(0)
    expect(searchGroups.value.bySummary).toHaveLength(0)
  })

  it('busca é case-insensitive', async () => {
    const { searchQuery, searchGroups } = await freshUseHelp()
    searchQuery.value = 'CURSO'
    expect(searchGroups.value.byTitle.length + searchGroups.value.bySummary.length).toBeGreaterThan(0)
  })

  it('busca sem resultados: todos os grupos ficam vazios', async () => {
    const { searchQuery, searchGroups, hasResults } = await freshUseHelp()
    searchQuery.value = 'xyzxyzxyz_inexistente'
    expect(searchGroups.value.byTitle).toHaveLength(0)
    expect(searchGroups.value.bySummary).toHaveLength(0)
    expect(searchGroups.value.byContent).toHaveLength(0)
    expect(hasResults.value).toBe(false)
  })

  it('filteredArticles respeita a ordem: byTitle → bySummary → byContent', async () => {
    const { searchQuery, searchGroups, filteredArticles } = await freshUseHelp()
    searchQuery.value = 'curso'
    const { byTitle, bySummary, byContent } = searchGroups.value
    const expected = [...byTitle, ...bySummary, ...byContent].map((a) => a.id)
    expect(filteredArticles.value.map((a) => a.id)).toEqual(expected)
  })

  it('isSearching é true quando há query', async () => {
    const { searchQuery, isSearching } = await freshUseHelp()
    searchQuery.value = 'curso'
    expect(isSearching.value).toBe(true)
  })

  it('isSearching é false para query só com espaços', async () => {
    const { searchQuery, isSearching } = await freshUseHelp()
    searchQuery.value = '   '
    expect(isSearching.value).toBe(false)
  })
})

// ─── Likes ────────────────────────────────────────────────────────────────────

describe('useHelp — likes', () => {
  it('isLiked retorna false antes de qualquer like', async () => {
    const { isLiked } = await freshUseHelp()
    expect(isLiked(1)).toBe(false)
  })

  it('toggleLike adiciona like e isLiked retorna true', async () => {
    const { toggleLike, isLiked } = await freshUseHelp()
    toggleLike(1)
    expect(isLiked(1)).toBe(true)
  })

  it('toggleLike chamado duas vezes remove o like', async () => {
    const { toggleLike, isLiked } = await freshUseHelp()
    toggleLike(1)
    toggleLike(1)
    expect(isLiked(1)).toBe(false)
  })

  it('like é persistido no localStorage', async () => {
    const { toggleLike } = await freshUseHelp()
    toggleLike(2)
    const stored = JSON.parse(localStorage.getItem('help_article_likes'))
    expect(stored[2]).toBe(true)
  })

  it('like é carregado do localStorage ao instanciar', async () => {
    localStorage.setItem('help_article_likes', JSON.stringify({ 3: true }))
    const { isLiked } = await freshUseHelp()
    expect(isLiked(3)).toBe(true)
  })

  it('likes são independentes por artigo', async () => {
    const { toggleLike, isLiked } = await freshUseHelp()
    toggleLike(1)
    expect(isLiked(1)).toBe(true)
    expect(isLiked(2)).toBe(false)
  })

  it('localStorage corrompido não quebra o composable', async () => {
    localStorage.setItem('help_article_likes', 'invalid_json')
    const { isLiked } = await freshUseHelp()
    expect(isLiked(1)).toBe(false)
  })
})
