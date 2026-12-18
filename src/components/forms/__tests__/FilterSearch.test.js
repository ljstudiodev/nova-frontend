import { mount } from '@vue/test-utils'
import FilterSearch from '@/components/forms/FilterSearch.vue'

const mountSearch = (props = {}) => mount(FilterSearch, { props: { modelValue: '', placeholder: 'Buscar clientes', ...props } })
const input = (w) => w.get('[data-testid="filter-search-input"]')

describe('FilterSearch', () => {
  it('mostra a lupa e o campo com o placeholder', () => {
    const w = mountSearch()
    expect(w.find('svg').exists()).toBe(true)
    expect(input(w).attributes('placeholder')).toBe('Buscar clientes')
  })

  it('o campo tem cantos arredondados', () => {
    expect(input(mountSearch()).classes()).toContain('rounded-md')
  })

  it('mostra o valor recebido', () => {
    expect(input(mountSearch({ modelValue: 'acme' })).element.value).toBe('acme')
  })

  it('emite update:modelValue e input ao digitar', async () => {
    const w = mountSearch()
    await input(w).setValue('acme')
    expect(w.emitted('update:modelValue')[0]).toEqual(['acme'])
    expect(w.emitted('input')[0]).toEqual(['acme'])
  })

  it('o rótulo para leitor de tela usa label ou, sem ele, o placeholder', () => {
    expect(mountSearch({ label: 'Nome' }).get('.sr-only').text()).toBe('Nome')
    expect(mountSearch().get('.sr-only').text()).toBe('Buscar clientes')
  })

  it('o botão de limpar só aparece com texto e zera a busca', async () => {
    expect(mountSearch().find('[data-testid="filter-search-clear"]').exists()).toBe(false)
    const w = mountSearch({ modelValue: 'acme' })
    await w.get('[data-testid="filter-search-clear"]').trigger('click')
    expect(w.emitted('update:modelValue')[0]).toEqual([''])
    expect(w.emitted('input')[0]).toEqual([''])
  })
})
