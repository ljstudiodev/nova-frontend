import { mount } from '@vue/test-utils'
import DataTable from '@/components/tables/DataTable.vue'

vi.mock('@/components/feedback/EmptyState.vue', () => ({
  default: { template: '<div class="empty-state" />', props: ['title', 'description', 'actionText', 'icon'] },
}))

const columns = [
  { key: 'id', label: 'ID' },
  { key: 'name', label: 'Nome' },
]

const mountTable = (props = {}) =>
  mount(DataTable, { props: { columns, data: [], ...props } })

describe('DataTable', () => {
  // ─── getNestedValue ────────────────────────────────────────────────────────

  it('acessa propriedade simples', () => {
    const wrapper = mountTable({ data: [{ id: 1, name: 'Alice' }] })
    expect(wrapper.text()).toContain('Alice')
  })

  it('acessa propriedade aninhada via dot-notation', () => {
    const cols = [{ key: 'address.city', label: 'Cidade' }]
    const data = [{ address: { city: 'São Paulo' } }]
    const wrapper = mountTable({ columns: cols, data })
    expect(wrapper.text()).toContain('São Paulo')
  })

  it('exibe "-" quando propriedade aninhada não existe', () => {
    const cols = [{ key: 'address.zip', label: 'CEP' }]
    const wrapper = mountTable({ columns: cols, data: [{ address: {} }] })
    expect(wrapper.text()).toContain('-')
  })

  // ─── getRowKey ─────────────────────────────────────────────────────────────

  it('usa item.id como rowKey padrão', () => {
    const data = [{ id: 42, name: 'Alice' }]
    const wrapper = mountTable({ data })
    const row = wrapper.find('tbody tr')
    expect(row.exists()).toBe(true)
  })

  it('aceita rowKey como string personalizada', () => {
    const data = [{ slug: 'alice', name: 'Alice' }]
    const wrapper = mountTable({ data, rowKey: 'slug' })
    expect(wrapper.find('tbody tr').exists()).toBe(true)
  })

  it('aceita rowKey como função', () => {
    const data = [{ id: 1, name: 'Alice' }]
    const wrapper = mountTable({ data, rowKey: (item) => `key-${item.id}` })
    expect(wrapper.find('tbody tr').exists()).toBe(true)
  })

  // ─── estado vazio ──────────────────────────────────────────────────────────

  it('renderiza EmptyState quando data está vazio', () => {
    const wrapper = mountTable({ data: [] })
    expect(wrapper.find('.empty-state').exists()).toBe(true)
  })

  it('não renderiza EmptyState quando há dados', () => {
    const wrapper = mountTable({ data: [{ id: 1, name: 'Alice' }] })
    expect(wrapper.find('.empty-state').exists()).toBe(false)
  })

  // ─── colunas ──────────────────────────────────────────────────────────────

  it('renderiza um th por coluna', () => {
    const wrapper = mountTable({ data: [] })
    expect(wrapper.findAll('th')).toHaveLength(columns.length)
  })
})
