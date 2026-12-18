import { describe, it, expect, vi } from 'vitest'
import { ref } from 'vue'
import { mount } from '@vue/test-utils'
import CourseCollection from '@/components/widgets/CourseCollection.vue'

vi.mock('@/composables/useTenantColors', () => ({
  useTenantColors: vi.fn(() => ({ primaryColor: ref('#000000') })),
}))
vi.mock('@/stores/wishlist.store', () => ({
  useWishlistStore: vi.fn(() => ({
    isInWishlist: vi.fn().mockReturnValue(false),
    isToggling: vi.fn().mockReturnValue(false),
    toggleWishlist: vi.fn(),
  })),
}))

const stubs = {
  PageHeader: { props: ['title', 'subtitle'], template: '<h1 data-testid="header">{{ title }} | {{ subtitle }}</h1>' },
  LoadingSpinner: { template: '<div data-testid="spinner" />' },
  AlertBox: { props: ['message'], template: '<div data-testid="alert">{{ message }}</div>' },
  EmptyState: { props: ['title', 'description'], template: '<div data-testid="empty">{{ title }} / {{ description }}</div>' },
  Pagination: {
    props: ['currentPage', 'totalPages'],
    emits: ['page-change'],
    template: '<button data-testid="pagination" @click="$emit(\'page-change\', 2)">{{ currentPage }}/{{ totalPages }}</button>',
  },
}

const courses = [
  { id: 1, name: 'Vue Avançado', price: 0, training: null },
  { id: 2, name: 'React Básico', price: 90, training: null },
]

const mountIt = (props = {}, slots = {}) =>
  mount(CourseCollection, {
    props: { title: 'Título', subtitle: 'Sub', emptyTitle: 'Vazio', emptyDescription: 'Nada', ...props },
    slots,
    global: { stubs },
  })

describe('CourseCollection — estados', () => {
  it('mostra o cabeçalho com título e subtítulo', () => {
    expect(mountIt({ courses }).find('[data-testid="header"]').text()).toBe('Título | Sub')
  })

  it('carregando: só o spinner', () => {
    const w = mountIt({ loading: true, courses })
    expect(w.find('[data-testid="spinner"]').exists()).toBe(true)
    expect(w.find('[data-testid="collection-grid"]').exists()).toBe(false)
  })

  it('com erro: mostra o alerta e não a grade', () => {
    const w = mountIt({ error: 'Falhou', courses })
    expect(w.find('[data-testid="alert"]').text()).toBe('Falhou')
    expect(w.find('[data-testid="collection-grid"]').exists()).toBe(false)
  })

  it('sem cursos: estado vazio com os textos recebidos', () => {
    const w = mountIt({ courses: [] })
    expect(w.find('[data-testid="empty"]').text()).toBe('Vazio / Nada')
    expect(w.find('[data-testid="collection-grid"]').exists()).toBe(false)
  })

  it('com cursos: um card por curso', () => {
    const w = mountIt({ courses })
    expect(w.find('[data-testid="collection-grid"]').exists()).toBe(true)
    expect(w.text()).toContain('Vue Avançado')
    expect(w.text()).toContain('React Básico')
  })
})

describe('CourseCollection — paginação', () => {
  it('só aparece com mais de uma página e emite page-change', async () => {
    const one = mountIt({ courses, pagination: { current_page: 1, last_page: 1, per_page: 12, total: 2 } })
    expect(one.find('[data-testid="pagination"]').exists()).toBe(false)

    const many = mountIt({ courses, pagination: { current_page: 1, last_page: 3, per_page: 12, total: 30 } })
    expect(many.find('[data-testid="pagination"]').text()).toBe('1/3')
    await many.find('[data-testid="pagination"]').trigger('click')
    expect(many.emitted('page-change')[0]).toEqual([2])
  })

  it('sem objeto de paginação não quebra', () => {
    expect(() => mountIt({ courses, pagination: null })).not.toThrow()
  })
})

describe('CourseCollection — cards e eventos', () => {
  it('card neutro: banner cinza, sem a cor da entidade', () => {
    const w = mountIt({ courses })
    expect(w.find('.relative.aspect-video').classes()).toContain('bg-zinc-100')
  })

  it('clicar no card emite view-details com o curso', async () => {
    const w = mountIt({ courses })
    await w.find('.course-card').trigger('click')
    expect(w.emitted('view-details')[0][0]).toMatchObject({ id: 1 })
  })

  it('marca como matriculado quando isEnrolled devolve true', () => {
    const w = mountIt({ courses, isEnrolled: (id) => id === 1 })
    expect(w.findAll('[data-testid="owned-footer"]')).toHaveLength(1)
  })
})

describe('CourseCollection — filtros', () => {
  it('sem slot de filtros não reserva espaço', () => {
    expect(mountIt({ courses }).find('[data-testid="collection-filters"]').exists()).toBe(false)
  })

  it('renderiza o slot de filtros acima da grade', () => {
    const w = mountIt({ courses }, { filters: '<span data-testid="my-filter">período</span>' })
    expect(w.find('[data-testid="collection-filters"] [data-testid="my-filter"]').exists()).toBe(true)
  })
})
