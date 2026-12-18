import { mount } from '@vue/test-utils'
import { ref } from 'vue'
import FormSelect from '@/components/forms/FormSelect.vue'

vi.mock('@/composables/useTenantColors', () => ({
  useTenantColors: vi.fn(() => ({
    primaryColor: ref('#ff0000'),
    secondaryColor: ref('#000000'),
  })),
}))

const mockIsOpen = ref(true)
const mockFilterOptions = vi.fn((opts) => opts)

vi.mock('@/composables/useSelectSearch', () => ({
  useSelectSearch: vi.fn(() => ({
    isOpen: mockIsOpen,
    searchQuery: ref(''),
    dropdownStyle: ref({}),
    dropdownRef: ref(null),
    buttonRef: ref(null),
    teleportedRef: ref(null),
    searchInputRef: ref(null),
    toggleDropdown: vi.fn(),
    closeDropdown: vi.fn(),
    filterOptions: mockFilterOptions,
  })),
}))

const options = [
  { id: 1, name: 'Opção A' },
  { id: 2, name: 'Opção B' },
  { id: 3, name: 'Angular' },
]

const mountSelect = (props = {}) =>
  mount(FormSelect, {
    props: { options, ...props },
    global: { stubs: { Teleport: true } },
  })

describe('FormSelect', () => {
  // ─── displayValue ────────────────────────────────────────────────────────

  it('exibe placeholder quando nenhum valor selecionado', () => {
    const wrapper = mountSelect({ placeholder: 'Escolha...' })
    expect(wrapper.text()).toContain('Escolha...')
  })

  it('exibe o label da opção selecionada', () => {
    const wrapper = mountSelect({ modelValue: 2 })
    expect(wrapper.text()).toContain('Opção B')
  })

  // ─── selectedOption ───────────────────────────────────────────────────────

  it('selectedOption é null quando modelValue é null', () => {
    const wrapper = mountSelect({ modelValue: null })
    // placeholder indica que não há seleção
    expect(wrapper.text()).toContain('Selecione uma opção')
  })

  // ─── actualValueKey / actualLabelKey aliases ──────────────────────────────

  it('respeita valueKey como alias de optionValue', () => {
    const opts = [{ code: 'pt', label: 'Português' }]
    const wrapper = mountSelect({ options: opts, modelValue: 'pt', valueKey: 'code', labelKey: 'label' })
    expect(wrapper.text()).toContain('Português')
  })

  // ─── opções renderizadas ──────────────────────────────────────────────────

  it('renderiza todas as opções na lista', () => {
    const wrapper = mountSelect()
    expect(wrapper.findAll('.option-item')).toHaveLength(3)
  })

  it('exibe mensagem de "nenhuma opção" quando filteredOptions vazio', () => {
    mockFilterOptions.mockReturnValueOnce([])
    const wrapper = mountSelect()
    expect(wrapper.text()).toContain('Nenhuma opção encontrada')
  })

  // ─── selectOption → emit ──────────────────────────────────────────────────

  it('emite "update:modelValue" com o value da opção ao clicar', async () => {
    const wrapper = mountSelect()
    await wrapper.findAll('.option-item')[1].trigger('click')
    expect(wrapper.emitted('update:modelValue')?.[0]).toEqual([2])
  })

  it('emite "change" com o objeto da opção ao clicar', async () => {
    const wrapper = mountSelect()
    await wrapper.findAll('.option-item')[0].trigger('click')
    expect(wrapper.emitted('change')?.[0]).toEqual([{ id: 1, name: 'Opção A' }])
  })

  // ─── isSelected ──────────────────────────────────────────────────────────

  it('marca opção como selecionada quando corresponde ao modelValue', () => {
    const wrapper = mountSelect({ modelValue: 2 })
    expect(wrapper.findAll('.option-item')[1].html()).toContain('option-selected')
  })

  it('não marca outras opções como selecionadas', () => {
    const wrapper = mountSelect({ modelValue: 2 })
    expect(wrapper.findAll('.option-item')[0].html()).not.toContain('option-selected')
  })

  // ─── error / hint ─────────────────────────────────────────────────────────

  it('exibe mensagem de erro', () => {
    const wrapper = mountSelect({ error: 'Campo obrigatório' })
    expect(wrapper.text()).toContain('Campo obrigatório')
  })

  it('exibe hint quando não há erro', () => {
    const wrapper = mountSelect({ hint: 'Selecione com cuidado' })
    expect(wrapper.text()).toContain('Selecione com cuidado')
  })

  it('não exibe hint quando há erro', () => {
    const wrapper = mountSelect({ hint: 'Dica', error: 'Erro' })
    expect(wrapper.text()).not.toContain('Dica')
  })

  // ─── label / required ─────────────────────────────────────────────────────

  it('exibe label quando fornecido', () => {
    const wrapper = mountSelect({ label: 'Framework' })
    expect(wrapper.text()).toContain('Framework')
  })

  it('exibe asterisco quando required=true', () => {
    const wrapper = mountSelect({ label: 'Framework', required: true })
    expect(wrapper.find('span.text-red-600').exists()).toBe(true)
  })

  // ─── strings primitivas como opções ───────────────────────────────────────

  it('suporta options como array de strings', () => {
    const wrapper = mountSelect({ options: ['Opção A', 'Opção B'], modelValue: 'Opção A' })
    expect(wrapper.text()).toContain('Opção A')
  })

  // ─── floating + icon ─────────────────────────────────────────────────────

  it('floating: o rótulo fica dentro do botão e não há rótulo externo', () => {
    const wrapper = mountSelect({ label: 'Perfil', floating: true })
    expect(wrapper.find('label').exists()).toBe(false)
    expect(wrapper.find('.dropdown-button .float-label').text()).toContain('Perfil')
  })

  it('floating: o rótulo sobe quando há valor selecionado', () => {
    const wrapper = mountSelect({ label: 'Perfil', floating: true, modelValue: 2 })
    expect(wrapper.find('.float-label').classes()).toContain('float-label-up')
    expect(wrapper.find('.dropdown-button').text()).toContain('Opção B')
  })

  it('floating: sem valor, o rótulo fica no centro e o placeholder não é exibido', () => {
    mockIsOpen.value = false
    const wrapper = mountSelect({ label: 'Perfil', floating: true, placeholder: 'Selecione' })
    expect(wrapper.find('.float-label').classes()).not.toContain('float-label-up')
    expect(wrapper.find('.dropdown-button').text()).not.toContain('Selecione')
  })

  it('floating: usa o placeholder como rótulo quando não há label', () => {
    const wrapper = mountSelect({ floating: true, placeholder: 'Escolha' })
    expect(wrapper.find('.float-label').text()).toContain('Escolha')
  })

  it('renderiza o ícone e reserva espaço à esquerda', () => {
    const wrapper = mountSelect({ icon: 'M0 0h24' })
    expect(wrapper.find('.dropdown-button path[d="M0 0h24"]').exists()).toBe(true)
    expect(wrapper.find('.dropdown-button').classes()).toContain('pl-11')
  })

  it('flat: botão sem borda visível, com sombra e rótulo flat-label', () => {
    const wrapper = mountSelect({ label: 'Perfil', floating: true, flat: true })
    const btn = wrapper.find('.dropdown-button')
    expect(btn.classes()).toContain('border-transparent')
    expect(btn.classes()).toContain('shadow-sm')
    expect(wrapper.find('.float-label').classes()).toContain('flat-label')
  })
})
