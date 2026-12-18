import { describe, it, expect, vi, beforeEach } from 'vitest'
import { reactive } from 'vue'
import { useNewsData, NEWS_FILTERS } from '../useNewsData'

vi.mock('@/services/newsletter.service', () => ({
  default: { list: vi.fn() },
}))
import newsletterService from '@/services/newsletter.service'

const articles = [
  { id: 1, title: 'First' },
  { id: 2, title: 'Second' },
  { id: 3, title: 'Third' },
]

beforeEach(() => vi.clearAllMocks())

describe('useNewsData', () => {
  it('starts with loading true and empty newsletters', () => {
    const { loading, newsletters } = useNewsData()
    expect(loading.value).toBe(true)
    expect(newsletters.value).toEqual([])
  })

  it('featuredArticle is the first newsletter', async () => {
    newsletterService.list.mockResolvedValue({ data: articles })
    const { featuredArticle, loadNews } = useNewsData()
    await loadNews()
    expect(featuredArticle.value).toEqual(articles[0])
  })

  it('gridArticles is newsletters[1+]', async () => {
    newsletterService.list.mockResolvedValue({ data: articles })
    const { gridArticles, loadNews } = useNewsData()
    await loadNews()
    expect(gridArticles.value).toEqual(articles.slice(1))
  })

  it('sets loading false after load', async () => {
    newsletterService.list.mockResolvedValue({ data: articles })
    const { loading, loadNews } = useNewsData()
    await loadNews()
    expect(loading.value).toBe(false)
  })

  it('sets newsletters to [] on API error', async () => {
    newsletterService.list.mockRejectedValue(new Error('network'))
    const { newsletters, loadNews } = useNewsData()
    await loadNews()
    expect(newsletters.value).toEqual([])
  })

  it('sets loading false even on API error', async () => {
    newsletterService.list.mockRejectedValue(new Error('network'))
    const { loading, loadNews } = useNewsData()
    await loadNews()
    expect(loading.value).toBe(false)
  })

  it('uses response.data when present', async () => {
    newsletterService.list.mockResolvedValue({ data: articles })
    const { newsletters, loadNews } = useNewsData()
    await loadNews()
    expect(newsletters.value).toHaveLength(3)
  })
})

describe('useNewsData — filtro "de quem eu sigo"', () => {
  const authored = [
    { id: 1, title: 'A', user: { id: 10 } },
    { id: 2, title: 'B', user: { id: 20 } },
    { id: 3, title: 'C', user: { id: 10 } },
    { id: 4, title: 'D' },
  ]
  const followsTen = (id) => id === 10

  async function make(isFollowing = followsTen) {
    newsletterService.list.mockResolvedValue({ data: authored })
    const news = useNewsData({ isFollowing })
    await news.loadNews()
    return news
  }

  it('começa em "all" e mostra todas', async () => {
    const n = await make()
    expect(n.filter.value).toBe('all')
    expect(n.visibleNewsletters.value).toHaveLength(4)
    expect(NEWS_FILTERS).toEqual(['all', 'following'])
  })

  it('isFromFollowed reconhece só autores seguidos (e ignora sem autor)', async () => {
    const n = await make()
    expect(n.isFromFollowed(authored[0])).toBe(true)
    expect(n.isFromFollowed(authored[1])).toBe(false)
    expect(n.isFromFollowed(authored[3])).toBe(false)
    expect(n.isFromFollowed(null)).toBe(false)
  })

  it('followingCount conta as newsletters de quem eu sigo', async () => {
    const n = await make()
    expect(n.followingCount.value).toBe(2)
  })

  it('filtro "following" deixa só as de quem eu sigo e recalcula destaque e grade', async () => {
    const n = await make()
    n.setFilter('following')
    expect(n.visibleNewsletters.value.map((a) => a.id)).toEqual([1, 3])
    expect(n.featuredArticle.value.id).toBe(1)
    expect(n.gridArticles.value.map((a) => a.id)).toEqual([3])
  })

  it('voltar para "all" restaura a lista', async () => {
    const n = await make()
    n.setFilter('following')
    n.setFilter('all')
    expect(n.gridArticles.value).toHaveLength(3)
  })

  it('setFilter ignora valor inválido', async () => {
    const n = await make()
    n.setFilter('outro')
    expect(n.filter.value).toBe('all')
  })

  it('sem seguidos: filtro "following" fica vazio e featuredArticle é null', async () => {
    const n = await make(() => false)
    n.setFilter('following')
    expect(n.followingCount.value).toBe(0)
    expect(n.featuredArticle.value).toBeNull()
    expect(n.gridArticles.value).toEqual([])
  })

  it('reage quando o usuário passa a seguir (ou deixa de seguir) alguém', async () => {
    const followed = reactive(new Set())
    const n = await make((id) => followed.has(id))
    expect(n.followingCount.value).toBe(0)
    followed.add(20)
    expect(n.followingCount.value).toBe(1)
    n.setFilter('following')
    expect(n.featuredArticle.value.id).toBe(2)
    followed.delete(20)
    expect(n.featuredArticle.value).toBeNull()
  })

  it('sem isFollowing (padrão) nada é de quem eu sigo', async () => {
    newsletterService.list.mockResolvedValue({ data: authored })
    const n = useNewsData()
    await n.loadNews()
    expect(n.followingCount.value).toBe(0)
  })
})
