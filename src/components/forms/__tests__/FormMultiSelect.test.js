import { mount } from '@vue/test-utils'
import { ref } from 'vue'
import FormMultiSelect from '@/components/forms/FormMultiSelect.vue'

vi.mock('@/composables/useTenantColors', () => ({
  useTenantColors: vi.fn(() => ({ primaryColor: ref('#ff0000'), secondaryColor: ref('#000000') })),
}))

const mockIsOpen = ref(true)
const mockToggle = vi.fn()

vi.mock('@/composables/useSelectSearch', () => ({
  useSelectSearch: vi.fn(() => ({
    isOpen: mockIsOpen,
    searchQuery: ref(''),
    dropdownStyle: ref({}),
    dropdownRef: ref(null),
    buttonRef: ref(null),
    teleportedRef: ref(null),
    searchInputRef: ref(null),
    toggleDropdown: mockToggle,
    closeDropdown: vi.fn(),
    filterOptions: (opts) => opts,
  })),
}))

const options = [
  { id: 1, name: 'Alpha' },
  { id: 2, name: 'Beta' },
  { id: 3, name: 'Gamma' },
]

const mountSelect = (props = {}) =>
  mount(FormMultiSelect, {
    props: { options, modelValue: [], ...props },
    global: { stubs: { Teleport: true } },
  })

beforeEach(() => {
  mockIsOpen.value = true
  mockToggle.mockClear()
})

describe('FormMultiSelect', () => {
  it('exibe o placeholder quando nada está selecionado', () => {
    const w = mountSelect({ placeholder: 'Escolha...' })
    expect(w.text()).toContain('Escolha...')
    expect(w.findAll('[data-testid="multiselect-chip"]')).toHaveLength(0)
  })

  it('exibe um chip para cada item selecionado', () => {
    const w = mountSelect({ modelValue: [1, 3] })
    const chips = w.findAll('[data-testid="multiselect-chip"]')
    expect(chips.map((c) => c.text())).toEqual(['Alpha', 'Gamma'])
  })

  it('ignora valores que não existem nas opções', () => {
    const w = mountSelect({ modelValue: [99, 2] })
    expect(w.findAll('[data-testid="multiselect-chip"]')).toHaveLength(1)
  })

  it('adiciona um item ao clicar em uma opção não selecionada', async () => {
    const w = mountSelect({ modelValue: [1] })
    await w.findAll('[data-testid="multiselect-option"]')[1].trigger('click')
    expect(w.emitted('update:modelValue')[0]).toEqual([[1, 2]])
  })

  it('remove um item ao clicar em uma opção já selecionada', async () => {
    const w = mountSelect({ modelValue: [1, 2] })
    await w.findAll('[data-testid="multiselect-option"]')[0].trigger('click')
    expect(w.emitted('update:modelValue')[0]).toEqual([[2]])
  })

  it('mantém a lista aberta após selecionar', async () => {
    const w = mountSelect()
    await w.findAll('[data-testid="multiselect-option"]')[0].trigger('click')
    expect(mockIsOpen.value).toBe(true)
  })

  it('remove o item pelo X do chip sem alternar a lista', async () => {
    const w = mountSelect({ modelValue: [1, 2] })
    await w.findAll('[data-testid="multiselect-chip-remove"]')[0].trigger('click')
    expect(w.emitted('update:modelValue')[0]).toEqual([[2]])
    expect(mockToggle).not.toHaveBeenCalled()
  })

  it('marca as opções selecionadas com aria-selected', () => {
    const w = mountSelect({ modelValue: [2] })
    const flags = w.findAll('[data-testid="multiselect-option"]').map((o) => o.attributes('aria-selected'))
    expect(flags).toEqual(['false', 'true', 'false'])
  })

  it('clicar no campo alterna a lista', async () => {
    const w = mountSelect()
    await w.find('[data-testid="multiselect-trigger"]').trigger('click')
    expect(mockToggle).toHaveBeenCalledWith(false)
  })

  it('desabilitado: não altera a seleção e esconde o X dos chips', async () => {
    const w = mountSelect({ modelValue: [1], disabled: true })
    expect(w.findAll('[data-testid="multiselect-chip-remove"]')).toHaveLength(0)
    await w.findAll('[data-testid="multiselect-option"]')[1].trigger('click')
    expect(w.emitted('update:modelValue')).toBeUndefined()
  })

  it('mostra a mensagem de erro e a dica', () => {
    expect(mountSelect({ error: 'Inválido' }).text()).toContain('Inválido')
    const w = mountSelect({ hint: 'Ajuda' })
    expect(w.text()).toContain('Ajuda')
  })

  it('mostra mensagem quando não há opções', () => {
    const w = mountSelect({ options: [] })
    expect(w.text()).toContain('Nenhuma opção encontrada')
  })

  it('floating: o rótulo fica dentro do campo e sobe com itens selecionados', () => {
    mockIsOpen.value = false
    const vazio = mountSelect({ label: 'Grupos', floating: true })
    expect(vazio.find('label').exists()).toBe(false)
    expect(vazio.find('.float-label').text()).toContain('Grupos')
    expect(vazio.find('.float-label').classes()).not.toContain('float-label-up')
    expect(vazio.find('[data-testid="multiselect-trigger"]').text()).not.toContain('Selecione uma ou mais')

    const cheio = mountSelect({ label: 'Grupos', floating: true, modelValue: [1] })
    expect(cheio.find('.float-label').classes()).toContain('float-label-up')
  })

  it('renderiza o ícone e reserva espaço à esquerda', () => {
    const w = mountSelect({ icon: 'M0 0h24' })
    expect(w.find('[data-testid="multiselect-trigger"] path[d="M0 0h24"]').exists()).toBe(true)
    expect(w.find('[data-testid="multiselect-trigger"]').classes()).toContain('pl-11')
  })

  it('flat: campo sem borda visível, com sombra e rótulo flat-label', () => {
    mockIsOpen.value = false
    const w = mountSelect({ label: 'Grupos', floating: true, flat: true })
    const trigger = w.find('[data-testid="multiselect-trigger"]')
    expect(trigger.classes()).toContain('border-transparent')
    expect(trigger.classes()).toContain('shadow-sm')
    expect(w.find('.float-label').classes()).toContain('flat-label')
  })
})
