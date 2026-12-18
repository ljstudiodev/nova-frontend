import { mount } from '@vue/test-utils'
import Pagination from '@/components/tables/Pagination.vue'

vi.mock('@/components/buttons/BaseButton.vue', () => ({
  default: { template: '<button><slot /></button>', props: ['text', 'variant', 'size', 'disabled'] },
}))

const mountPagination = (props = {}) =>
  mount(Pagination, {
    props: { currentPage: 1, totalPages: 10, total: 100, ...props },
  })

describe('Pagination', () => {
  // ─── visibilidade ─────────────────────────────────────────────────────────

  it('não renderiza quando totalPages <= 1', () => {
    const wrapper = mountPagination({ totalPages: 1, total: 5 })
    expect(wrapper.find('div').exists()).toBe(false)
  })

  it('renderiza quando totalPages > 1', () => {
    const wrapper = mountPagination()
    expect(wrapper.find('div').exists()).toBe(true)
  })

  // ─── startItem / endItem ───────────────────────────────────────────────────

  it('startItem: (currentPage - 1) * perPage + 1', () => {
    const wrapper = mountPagination({ currentPage: 3, perPage: 10, total: 100 })
    expect(wrapper.text()).toContain('21')
  })

  it('endItem: min(currentPage * perPage, total)', () => {
    const wrapper = mountPagination({ currentPage: 10, perPage: 10, total: 95 })
    expect(wrapper.text()).toContain('95')
  })

  it('endItem não ultrapassa total', () => {
    const wrapper = mountPagination({ currentPage: 2, perPage: 10, total: 15 })
    expect(wrapper.text()).toContain('15')
  })

  // ─── visiblePages — poucas páginas ────────────────────────────────────────

  it('exibe todas as páginas quando totalPages <= maxVisiblePages', () => {
    const wrapper = mountPagination({ totalPages: 5, total: 50, currentPage: 3 })
    expect(wrapper.text()).toContain('1')
    expect(wrapper.text()).toContain('5')
    expect(wrapper.text()).not.toContain('...')
  })

  // ─── visiblePages — muitas páginas ────────────────────────────────────────

  it('inclui "..." quando há páginas ocultas no início', () => {
    const wrapper = mountPagination({ totalPages: 20, total: 200, currentPage: 10 })
    expect(wrapper.text()).toContain('...')
  })

  it('sempre inclui a primeira e a última página', () => {
    const wrapper = mountPagination({ totalPages: 20, total: 200, currentPage: 10 })
    expect(wrapper.text()).toContain('1')
    expect(wrapper.text()).toContain('20')
  })

  it('não usa "..." quando currentPage está nas primeiras páginas', () => {
    const wrapper = mountPagination({ totalPages: 10, total: 100, currentPage: 2 })
    const text = wrapper.text()
    const dots = (text.match(/\.\.\./g) || []).length
    expect(dots).toBeLessThanOrEqual(1)
  })

  // ─── goToPage / emissão ───────────────────────────────────────────────────

  it('emite page-change ao clicar no botão próximo', async () => {
    const wrapper = mountPagination({ currentPage: 2, totalPages: 5, total: 50 })
    const buttons = wrapper.findAll('button')
    const nextBtn = buttons[buttons.length - 1]
    await nextBtn.trigger('click')
    expect(wrapper.emitted('page-change')).toBeTruthy()
    expect(wrapper.emitted('page-change')[0]).toEqual([3])
  })

  it('emite page-change ao clicar no botão anterior', async () => {
    const wrapper = mountPagination({ currentPage: 3, totalPages: 5, total: 50 })
    const prevBtn = wrapper.findAll('button')[0]
    await prevBtn.trigger('click')
    expect(wrapper.emitted('page-change')[0]).toEqual([2])
  })

  it('não emite page-change ao clicar em "..." (página desabilitada)', async () => {
    const wrapper = mountPagination({ totalPages: 20, total: 200, currentPage: 10 })
    const buttons = wrapper.findAll('button')
    const dotsBtn = buttons.find((b) => b.text() === '...')
    if (dotsBtn) {
      await dotsBtn.trigger('click')
      expect(wrapper.emitted('page-change')).toBeFalsy()
    }
  })
})
