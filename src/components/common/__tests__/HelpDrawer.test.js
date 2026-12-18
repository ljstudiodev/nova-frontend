import { describe, it, expect, vi, beforeEach } from 'vitest'
import { ref, computed } from 'vue'
import { mount } from '@vue/test-utils'
import HelpDrawer from '@/components/common/HelpDrawer.vue'

const h = vi.hoisted(() => ({ help: null }))

vi.mock('@/composables/useHelp', () => ({ useHelp: vi.fn(() => h.help) }))
vi.mock('@/composables/useTenantColors', () => ({
  useTenantColors: vi.fn(() => ({
    primaryColor: { value: '#112233' },
    lightenColor: vi.fn((color) => `light(${color})`),
  })),
}))

// O cartão de artigo tem a própria lógica de destaque; aqui só importa o clique.
const ArticleCardStub = {
  name: 'ArticleCard',
  props: ['article', 'query'],
  emits: ['click'],
  template: '<button data-testid="article" :data-id="article.id" :data-query="query" @click="$emit(\'click\')">{{ article.title }}</button>',
}

const article = (id, extra = {}) => ({
  id,
  title: `Artigo ${id}`,
  category: 'Cursos',
  content: [{ heading: 'Passo 1', text: 'Faça isso' }, { heading: 'Passo 2', text: 'Depois aquilo' }],
  ...extra,
})

function makeHelp(over = {}) {
  const liked = ref(new Set())
  return {
    isOpen: ref(true),
    searchQuery: ref(''),
    activeArticle: ref(null),
    openArticle: vi.fn(),
    backToList: vi.fn(),
    closeHelp: vi.fn(),
    filteredArticles: computed(() => [article(1), article(2)]),
    searchGroups: computed(() => ({ byTitle: [], bySummary: [], byContent: [] })),
    hasResults: computed(() => false),
    isSearching: computed(() => false),
    toggleLike: vi.fn((id) => { liked.value.has(id) ? liked.value.delete(id) : liked.value.add(id) }),
    isLiked: vi.fn((id) => liked.value.has(id)),
    ...over,
  }
}

function mountDrawer() {
  return mount(HelpDrawer, {
    global: { stubs: { Teleport: true, ArticleCard: ArticleCardStub } },
  })
}

const articles = (w) => w.findAll('[data-testid="article"]')

beforeEach(() => {
  vi.clearAllMocks()
  h.help = makeHelp()
})

describe('HelpDrawer — abrir e fechar', () => {
  it('fechado não renderiza o painel nem o fundo escuro', () => {
    h.help = makeHelp({ isOpen: ref(false) })
    const w = mountDrawer()
    expect(w.find('aside').exists()).toBe(false)
    expect(w.find('.bg-black\\/30').exists()).toBe(false)
  })

  it('aberto é um diálogo acessível com título "Ajuda"', () => {
    const w = mountDrawer()
    const aside = w.find('aside')
    expect(aside.attributes('role')).toBe('dialog')
    expect(aside.attributes('aria-label')).toBe('Ajuda')
    expect(w.find('h2').text()).toBe('Ajuda')
  })

  it('expõe isOpen para quem o usa', () => {
    expect(mountDrawer().vm.isOpen).toBe(true)
  })

  it('o botão Fechar fecha a ajuda', async () => {
    const w = mountDrawer()
    await w.find('button[aria-label="Fechar"]').trigger('click')
    expect(h.help.closeHelp).toHaveBeenCalledTimes(1)
  })

  it('clicar no fundo escuro fecha a ajuda', async () => {
    const w = mountDrawer()
    await w.find('.bg-black\\/30').trigger('click')
    expect(h.help.closeHelp).toHaveBeenCalledTimes(1)
  })

  it('os links do rodapé apontam para o suporte, os termos e a privacidade e fecham a ajuda', async () => {
    const w = mountDrawer()
    const links = w.findAll('a')
    expect(links.map((a) => a.attributes('href'))).toEqual(['/contact', '/terms', '/privacy'])

    links[1].element.addEventListener('click', (e) => e.preventDefault()) // o jsdom não navega
    await links[1].trigger('click')
    expect(h.help.closeHelp).toHaveBeenCalledTimes(1)
  })
})

describe('HelpDrawer — lista de artigos', () => {
  it('lista os artigos filtrados e abre o artigo clicado', async () => {
    const w = mountDrawer()
    expect(articles(w)).toHaveLength(2)

    await articles(w)[1].trigger('click')
    expect(h.help.openArticle).toHaveBeenCalledWith(expect.objectContaining({ id: 2 }))
  })

  it('na lista não há botão Voltar', () => {
    expect(mountDrawer().find('button[aria-label="Voltar"]').exists()).toBe(false)
  })
})

describe('HelpDrawer — busca', () => {
  it('o campo de busca está ligado ao termo digitado', async () => {
    const w = mountDrawer()
    await w.find('input.search-input').setValue('certificado')
    expect(h.help.searchQuery.value).toBe('certificado')
  })

  it('o botão de limpar só aparece com texto e limpa a busca', async () => {
    const w = mountDrawer()
    expect(w.find('input.search-input + button').exists()).toBe(false)

    h.help.searchQuery.value = 'abc'
    await w.vm.$nextTick()
    await w.find('input.search-input + button').trigger('click')
    expect(h.help.searchQuery.value).toBe('')
  })

  it('com busca ativa e resultados, mostra por título, resumo e conteúdo, e passa o termo ao cartão', async () => {
    h.help = makeHelp({
      searchQuery: ref('curso'),
      isSearching: computed(() => true),
      hasResults: computed(() => true),
      searchGroups: computed(() => ({
        byTitle: [article(1)],
        bySummary: [article(2)],
        byContent: [article(3)],
      })),
    })
    const w = mountDrawer()

    expect(articles(w).map((a) => a.attributes('data-id'))).toEqual(['1', '2', '3'])
    expect(articles(w)[0].attributes('data-query')).toBe('curso')
    expect(w.text()).toContain('Artigos que mencionam "curso"')
  })

  it('o separador "mencionam" só aparece quando há resultados no conteúdo', () => {
    h.help = makeHelp({
      searchQuery: ref('curso'),
      isSearching: computed(() => true),
      hasResults: computed(() => true),
      searchGroups: computed(() => ({ byTitle: [article(1)], bySummary: [], byContent: [] })),
    })
    expect(mountDrawer().text()).not.toContain('mencionam')
  })

  it('busca sem resultado mostra a mensagem com o termo', () => {
    h.help = makeHelp({
      searchQuery: ref('xyz'),
      isSearching: computed(() => true),
      hasResults: computed(() => false),
    })
    const w = mountDrawer()
    expect(w.text()).toContain('Nenhum resultado para "xyz"')
    expect(articles(w)).toHaveLength(0)
  })

  it('abrir um artigo vindo da busca chama openArticle', async () => {
    h.help = makeHelp({
      searchQuery: ref('curso'),
      isSearching: computed(() => true),
      hasResults: computed(() => true),
      searchGroups: computed(() => ({ byTitle: [article(7)], bySummary: [], byContent: [] })),
    })
    const w = mountDrawer()
    await articles(w)[0].trigger('click')
    expect(h.help.openArticle).toHaveBeenCalledWith(expect.objectContaining({ id: 7 }))
  })
})

describe('HelpDrawer — artigo aberto', () => {
  beforeEach(() => {
    h.help = makeHelp({ activeArticle: ref(article(4, { category: 'Provas', title: 'Como fazer a prova' })) })
  })

  it('mostra categoria, título e cada bloco de conteúdo no lugar da lista', () => {
    const w = mountDrawer()
    expect(w.text()).toContain('Provas')
    expect(w.find('h3').text()).toBe('Como fazer a prova')
    expect(w.findAll('h4').map((h4) => h4.text())).toEqual(['Passo 1', 'Passo 2'])
    expect(w.text()).toContain('Depois aquilo')
    expect(articles(w)).toHaveLength(0)
  })

  it('o botão Voltar volta para a lista', async () => {
    const w = mountDrawer()
    await w.find('button[aria-label="Voltar"]').trigger('click')
    expect(h.help.backToList).toHaveBeenCalledTimes(1)
  })

  it('pergunta se foi útil e registra o "sim" do artigo', async () => {
    const w = mountDrawer()
    expect(w.text()).toContain('Este artigo foi útil?')
    expect(w.find('.like-btn').classes()).toContain('not-liked')

    await w.find('.like-btn').trigger('click')
    expect(h.help.toggleLike).toHaveBeenCalledWith(4)
  })

  it('depois de curtir, agradece e marca o botão', async () => {
    const w = mountDrawer()
    await w.find('.like-btn').trigger('click')
    expect(w.text()).toContain('Obrigado pelo feedback!')
    expect(w.text()).not.toContain('Este artigo foi útil?')
    expect(w.find('.like-btn').classes()).toContain('liked')
  })
})
