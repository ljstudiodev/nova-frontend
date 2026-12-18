import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { ref } from 'vue'
import CatalogCourseRow from '@/components/cards/CatalogCourseRow.vue'
import { useWishlistStore } from '@/stores/wishlist.store'

vi.mock('@/composables/useTenantColors', () => ({
  useTenantColors: vi.fn(() => ({ primaryColor: ref('#112233') })),
}))

vi.mock('@/stores/wishlist.store', () => ({ useWishlistStore: vi.fn() }))

let wishlist

beforeEach(() => {
  wishlist = {
    isInWishlist: vi.fn().mockReturnValue(false),
    isToggling: vi.fn().mockReturnValue(false),
    toggleWishlist: vi.fn().mockResolvedValue(undefined),
  }
  useWishlistStore.mockReturnValue(wishlist)
})

const makeCourse = (overrides = {}) => ({
  id: 1,
  name: 'Vue Avançado',
  price: 99,
  description: 'Aprenda Vue do zero ao avançado.',
  training: { name: 'Desenvolvimento' },
  instructor: { id: 7, name: 'Ana Souza' },
  ...overrides,
})

const mountRow = (course = makeCourse(), props = {}) =>
  mount(CatalogCourseRow, { props: { course, ...props } })

describe('CatalogCourseRow — conteúdo', () => {
  it('mostra categoria, título, descrição e instrutor', () => {
    const w = mountRow()
    expect(w.get('[data-testid="course-category"]').text()).toBe('Desenvolvimento')
    expect(w.get('h3').text()).toBe('Vue Avançado')
    expect(w.get('[data-testid="course-description"]').text()).toContain('Vue do zero')
    expect(w.get('[data-testid="course-instructor"]').text()).toContain('Ana Souza')
  })

  it('sem descrição, categoria ou instrutor, não desenha essas linhas', () => {
    const w = mountRow(makeCourse({ description: '', training: null, instructor: null }))
    expect(w.find('[data-testid="course-description"]').exists()).toBe(false)
    expect(w.find('[data-testid="course-category"]').exists()).toBe(false)
    expect(w.find('[data-testid="course-instructor"]').exists()).toBe(false)
  })

  it('avatar do instrutor: iniciais sem foto, imagem com foto', () => {
    expect(mountRow().get('[data-testid="instructor-avatar"]').text()).toBe('AS')
    const w = mountRow(makeCourse({ instructor: { id: 7, name: 'Ana Souza', photo: 'https://pub/ana.png' } }))
    expect(w.get('[data-testid="instructor-avatar"] img').attributes('src')).toBe('https://pub/ana.png')
  })

  it('sem capa mostra as iniciais do curso; com capa mostra só a imagem', () => {
    expect(mountRow().get('[data-testid="course-initials"]').text()).toBe('VA')
    const w = mountRow(makeCourse({ thumbnail_path: 'https://pub/capa.png' }))
    expect(w.get('[data-testid="course-cover-img"]').attributes('src')).toBe('https://pub/capa.png')
    expect(w.find('[data-testid="course-initials"]').exists()).toBe(false)
  })

  it('curso pago mostra o preço formatado; gratuito mostra "Gratuito"', () => {
    expect(mountRow().get('[data-testid="course-price"]').text()).toContain('99,00')
    expect(mountRow(makeCourse({ price: 0 })).get('[data-testid="course-price"]').text()).toBe('Gratuito')
  })
})

describe('CatalogCourseRow — ações', () => {
  it('clicar na linha emite view-details', async () => {
    const w = mountRow()
    await w.get('[data-testid="course-row"]').trigger('click')
    expect(w.emitted('view-details')).toHaveLength(1)
  })

  it('Enter na linha emite view-details', async () => {
    const w = mountRow()
    await w.get('[data-testid="course-row"]').trigger('keydown.enter')
    expect(w.emitted('view-details')).toHaveLength(1)
  })

  it('curso pago: "Adicionar" emite add-to-cart sem abrir o curso', async () => {
    const w = mountRow()
    await w.get('[data-testid="row-add-to-cart"]').trigger('click')
    expect(w.emitted('add-to-cart')).toHaveLength(1)
    expect(w.emitted('view-details')).toBeUndefined()
  })

  it('curso gratuito: "Matricular" emite enroll sem abrir o curso', async () => {
    const w = mountRow(makeCourse({ price: 0 }))
    expect(w.find('[data-testid="row-add-to-cart"]').exists()).toBe(false)
    await w.get('[data-testid="row-enroll"]').trigger('click')
    expect(w.emitted('enroll')).toHaveLength(1)
    expect(w.emitted('view-details')).toBeUndefined()
  })
})

describe('CatalogCourseRow — lista de desejos', () => {
  it('mostra o botão de salvar, desmarcado por padrão', () => {
    const btn = mountRow().get('[data-testid="row-wishlist"]')
    expect(btn.attributes('aria-pressed')).toBe('false')
    expect(btn.attributes('aria-label')).toBe('Salvar na lista de desejos')
  })

  it('curso já salvo aparece marcado e oferece remover', () => {
    wishlist.isInWishlist.mockReturnValue(true)
    const btn = mountRow().get('[data-testid="row-wishlist"]')
    expect(btn.attributes('aria-pressed')).toBe('true')
    expect(btn.attributes('aria-label')).toBe('Remover da lista de desejos')
    expect(btn.classes()).toContain('wishlist-icon--active')
  })

  it('clicar alterna na store, sem abrir o curso', async () => {
    const w = mountRow()
    await w.get('[data-testid="row-wishlist"]').trigger('click')
    expect(wishlist.toggleWishlist).toHaveBeenCalledWith(1)
    expect(w.emitted('view-details')).toBeUndefined()
  })

  it('falha da store não quebra o botão', async () => {
    wishlist.toggleWishlist.mockRejectedValue(new Error('x'))
    const w = mountRow()
    await w.get('[data-testid="row-wishlist"]').trigger('click')
    expect(w.find('[data-testid="row-wishlist"]').exists()).toBe(true)
  })

  it('fica desabilitado enquanto alterna', () => {
    wishlist.isToggling.mockReturnValue(true)
    expect(mountRow().get('[data-testid="row-wishlist"]').attributes('disabled')).toBeDefined()
  })

  it('showWishlist=false esconde o botão', () => {
    expect(mountRow(makeCourse(), { showWishlist: false }).find('[data-testid="row-wishlist"]').exists()).toBe(false)
  })
})
