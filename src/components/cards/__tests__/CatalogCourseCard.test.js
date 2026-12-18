import { mount } from '@vue/test-utils'
import { ref } from 'vue'
import CatalogCourseCard from '@/components/cards/CatalogCourseCard.vue'

vi.mock('@/composables/useTenantColors', () => ({
  useTenantColors: vi.fn(() => ({ primaryColor: ref('#000000') })),
}))

vi.mock('@/stores/wishlist.store', () => ({
  useWishlistStore: vi.fn(),
}))

import { useWishlistStore } from '@/stores/wishlist.store'

const makeCourse = (overrides = {}) => ({
  id: 1,
  name: 'Vue Avançado',
  price: 0,
  training: null,
  progress: undefined,
  ...overrides,
})

let mockWishlistStore

beforeEach(() => {
  vi.clearAllMocks()
  mockWishlistStore = {
    isInWishlist: vi.fn().mockReturnValue(false),
    isToggling: vi.fn().mockReturnValue(false),
    toggleWishlist: vi.fn().mockResolvedValue(undefined),
  }
  useWishlistStore.mockReturnValue(mockWishlistStore)
})

const mountCard = (props = {}) =>
  mount(CatalogCourseCard, {
    props: { course: makeCourse(), ...props },
  })

describe('CatalogCourseCard — renderização inicial', () => {
  it('renderiza o nome do curso', () => {
    const w = mountCard({ course: makeCourse({ name: 'Curso Exemplo' }) })
    expect(w.text()).toContain('Curso Exemplo')
  })

  it('exibe logo da entidade quando disponível', () => {
    const course = makeCourse({
      training: { name: 'Trilha JS', entity: { logo: 'logo.png', name: 'Empresa A' } },
    })
    const w = mountCard({ course })
    expect(w.find('img').exists()).toBe(true)
    expect(w.find('img').attributes('src')).toBe('logo.png')
  })

  it('exibe iniciais quando não há logo', () => {
    const w = mountCard({ course: makeCourse({ name: 'Vue Básico' }) })
    expect(w.text()).toContain('VB')
  })

  it('exibe nome da trilha quando training.name está definido', () => {
    const course = makeCourse({ training: { name: 'Trilha Frontend', entity: null } })
    const w = mountCard({ course })
    expect(w.text()).toContain('Trilha Frontend')
  })

  it('não exibe seção de trilha quando training é nulo', () => {
    const w = mountCard({ course: makeCourse({ training: null }) })
    expect(w.text()).not.toContain('Trilha')
  })

  it('não exibe o nome da entidade', () => {
    const course = makeCourse({
      training: { name: 'Trilha', entity: { name: 'Empresa XYZ', logo: null } },
    })
    const w = mountCard({ course })
    expect(w.text()).not.toContain('Empresa XYZ')
  })
})

describe('CatalogCourseCard — preço e ações', () => {
  it('exibe o preço formatado quando course.price > 0', () => {
    const w = mountCard({ course: makeCourse({ price: 199.9 }) })
    expect(w.text()).toContain('199,90')
  })

  it('exibe badge "Gratuito" quando price é 0', () => {
    const w = mountCard({ course: makeCourse({ price: 0 }) })
    expect(w.text()).toContain('Gratuito')
  })

  it('exibe botão "Adicionar" quando course.price > 0', () => {
    const w = mountCard({ course: makeCourse({ price: 50 }) })
    expect(w.text()).toContain('Adicionar')
  })

  it('exibe botão "Matricular" quando curso é gratuito', () => {
    const w = mountCard({ course: makeCourse({ price: 0 }) })
    expect(w.text()).toContain('Matricular')
  })

  it('exibe slot actions no lugar dos botões padrão quando fornecido', () => {
    const w = mount(CatalogCourseCard, {
      props: { course: makeCourse({ price: 50 }) },
      slots: { actions: '<button class="custom-action">Ação</button>' },
    })
    expect(w.find('.custom-action').exists()).toBe(true)
    expect(w.text()).not.toContain('Adicionar')
  })
})

describe('CatalogCourseCard — progresso', () => {
  it('exibe barra de progresso quando showProgress=true e progress definido', () => {
    const w = mountCard({ course: makeCourse({ progress: 60 }), showProgress: true })
    expect(w.text()).toContain('60%')
  })

  it('não exibe seção de progresso quando showProgress=false', () => {
    const w = mountCard({ course: makeCourse({ progress: 60 }), showProgress: false })
    expect(w.text()).not.toContain('Progresso')
  })
})

describe('CatalogCourseCard — eventos', () => {
  it('emite view-details ao clicar no card', async () => {
    const w = mountCard()
    await w.find('.course-card').trigger('click')
    expect(w.emitted('view-details')).toHaveLength(1)
  })

  it('emite add-to-cart ao clicar em Adicionar', async () => {
    const w = mountCard({ course: makeCourse({ price: 50 }) })
    await w.find('.add-to-cart-button').trigger('click')
    expect(w.emitted('add-to-cart')).toHaveLength(1)
  })

  it('emite enroll ao clicar em Matricular', async () => {
    const w = mountCard({ course: makeCourse({ price: 0 }) })
    await w.find('.enroll-button').trigger('click')
    expect(w.emitted('enroll')).toHaveLength(1)
  })
})

describe('CatalogCourseCard — wishlist', () => {
  it('não exibe spinner no botão de wishlist quando isToggling=false', () => {
    mockWishlistStore.isToggling.mockReturnValue(false)
    const w = mountCard()
    expect(w.find('svg.animate-spin').exists()).toBe(false)
  })

  it('exibe spinner no botão de wishlist quando isToggling=true', () => {
    mockWishlistStore.isToggling.mockReturnValue(true)
    const w = mountCard()
    expect(w.find('svg.animate-spin').exists()).toBe(true)
  })

  it('aplica wishlist-btn--active quando inWishlist=true', () => {
    mockWishlistStore.isInWishlist.mockReturnValue(true)
    const w = mountCard()
    expect(w.find('.wishlist-btn').classes()).toContain('wishlist-btn--active')
  })

  it('não aplica wishlist-btn--active quando inWishlist=false', () => {
    mockWishlistStore.isInWishlist.mockReturnValue(false)
    const w = mountCard()
    expect(w.find('.wishlist-btn').classes()).not.toContain('wishlist-btn--active')
  })

  it('chama toggleWishlist ao clicar no botão de wishlist', async () => {
    const w = mountCard({ course: makeCourse({ id: 42 }) })
    await w.find('.wishlist-btn').trigger('click')
    expect(mockWishlistStore.toggleWishlist).toHaveBeenCalledWith(42)
  })
})

describe('CatalogCourseCard — getCourseColor', () => {
  it('usa dominant_color da entidade quando disponível', () => {
    const course = makeCourse({
      training: { entity: { dominant_color: '#abcdef', logo: null, name: 'E' }, name: 'T' },
    })
    const w = mountCard({ course })
    expect(w.find('.relative.aspect-video').attributes('style')).toContain('rgb(171, 205, 239)')
  })

  it('usa entity_color como fallback quando dominant_color não existe', () => {
    const course = makeCourse({ entity_color: '#123456' })
    const w = mountCard({ course })
    expect(w.find('.relative.aspect-video').attributes('style')).toContain('rgb(18, 52, 86)')
  })

  it('gera cor a partir do nome quando não há cores definidas', () => {
    const w = mountCard({ course: makeCourse({ name: 'Curso Sem Cor' }) })
    const style = w.find('.relative.aspect-video').attributes('style')
    expect(style).toMatch(/rgb\(\d+,\s*\d+,\s*\d+\)/)
  })
})

describe('CatalogCourseCard — neutral (sem cor da entidade)', () => {
  const colored = makeCourse({
    training: { entity: { dominant_color: '#abcdef', logo: null, name: 'E' }, name: 'T' },
  })

  it('por padrão pinta o banner com a cor da entidade', () => {
    const w = mountCard({ course: colored })
    expect(w.find('.relative.aspect-video').attributes('style')).toContain('rgb(171, 205, 239)')
  })

  it('neutral não aplica a cor da entidade e usa o fundo cinza', () => {
    const w = mountCard({ course: colored, neutral: true })
    const banner = w.find('.relative.aspect-video')
    expect(banner.attributes('style') ?? '').not.toContain('rgb')
    expect(banner.classes()).toContain('bg-zinc-100')
  })

  it('neutral remove o escurecimento sobre o banner', () => {
    expect(mountCard({ course: colored }).find('.bg-black\\/10').exists()).toBe(true)
    expect(mountCard({ course: colored, neutral: true }).find('.bg-black\\/10').exists()).toBe(false)
  })

  it('neutral mantém o logo da entidade visível', () => {
    const course = makeCourse({ training: { entity: { logo: 'logo.png', name: 'Empresa A' }, name: 'T' } })
    const w = mountCard({ course, neutral: true })
    expect(w.find('img').attributes('src')).toBe('logo.png')
  })

  it('neutral marca o botão de lista de desejos para ganhar borda', () => {
    expect(mountCard({ neutral: true }).find('.wishlist-btn').classes()).toContain('wishlist-btn--neutral')
    expect(mountCard().find('.wishlist-btn').classes()).not.toContain('wishlist-btn--neutral')
  })
})

describe('CatalogCourseCard — getInitials', () => {
  it('retorna inicial de palavra única em maiúscula', () => {
    const w = mountCard({ course: makeCourse({ name: 'Vue' }) })
    expect(w.text()).toContain('V')
  })

  it('retorna iniciais da primeira e última palavra', () => {
    const w = mountCard({ course: makeCourse({ name: 'Vue Framework Avançado' }) })
    expect(w.text()).toContain('VA')
  })

  it('retorna "?" quando name é nulo', () => {
    const w = mountCard({ course: makeCourse({ name: null }) })
    expect(w.text()).toContain('?')
  })
})

describe('CatalogCourseCard — curso já matriculado (owned)', () => {
  it('mostra "Matriculado" e "Continuar" no lugar do preço e do carrinho', () => {
    const w = mountCard({ owned: true, course: makeCourse({ price: 99 }) })
    expect(w.find('[data-testid="owned-footer"]').exists()).toBe(true)
    expect(w.text()).toContain('Matriculado')
    expect(w.text()).toContain('Continuar')
    expect(w.text()).not.toContain('Adicionar')
  })

  it('"Continuar" emite view-details (e não add-to-cart nem enroll)', async () => {
    const w = mountCard({ owned: true })
    await w.get('[data-testid="owned-btn"]').trigger('click')
    expect(w.emitted('view-details')).toHaveLength(1)
    expect(w.emitted('add-to-cart')).toBeUndefined()
    expect(w.emitted('enroll')).toBeUndefined()
  })

  it('sem owned, o comportamento de preço/carrinho/matrícula continua o mesmo', () => {
    expect(mountCard({ course: makeCourse({ price: 50 }) }).text()).toContain('Adicionar')
    expect(mountCard({ course: makeCourse({ price: 0 }) }).text()).toContain('Matricular')
    expect(mountCard().find('[data-testid="owned-footer"]').exists()).toBe(false)
  })
})

describe('CatalogCourseCard — capa do curso', () => {
  it('com thumbnail_path mostra só a capa: sem selo de logo nem iniciais por cima', () => {
    const w = mountCard({ course: makeCourse({ thumbnail_path: 'https://pub/capa.png' }) })
    expect(w.get('[data-testid="course-cover-img"]').attributes('src')).toBe('https://pub/capa.png')
    expect(w.find('[data-testid="entity-badge"]').exists()).toBe(false)
  })

  it('a moldura da capa é 16:9, sem altura fixa', () => {
    const w = mountCard({ course: makeCourse({ thumbnail_path: 'https://pub/capa.png' }) })
    const frame = w.get('[data-testid="course-cover-img"]').element.parentElement.parentElement
    expect(frame.className).toContain('aspect-video')
    expect(frame.className).not.toContain('h-36')
  })

  it('sem capa nem logo mostra só as iniciais sobre a cor, sem quadrado por trás', () => {
    const w = mountCard({ course: makeCourse({ training: null }) })
    expect(w.find('[data-testid="course-cover-img"]').exists()).toBe(false)
    expect(w.find('[data-testid="entity-badge"]').exists()).toBe(false)
    expect(w.get('[data-testid="course-initials"]').text()).not.toBe('')
  })

  it('imagem quebrada nunca deixa o card vazio: volta ao visual de antes', async () => {
    const w = mountCard({ course: makeCourse({ thumbnail_path: 'https://pub/capa.png' }) })
    await w.get('[data-testid="course-cover-img"]').trigger('error')
    expect(w.find('[data-testid="course-cover-img"]').exists()).toBe(false)
    expect(w.find('[data-testid="course-initials"]').exists()).toBe(true)
  })
})

// Redesenho do card (Refactoring UI): hierarquia, espaço, profundidade em vez de borda, uma ação principal
describe('CatalogCourseCard — hierarquia', () => {
  const full = () =>
    makeCourse({ price: 99, lessons_count: 12, training: { name: 'Treinamento Exemplo', entity: { name: 'Acme' } } })

  it('o título é o elemento de maior peso: semibold, 14px, escuro', () => {
    const classes = mountCard({ course: full() }).get('h3').classes()
    expect(classes).toEqual(expect.arrayContaining(['text-sm', 'font-semibold', 'text-zinc-900']))
  })

  it('a categoria é um texto em caixa alta, pequeno (12px) e sem etiqueta, acima do título', () => {
    const w = mountCard({ course: full() })
    const tag = w.get('[data-testid="course-category"]')
    expect(tag.text()).toBe('Treinamento Exemplo')
    expect(tag.classes()).not.toContain('rounded-full')
    expect(tag.classes()).toEqual(expect.arrayContaining(['uppercase', 'tracking-wider', 'text-xs']))
    const html = w.html()
    expect(html.indexOf('Treinamento Exemplo')).toBeLessThan(html.indexOf('Vue Avançado'))
  })

  it('a entidade não aparece no card', () => {
    const w = mountCard({ course: full() })
    expect(w.find('[data-testid="course-entity"]').exists()).toBe(false)
    expect(w.text()).not.toContain('Acme')
  })

  it('não mostra mais o contador de aulas', () => {
    const w = mountCard({ course: full() })
    expect(w.find('[data-testid="lessons-label"]').exists()).toBe(false)
    expect(w.text()).not.toContain('12 aulas')
  })

  it('o preço é em negrito, ainda o maior texto do card; gratuito é texto verde, não um bloco sólido', () => {
    const price = mountCard({ course: makeCourse({ price: 50 }) }).findAll('span').find((s) => s.text().includes('R$'))
    expect(price.classes()).toEqual(expect.arrayContaining(['text-lg', 'font-bold']))
    const free = mountCard().findAll('span').find((s) => s.text() === 'Gratuito')
    expect(free.classes()).toContain('text-emerald-700')
    expect(free.classes().some((c) => c.startsWith('bg-'))).toBe(false)
  })

  it('"Matriculado" é um texto discreto com ícone, não um selo verde sólido', () => {
    const badge = mountCard({ owned: true }).get('[data-testid="owned-footer"] span')
    expect(badge.text()).toBe('Matriculado')
    expect(badge.find('svg').exists()).toBe(true)
    expect(badge.classes().some((c) => c.startsWith('bg-'))).toBe(false)
  })
})

describe('CatalogCourseCard — espaço e profundidade', () => {
  it('respira mais: o conteúdo usa padding de 20px (p-5)', () => {
    expect(mountCard().get('h3').element.closest('.p-5')).not.toBeNull()
  })

  it('não usa borda nem divisória: sem border e sem border-t no cartão e no rodapé', () => {
    const w = mountCard({ owned: true })
    expect(w.find('.border-t').exists()).toBe(false)
    expect(w.get('.course-card').classes().some((c) => c.startsWith('border'))).toBe(false)
  })

  it('o cartão é um article focável por teclado', () => {
    const w = mountCard()
    expect(w.get('.course-card').element.tagName).toBe('ARTICLE')
    expect(w.get('.course-card').attributes('tabindex')).toBe('0')
  })

  it('Enter no cartão abre o detalhe, mas Enter em um botão interno não dispara duas vezes', async () => {
    const w = mountCard({ course: makeCourse({ price: 50 }) })
    await w.get('.course-card').trigger('keydown', { key: 'Enter' })
    expect(w.emitted('view-details')).toHaveLength(1)
    await w.get('.add-to-cart-button').trigger('keydown', { key: 'Enter' })
    expect(w.emitted('view-details')).toHaveLength(1)
  })

  it('a mídia tem um contorno interno fino para a capa não se perder no fundo', () => {
    expect(mountCard().find('.course-card__ring').exists()).toBe(true)
  })

  it('a capa da entidade (banner colorido) é escurecida, mas a imagem do curso nunca', () => {
    expect(mountCard().find('.bg-black\\/10').exists()).toBe(true)
    const withCover = mountCard({ course: makeCourse({ thumbnail_path: 'https://pub/capa.png' }) })
    expect(withCover.find('.bg-black\\/10').exists()).toBe(false)
  })
})

describe('CatalogCourseCard — uma ação principal', () => {
  it('comprar, matricular e continuar usam o mesmo botão de destaque (cor do tema)', () => {
    const buy = mountCard({ course: makeCourse({ price: 50 }) }).get('.add-to-cart-button')
    const enroll = mountCard().get('.enroll-button')
    const owned = mountCard({ owned: true }).get('[data-testid="owned-btn"]')
    expect(buy.exists()).toBe(true)
    expect(enroll.exists()).toBe(true)
    expect(owned.classes()).toContain('enroll-button')
  })
})

// A lista de desejos só existe no catálogo: a administração de cursos a desliga
describe('CatalogCourseCard — lista de desejos', () => {
  it('por padrão mostra o botão de lista de desejos (catálogo, busca e coleções)', () => {
    expect(mountCard().find('.wishlist-btn').exists()).toBe(true)
  })

  it('showWishlist=false esconde o botão', () => {
    expect(mountCard({ showWishlist: false }).find('.wishlist-btn').exists()).toBe(false)
  })

  it('sem o botão, o cartão não consulta a lista de desejos ao clicar', async () => {
    const w = mountCard({ showWishlist: false })
    await w.get('.course-card').trigger('click')
    expect(mockWishlistStore.toggleWishlist).not.toHaveBeenCalled()
    expect(w.emitted('view-details')).toHaveLength(1)
  })

  it('escondido, não atrapalha o selo de status no canto', () => {
    const w = mount(CatalogCourseCard, {
      props: { course: makeCourse(), showWishlist: false },
      slots: { badge: '<span data-testid="st">Ativo</span>' },
    })
    expect(w.find('[data-testid="st"]').exists()).toBe(true)
  })
})

// Na administração o card só informa: sem botões de compra/matrícula no rodapé
describe('CatalogCourseCard — sem ações no rodapé', () => {
  it('por padrão mostra Adicionar (pago) e Matricular (gratuito)', () => {
    expect(mountCard({ course: makeCourse({ price: 50 }) }).find('.add-to-cart-button').exists()).toBe(true)
    expect(mountCard().find('.enroll-button').exists()).toBe(true)
  })

  it('showActions=false esconde os botões, mas o preço continua visível', () => {
    const paid = mountCard({ course: makeCourse({ price: 50 }), showActions: false })
    expect(paid.find('.add-to-cart-button').exists()).toBe(false)
    expect(paid.text()).toContain('50,00')
    expect(paid.find('button.enroll-button').exists()).toBe(false)
  })

  it('curso gratuito sem ações mostra só "Gratuito"', () => {
    const free = mountCard({ showActions: false })
    expect(free.find('.enroll-button').exists()).toBe(false)
    expect(free.text()).toContain('Gratuito')
  })
})

// O preço fica logo abaixo do título
describe('CatalogCourseCard — preço abaixo do título', () => {
  const full = (extra = {}) =>
    makeCourse({ price: 99, lessons_count: 12, training: { name: 'Treinamento Exemplo', entity: { name: 'Acme' } }, ...extra })

  it('o preço fica no rodapé, à esquerda, e o botão à direita', () => {
    const w = mountCard({ course: full() })
    const footer = w.get('[data-testid="course-price"]').element.parentElement
    expect(footer.className).toContain('justify-between')
    expect(footer.firstElementChild.getAttribute('data-testid')).toBe('course-price')
    expect(footer.lastElementChild.className).toContain('add-to-cart-button')
  })

  it('o preço aparece uma só vez (no rodapé, não sob o título)', () => {
    const w = mountCard({ course: full() })
    expect(w.findAll('[data-testid="course-price"]')).toHaveLength(1)
    expect(w.get('h3').element.nextElementSibling?.getAttribute('data-testid')).not.toBe('course-price')
  })

  it('gratuito também fica no rodapé, ao lado de "Matricular"', () => {
    const w = mountCard({ course: full({ price: 0 }) })
    expect(w.get('[data-testid="course-price"]').text()).toBe('Gratuito')
    expect(w.get('.enroll-button').text()).toBe('Matricular')
  })

  it('o botão de comprar ou matricular é pequeno: não ocupa a largura do rodapé', () => {
    expect(mountCard({ course: full() }).get('.add-to-cart-button').classes()).not.toContain('w-full')
    expect(mountCard({ course: full({ price: 0 }) }).get('.enroll-button').classes()).not.toContain('w-full')
  })

  it('quem já está matriculado não vê o preço', () => {
    const w = mountCard({ course: full(), owned: true })
    expect(w.find('[data-testid="course-price"]').exists()).toBe(false)
    expect(w.text()).not.toContain('99,00')
  })

  it('na administração (sem ações) o preço continua e o rodapé some por inteiro', () => {
    const w = mountCard({ course: full(), showActions: false })
    expect(w.get('[data-testid="course-price"]').text()).toContain('99,00')
    expect(w.find('button.add-to-cart-button').exists()).toBe(false)
    expect(w.find('.mt-5').exists()).toBe(false)
  })

  it('com ações próprias da tela, o preço aparece abaixo do título e as ações no rodapé', () => {
    const w = mount(CatalogCourseCard, {
      props: { course: full() },
      slots: { actions: '<button class="custom-action">Editar</button>' },
    })
    expect(w.get('[data-testid="course-price"]').exists()).toBe(true)
    expect(w.get('.custom-action').exists()).toBe(true)
  })
})

// Menu de três pontos (editar / excluir) no canto superior direito
describe('CatalogCourseCard — menu de ações', () => {
  const mountMenu = (props = {}) =>
    mount(CatalogCourseCard, {
      props: { course: makeCourse(), showMenu: true, ...props },
      attachTo: document.body,
    })
  const btn = (w) => w.get('[data-testid="card-menu-btn"]')

  it('por padrão não há menu (catálogo e busca)', () => {
    expect(mountCard().find('[data-testid="card-menu-btn"]').exists()).toBe(false)
  })

  it('com showMenu mostra o botão de três pontos verticais, fechado, no canto superior direito', () => {
    const w = mountMenu()
    expect(btn(w).find('svg').findAll('circle')).toHaveLength(3)
    expect(w.find('[data-testid="card-menu"]').exists()).toBe(false)
    expect(btn(w).attributes('aria-haspopup')).toBe('menu')
    expect(btn(w).attributes('aria-expanded')).toBe('false')
    expect(btn(w).element.parentElement.className).toContain('right-0')
    expect(btn(w).element.parentElement.className).toContain('top-1')
  })

  it('clicar nos três pontos abre o menu com Editar e Excluir, sem abrir o curso', async () => {
    const w = mountMenu()
    await btn(w).trigger('click')
    expect(w.get('[data-testid="card-menu"]').attributes('role')).toBe('menu')
    expect(w.get('[data-testid="card-menu-edit"]').text()).toBe('Editar')
    expect(w.get('[data-testid="card-menu-delete"]').text()).toBe('Excluir')
    expect(btn(w).attributes('aria-expanded')).toBe('true')
    expect(w.emitted('view-details')).toBeUndefined()
  })

  it('clicar de novo nos três pontos fecha o menu', async () => {
    const w = mountMenu()
    await btn(w).trigger('click')
    await btn(w).trigger('click')
    expect(w.find('[data-testid="card-menu"]').exists()).toBe(false)
  })

  it('Editar emite edit, fecha o menu e não abre o curso', async () => {
    const w = mountMenu()
    await btn(w).trigger('click')
    await w.get('[data-testid="card-menu-edit"]').trigger('click')
    expect(w.emitted('edit')).toHaveLength(1)
    expect(w.emitted('delete')).toBeUndefined()
    expect(w.emitted('view-details')).toBeUndefined()
    expect(w.find('[data-testid="card-menu"]').exists()).toBe(false)
  })

  it('Excluir emite delete e fecha o menu', async () => {
    const w = mountMenu()
    await btn(w).trigger('click')
    await w.get('[data-testid="card-menu-delete"]').trigger('click')
    expect(w.emitted('delete')).toHaveLength(1)
    expect(w.emitted('edit')).toBeUndefined()
    expect(w.find('[data-testid="card-menu"]').exists()).toBe(false)
  })

  it('Excluir é o item em vermelho', async () => {
    const w = mountMenu()
    await btn(w).trigger('click')
    expect(w.get('[data-testid="card-menu-delete"]').classes()).toContain('card-menu__item--danger')
    expect(w.get('[data-testid="card-menu-edit"]').classes()).not.toContain('card-menu__item--danger')
  })

  it('os textos vêm das props (tradução)', async () => {
    const w = mountMenu({ menuLabel: 'Actions', editLabel: 'Edit', deleteLabel: 'Delete' })
    expect(btn(w).attributes('aria-label')).toBe('Actions')
    await btn(w).trigger('click')
    expect(w.get('[data-testid="card-menu-edit"]').text()).toBe('Edit')
    expect(w.get('[data-testid="card-menu-delete"]').text()).toBe('Delete')
  })

  it('clicar fora do menu o fecha', async () => {
    const w = mountMenu()
    await btn(w).trigger('click')
    document.body.click()
    await w.vm.$nextTick()
    expect(w.find('[data-testid="card-menu"]').exists()).toBe(false)
  })

  it('Esc fecha o menu', async () => {
    const w = mountMenu()
    await btn(w).trigger('click')
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    await w.vm.$nextTick()
    expect(w.find('[data-testid="card-menu"]').exists()).toBe(false)
  })

  it('outra tecla não fecha o menu', async () => {
    const w = mountMenu()
    await btn(w).trigger('click')
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'a' }))
    await w.vm.$nextTick()
    expect(w.find('[data-testid="card-menu"]').exists()).toBe(true)
  })

  it('clicar dentro do menu (fora dos itens) não o fecha', async () => {
    const w = mountMenu()
    await btn(w).trigger('click')
    await w.get('[data-testid="card-menu"]').trigger('click')
    expect(w.find('[data-testid="card-menu"]').exists()).toBe(true)
  })

  it('desmontar com o menu aberto remove os ouvintes do documento', async () => {
    const remove = vi.spyOn(document, 'removeEventListener')
    const w = mountMenu()
    await btn(w).trigger('click')
    w.unmount()
    expect(remove).toHaveBeenCalledWith('click', expect.any(Function), true)
    expect(remove).toHaveBeenCalledWith('keydown', expect.any(Function))
    remove.mockRestore()
  })

  it('o selo de status se afasta para não ficar sobre os três pontos', () => {
    const slots = { badge: '<span data-testid="st">Ativo</span>' }
    const com = mount(CatalogCourseCard, { props: { course: makeCourse(), showMenu: true }, slots })
    const sem = mount(CatalogCourseCard, { props: { course: makeCourse() }, slots })
    expect(com.get('[data-testid="st"]').element.parentElement.className).toContain('right-10')
    expect(sem.get('[data-testid="st"]').element.parentElement.className).toContain('right-3')
  })

  it('o clique no cartão continua abrindo o curso com o menu fechado', async () => {
    const w = mountMenu()
    await w.get('.course-card').trigger('click')
    expect(w.emitted('view-details')).toHaveLength(1)
  })
})

// Os três pontos: só no hover do cartão, sem fundo nem borda
describe('CatalogCourseCard — três pontos discretos', async () => {
  const { readFileSync } = await import('node:fs')
  const { resolve } = await import('node:path')
  const css = readFileSync(resolve(__dirname, '../CatalogCourseCard.vue'), 'utf8')
  const rule = (selector) => {
    const start = css.indexOf(selector + ' {')
    return start < 0 ? '' : css.slice(start, css.indexOf('}', start))
  }
  const menuBtn = (props = {}) =>
    mount(CatalogCourseCard, { props: { course: makeCourse(), showMenu: true, ...props } }).get('[data-testid="card-menu-btn"]')

  it('o botão não tem fundo, borda nem desfoque', () => {
    const r = rule('.card-menu-btn')
    expect(r).toContain('background: transparent')
    expect(r).toContain('border: 0')
    expect(r).not.toContain('backdrop-filter')
    expect(r).not.toContain('background-color')
  })

  it('nem o hover do botão ganha fundo', () => {
    expect(rule('.card-menu-btn:hover')).not.toContain('background')
  })

  it('com mouse, os pontos ficam invisíveis até o hover do cartão', () => {
    const start = css.indexOf('@media (hover: hover)')
    expect(start).toBeGreaterThan(-1)
    const block = css.slice(start, css.indexOf('</style>', start))
    expect(block).toContain('.card-menu-btn {\n    opacity: 0;')
    expect(block).toContain('.course-card:hover .card-menu-btn')
  })

  it('o teclado e o menu aberto também os mostram', () => {
    const block = css.slice(css.indexOf('@media (hover: hover)'))
    expect(block).toContain('.course-card:focus-within .card-menu-btn')
    expect(block).toContain(".card-menu-btn[aria-expanded='true']")
    expect(block).toContain('.card-menu-btn:focus-visible')
  })

  it('em telas de toque (sem hover) os pontos nunca ficam escondidos', () => {
    // a regra que zera a opacidade existe só dentro de @media (hover: hover)
    const antes = css.slice(0, css.indexOf('@media (hover: hover)'))
    expect(rule('.card-menu-btn')).not.toContain('opacity: 0')
    expect(antes.includes('.card-menu-btn {\n    opacity: 0')).toBe(false)
  })

  it('sobre a capa ou o banner colorido os pontos são brancos com um brilho escuro', () => {
    expect(menuBtn({ course: makeCourse({ thumbnail_path: 'https://pub/c.png' }), neutral: true }).classes()).toContain('card-menu-btn--on-image')
    expect(menuBtn({ neutral: false }).classes()).toContain('card-menu-btn--on-image')
    expect(rule('.card-menu-btn--on-image')).toContain('color: #ffffff')
    expect(rule('.card-menu-btn--on-image')).toContain('drop-shadow')
  })

  it('sobre o banner cinza neutro (sem capa) os pontos são escuros, para não sumirem', () => {
    const classes = menuBtn({ neutral: true }).classes()
    expect(classes).toContain('card-menu-btn--on-light')
    expect(classes).not.toContain('card-menu-btn--on-image')
  })
})

describe('CatalogCourseCard — instrutor', () => {
  const withInstructor = (instructor) => mountCard({ course: makeCourse({ instructor }) })

  it('mostra só o nome do instrutor, sem a legenda "Instrutor"', () => {
    const w = withInstructor({ id: 7, name: 'Ana Souza' })
    expect(w.get('[data-testid="instructor-name"]').text()).toBe('Ana Souza')
    expect(w.get('[data-testid="course-instructor"]').text()).not.toContain('Instrutor')
  })

  it('sem foto, o avatar mostra as iniciais', () => {
    const w = withInstructor({ id: 7, name: 'Ana Souza' })
    expect(w.get('[data-testid="instructor-avatar"]').text()).toBe('AS')
    expect(w.find('[data-testid="instructor-avatar"] img').exists()).toBe(false)
  })

  it('com foto, o avatar mostra a imagem', () => {
    const w = withInstructor({ id: 7, name: 'Ana Souza', photo: 'https://pub/ana.png' })
    expect(w.get('[data-testid="instructor-avatar"] img').attributes('src')).toBe('https://pub/ana.png')
  })

  it('sem instrutor, não desenha a linha', () => {
    expect(mountCard().find('[data-testid="course-instructor"]').exists()).toBe(false)
  })
})
