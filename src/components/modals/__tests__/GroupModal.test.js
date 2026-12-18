import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { ref, reactive } from 'vue'
import { mount, flushPromises } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import GroupModal from '@/components/modals/GroupModal.vue'

const h = vi.hoisted(() => ({ formApi: null, membersApi: null }))

vi.mock('@/composables/useTenantColors', () => ({
  useTenantColors: vi.fn(() => ({ primaryColor: { value: '#112233' }, secondaryColor: { value: '#445566' } })),
}))
vi.mock('@/composables/useGroupForm', () => ({ useGroupForm: vi.fn(() => h.formApi) }))
vi.mock('@/composables/useGroupMembers', () => ({ useGroupMembers: vi.fn(() => h.membersApi) }))

const i18n = createI18n({ legacy: false, locale: 'pt', missingWarn: false, fallbackWarn: false, messages: { pt: {} } })

// O campo real depende do contexto do ModalBody; aqui só importa o que o modal liga a ele.
const FormInputStub = {
  name: 'FormInput',
  props: ['modelValue', 'label', 'error'],
  emits: ['update:modelValue'],
  template: '<input data-testid="input" :data-label="label" :data-error="error" />',
}

const user = (id, extra = {}) => ({ id, name: `Pessoa ${id}`, email: `p${id}@x.com`, ...extra })
const pagination = (over = {}) => ({ total: 0, currentPage: 1, totalPages: 1, ...over })

function makeFormApi(over = {}) {
  return {
    form: reactive({ name: '' }),
    errors: ref({}),
    loading: ref(false),
    errorMessage: ref(''),
    successMessage: ref(''),
    isEditing: ref(false),
    save: vi.fn().mockResolvedValue(null),
    reset: vi.fn(),
    ...over,
  }
}

function makeMembersApi(over = {}) {
  return {
    currentMembers: ref([]),
    currentMembersPagination: ref(pagination()),
    loadingMembers: ref(false),
    searchQuery: ref('x'),
    searchResults: ref([]),
    searchPagination: ref(pagination()),
    loadingSearch: ref(false),
    mutatingUserId: ref(null),
    errorMessage: ref(''),
    loadCurrentMembers: vi.fn(),
    searchUsers: vi.fn(),
    isMemberOf: vi.fn(() => false),
    addMember: vi.fn(),
    removeMember: vi.fn(),
    ...over,
  }
}

function mountModal(props = {}) {
  return mount(GroupModal, {
    props: { isOpen: true, group: null, ...props },
    global: { plugins: [i18n], stubs: { FormInput: FormInputStub } },
  })
}

const saveNameButton = (w) => w.find('button.submit-button')
const closeButton = (w) => w.findAll('button').find((b) => b.text() === 'groups_manage.close')
const buttonByText = (w, text) => w.findAll('button').filter((b) => b.text() === text)

beforeEach(() => {
  vi.clearAllMocks()
  h.formApi = makeFormApi()
  h.membersApi = makeMembersApi()
})

afterEach(() => {
  vi.useRealTimers()
})

describe('GroupModal — exibição', () => {
  it('fechado não renderiza', () => {
    expect(mountModal({ isOpen: false }).find('.modal-header').exists()).toBe(false)
  })

  it('novo grupo: título e botão de criação, e a dica de salvar primeiro no lugar dos membros', () => {
    const w = mountModal()
    expect(w.find('h2').text()).toBe('groups_manage.modal_create_title')
    expect(saveNameButton(w).text()).toBe('groups_manage.add')
    expect(w.text()).toContain('groups_manage.save_group_first_hint')
    expect(w.text()).not.toContain('groups_manage.field_members')
  })

  it('grupo existente: título e botão de edição, e a área de membros no lugar da dica', () => {
    h.formApi = makeFormApi({ isEditing: ref(true) })
    const w = mountModal({ group: { id: 7 } })
    expect(w.find('h2').text()).toBe('groups_manage.modal_edit_title')
    expect(saveNameButton(w).text()).toBe('groups_manage.save')
    expect(w.text()).not.toContain('groups_manage.save_group_first_hint')
    expect(w.text()).toContain('groups_manage.field_members')
  })

  it('mostra "salvando" e bloqueia o botão durante o envio', () => {
    h.formApi = makeFormApi({ loading: ref(true) })
    const w = mountModal()
    expect(saveNameButton(w).text()).toBe('groups_manage.saving')
    expect(saveNameButton(w).attributes('disabled')).toBeDefined()
  })

  it('mostra as mensagens de erro e sucesso do formulário e o erro dos membros', () => {
    h.formApi = makeFormApi({ errorMessage: ref('Nome em uso'), successMessage: ref('Grupo salvo') })
    h.membersApi = makeMembersApi({ errorMessage: ref('Falha ao listar') })
    const w = mountModal({ group: { id: 7 } })
    expect(w.text()).toContain('Nome em uso')
    expect(w.text()).toContain('Grupo salvo')
    expect(w.text()).toContain('Falha ao listar')
  })

  it('repassa o erro de validação ao campo nome', () => {
    h.formApi = makeFormApi({ errors: ref({ name: 'Obrigatório' }) })
    const w = mountModal()
    expect(w.find('[data-testid="input"]').attributes('data-error')).toBe('Obrigatório')
  })
})

describe('GroupModal — carregar membros ao abrir', () => {
  it('abrir um grupo existente carrega os membros e a primeira página de busca', async () => {
    const w = mountModal({ isOpen: false, group: { id: 7 } })
    expect(h.membersApi.loadCurrentMembers).not.toHaveBeenCalled()

    await w.setProps({ isOpen: true })

    expect(h.membersApi.loadCurrentMembers).toHaveBeenCalledWith(7, 1)
    expect(h.membersApi.searchQuery.value).toBe('')
    expect(h.membersApi.searchUsers).toHaveBeenCalledWith(1)
  })

  it('abrir um grupo novo não carrega nada', async () => {
    const w = mountModal({ isOpen: false })
    await w.setProps({ isOpen: true })
    expect(h.membersApi.loadCurrentMembers).not.toHaveBeenCalled()
    expect(h.membersApi.searchUsers).not.toHaveBeenCalled()
  })
})

describe('GroupModal — salvar o nome', () => {
  it('primeiro salvamento: avisa "saved", libera os membros e carrega a lista do novo grupo', async () => {
    h.formApi.save.mockResolvedValue(42)
    const w = mountModal()

    await saveNameButton(w).trigger('click')
    await flushPromises()

    expect(h.formApi.save).toHaveBeenCalledWith(undefined)
    expect(w.emitted('saved')).toHaveLength(1)
    expect(w.emitted('close')).toBeUndefined() // continua aberto para adicionar membros
    expect(w.text()).not.toContain('groups_manage.save_group_first_hint')
    expect(h.membersApi.loadCurrentMembers).toHaveBeenCalledWith(42, 1)
    expect(h.membersApi.searchUsers).toHaveBeenCalledWith(1)
  })

  it('depois de criar, as ações de membro usam o id recém-criado', async () => {
    h.formApi.save.mockResolvedValue(42)
    h.membersApi = makeMembersApi({ searchResults: ref([user(1)]) })
    const w = mountModal()
    await saveNameButton(w).trigger('click')
    await flushPromises()

    await buttonByText(w, 'groups_manage.add_member')[0].trigger('click')
    expect(h.membersApi.addMember).toHaveBeenCalledWith(42, expect.objectContaining({ id: 1 }))
  })

  it('editar um grupo existente salva com o id e não recarrega os membros', async () => {
    h.formApi = makeFormApi({ isEditing: ref(true), save: vi.fn().mockResolvedValue(7) })
    const w = mountModal({ group: { id: 7 } })

    await saveNameButton(w).trigger('click')
    await flushPromises()

    expect(h.formApi.save).toHaveBeenCalledWith(7)
    expect(w.emitted('saved')).toHaveLength(1)
    expect(h.membersApi.loadCurrentMembers).not.toHaveBeenCalled()
  })

  it('se o salvamento falhar, não avisa nem libera os membros', async () => {
    h.formApi.save.mockResolvedValue(null)
    const w = mountModal()

    await saveNameButton(w).trigger('click')
    await flushPromises()

    expect(w.emitted('saved')).toBeUndefined()
    expect(w.text()).toContain('groups_manage.save_group_first_hint')
    expect(h.membersApi.loadCurrentMembers).not.toHaveBeenCalled()
  })
})

describe('GroupModal — membros atuais', () => {
  const open = (membersOver = {}) => {
    h.membersApi = makeMembersApi(membersOver)
    return mountModal({ group: { id: 7 } })
  }

  it('lista nome e e-mail e mostra o total', () => {
    const w = open({
      currentMembers: ref([user(1), user(2)]),
      currentMembersPagination: ref(pagination({ total: 2 })),
    })
    expect(w.text()).toContain('Pessoa 1')
    expect(w.text()).toContain('p2@x.com')
    expect(w.text()).toContain('groups_manage.field_members (2)')
  })

  it('mostra o texto de carregando', () => {
    const w = open({ loadingMembers: ref(true) })
    expect(w.text()).toContain('groups_manage.loading_members')
    expect(w.text()).not.toContain('groups_manage.no_members_yet')
  })

  it('mostra o estado vazio quando não há membros', () => {
    expect(open().text()).toContain('groups_manage.no_members_yet')
  })

  it('remover chama removeMember com o id ativo e o usuário', async () => {
    const w = open({ currentMembers: ref([user(1)]) })
    await buttonByText(w, 'groups_manage.remove_member')[0].trigger('click')
    expect(h.membersApi.removeMember).toHaveBeenCalledWith(7, expect.objectContaining({ id: 1 }))
  })

  it('bloqueia o botão e mostra "salvando" no membro que está sendo alterado', () => {
    const w = open({ currentMembers: ref([user(1), user(2)]), mutatingUserId: ref(1) })
    const rows = w.findAll('.px-4.py-2\\.5')
    expect(rows[0].find('button').text()).toBe('groups_manage.saving')
    expect(rows[0].find('button').attributes('disabled')).toBeDefined()
    expect(rows[1].find('button').text()).toBe('groups_manage.remove_member')
    expect(rows[1].find('button').attributes('disabled')).toBeUndefined()
  })

  it('paginação: "anterior" desabilitado na primeira página e "próxima" carrega a seguinte', async () => {
    const w = open({
      currentMembers: ref([user(1)]),
      currentMembersPagination: ref(pagination({ total: 30, currentPage: 1, totalPages: 3 })),
    })
    const [prev, next] = [buttonByText(w, 'groups_manage.pagination_prev')[0], buttonByText(w, 'groups_manage.pagination_next')[0]]
    expect(prev.attributes('disabled')).toBeDefined()
    expect(w.text()).toContain('1 / 3')

    await next.trigger('click')
    expect(h.membersApi.loadCurrentMembers).toHaveBeenCalledWith(7, 2)
  })

  it('paginação: na última página "próxima" fica desabilitada e "anterior" volta uma página', async () => {
    const w = open({
      currentMembersPagination: ref(pagination({ total: 30, currentPage: 3, totalPages: 3 })),
    })
    expect(buttonByText(w, 'groups_manage.pagination_next')[0].attributes('disabled')).toBeDefined()
    await buttonByText(w, 'groups_manage.pagination_prev')[0].trigger('click')
    expect(h.membersApi.loadCurrentMembers).toHaveBeenCalledWith(7, 2)
  })

  it('sem mais de uma página, não mostra a paginação', () => {
    expect(open().text()).not.toContain('groups_manage.pagination_prev')
  })
})

describe('GroupModal — adicionar membros', () => {
  const open = (membersOver = {}) => {
    h.membersApi = makeMembersApi(membersOver)
    return mountModal({ group: { id: 7 } })
  }

  it('lista os resultados e adiciona com o id ativo', async () => {
    const w = open({ searchResults: ref([user(5)]) })
    expect(w.text()).toContain('Pessoa 5')
    await buttonByText(w, 'groups_manage.add_member')[0].trigger('click')
    expect(h.membersApi.addMember).toHaveBeenCalledWith(7, expect.objectContaining({ id: 5 }))
  })

  it('quem já é membro mostra o aviso e não tem botão de adicionar', () => {
    const w = open({ searchResults: ref([user(5)]), isMemberOf: vi.fn(() => true) })
    expect(w.text()).toContain('groups_manage.already_member')
    expect(buttonByText(w, 'groups_manage.add_member')).toHaveLength(0)
    expect(h.membersApi.isMemberOf).toHaveBeenCalledWith(expect.objectContaining({ id: 5 }), 7)
  })

  it('mostra carregando e o estado de nenhum usuário encontrado', () => {
    expect(open({ loadingSearch: ref(true) }).text()).toContain('groups_manage.loading_members')
    expect(open().text()).toContain('groups_manage.no_users_found')
  })

  it('paginação da busca avança com searchUsers', async () => {
    const w = open({
      searchResults: ref([user(5)]),
      searchPagination: ref(pagination({ currentPage: 1, totalPages: 2 })),
    })
    await buttonByText(w, 'groups_manage.pagination_next')[0].trigger('click')
    expect(h.membersApi.searchUsers).toHaveBeenCalledWith(2)
  })

  it('digitar na busca espera 400 ms e dispara uma única busca', async () => {
    vi.useFakeTimers()
    const w = open()
    const search = w.findAll('[data-testid="input"]').find((i) => i.attributes('data-label') === 'groups_manage.search_members_placeholder')

    await search.trigger('input')
    await search.trigger('input')
    vi.advanceTimersByTime(399)
    expect(h.membersApi.searchUsers).not.toHaveBeenCalled()

    vi.advanceTimersByTime(1)
    expect(h.membersApi.searchUsers).toHaveBeenCalledTimes(1)
    expect(h.membersApi.searchUsers).toHaveBeenCalledWith(1)
  })
})

describe('GroupModal — fechar', () => {
  it('o botão Fechar limpa o formulário e fecha', async () => {
    const w = mountModal()
    await closeButton(w).trigger('click')
    expect(h.formApi.reset).toHaveBeenCalledTimes(1)
    expect(w.emitted('close')).toHaveLength(1)
  })

  it('o X do cabeçalho também fecha', async () => {
    const w = mountModal()
    await w.find('.modal-header button').trigger('click')
    expect(w.emitted('close')).toHaveLength(1)
  })

  it('clicar fora do cartão não fecha', async () => {
    const w = mountModal()
    await w.find('.fixed.inset-0').trigger('click')
    expect(w.emitted('close')).toBeUndefined()
  })
})
