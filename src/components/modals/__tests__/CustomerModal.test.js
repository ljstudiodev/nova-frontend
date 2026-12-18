import { describe, it, expect, vi, beforeEach } from 'vitest'
import { ref, reactive } from 'vue'
import { mount, flushPromises } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import CustomerModal from '@/components/modals/CustomerModal.vue'

// ── Estado compartilhado dos mocks (hoisted: vi.mock é içado acima dos imports) ──
const h = vi.hoisted(() => ({
  permissions: null,
  formApi: null,
  formArgs: null,
}))

vi.mock('@/composables/useTenantColors', () => ({
  useTenantColors: vi.fn(() => ({ primaryColor: { value: '#112233' }, secondaryColor: { value: '#445566' } })),
}))

vi.mock('@/stores/auth.store', () => ({ useAuthStore: vi.fn(() => ({ user: { id: 1 } })) }))

vi.mock('@/composables/useCustomerPermissions', () => ({
  useCustomerPermissions: vi.fn(() => h.permissions),
}))

vi.mock('@/composables/useCustomerForm', () => ({
  useCustomerForm: vi.fn((customer, options) => {
    h.formArgs = { customer, options }
    return h.formApi
  }),
}))

vi.mock('@/services/tenant.service', () => ({ default: { list: vi.fn() } }))
vi.mock('@/services/country.service', () => ({ default: { list: vi.fn() } }))

import tenantService from '@/services/tenant.service'
import countryService from '@/services/country.service'

const i18n = createI18n({
  legacy: false,
  locale: 'pt',
  missingWarn: false,
  fallbackWarn: false,
  messages: { pt: {} },
})

// FormInput/FormSelect reais dependem do contexto do ModalBody; aqui só importa o que o modal passa a eles.
const FormInputStub = {
  name: 'FormInput',
  props: ['modelValue', 'label', 'error', 'hint', 'disabled', 'required'],
  template: '<input data-testid="input" :data-label="label" :data-error="error" :data-hint="hint" :disabled="disabled" :data-required="required" />',
}
const FormSelectStub = {
  name: 'FormSelect',
  props: ['modelValue', 'label', 'options', 'disabled', 'required', 'hint'],
  template: '<div data-testid="select" :data-label="label" :data-count="options?.length" :data-disabled="disabled" :data-hint="hint" />',
}

function makeFormApi(overrides = {}) {
  return {
    form: reactive({ company_alias: '', company_name: '', tenant_id: null }),
    errors: ref({}),
    loading: ref(false),
    errorMessage: ref(''),
    successMessage: ref(''),
    isEditing: ref(false),
    save: vi.fn().mockResolvedValue(true),
    reset: vi.fn(),
    ...overrides,
  }
}

function mountModal(props = {}) {
  return mount(CustomerModal, {
    props: { isOpen: true, customer: null, ...props },
    global: {
      plugins: [i18n],
      stubs: { FormInput: FormInputStub, FormSelect: FormSelectStub },
    },
  })
}

const byLabel = (w, key) => w.findAll('[data-testid="input"]').find((i) => i.attributes('data-label') === key)
const saveButton = (w) => w.find('button.submit-button')
const cancelButton = (w) => w.findAll('button').find((b) => b.text() === 'customers_manage.cancel')

beforeEach(() => {
  vi.clearAllMocks()
  h.permissions = {
    canPickTenant: ref(true),
    canEditCompanyDoc: ref(true),
    fixedTenantId: ref(null),
  }
  h.formApi = makeFormApi()
  tenantService.list.mockResolvedValue([{ id: 1, name: 'Tenant A' }, { id: 2, name: 'Tenant B' }])
  countryService.list.mockResolvedValue([{ id: 10, name: 'Brasil' }])
})

describe('CustomerModal — exibição', () => {
  it('não renderiza nada quando fechado', () => {
    const w = mountModal({ isOpen: false })
    expect(w.find('.modal-header').exists()).toBe(false)
  })

  it('mostra o título de criação quando não está editando', () => {
    const w = mountModal()
    expect(w.find('h2').text()).toBe('customers_manage.modal_create_title')
    expect(saveButton(w).text()).toBe('customers_manage.add')
  })

  it('mostra o título e o botão de edição quando está editando', () => {
    h.formApi = makeFormApi({ isEditing: ref(true) })
    const w = mountModal({ customer: { id: 5 } })
    expect(w.find('h2').text()).toBe('customers_manage.modal_edit_title')
    expect(saveButton(w).text()).toBe('customers_manage.save')
  })

  it('repassa o cliente e as opções de permissão ao formulário', () => {
    mountModal({ customer: { id: 5 } })
    expect(h.formArgs.options.canEditCompanyDoc).toBe(h.permissions.canEditCompanyDoc)
    expect(h.formArgs.options.fixedTenantId).toBe(h.permissions.fixedTenantId)
    expect(h.formArgs.customer.value).toEqual({ id: 5 })
  })

  it('mostra as mensagens de erro e de sucesso', () => {
    h.formApi = makeFormApi({ errorMessage: ref('Falhou'), successMessage: ref('Salvo') })
    const w = mountModal()
    expect(w.text()).toContain('Falhou')
    expect(w.text()).toContain('Salvo')
  })

  it('mostra "salvando" e bloqueia os botões durante o envio', () => {
    h.formApi = makeFormApi({ loading: ref(true) })
    const w = mountModal()
    expect(saveButton(w).text()).toBe('customers_manage.saving')
    expect(saveButton(w).attributes('disabled')).toBeDefined()
    expect(cancelButton(w).attributes('disabled')).toBeDefined()
  })

  it('repassa os erros de validação aos campos', () => {
    h.formApi = makeFormApi({ errors: ref({ company_alias: 'Obrigatório' }) })
    const w = mountModal()
    expect(byLabel(w, 'customers_manage.field_company_alias').attributes('data-error')).toBe('Obrigatório')
  })
})

describe('CustomerModal — permissões', () => {
  it('Manager: o documento da empresa fica bloqueado e ganha a dica', () => {
    h.permissions.canEditCompanyDoc = ref(false)
    const w = mountModal()
    const doc = byLabel(w, 'customers_manage.field_company_doc')
    expect(doc.attributes('disabled')).toBeDefined()
    expect(doc.attributes('data-hint')).toBe('customers_manage.field_company_doc_locked')
  })

  it('Admin: o documento da empresa é editável, sem dica', () => {
    const w = mountModal()
    const doc = byLabel(w, 'customers_manage.field_company_doc')
    expect(doc.attributes('disabled')).toBeUndefined()
    expect(doc.attributes('data-hint') ?? '').toBe('')
  })

  it('mostra o seletor de organização para quem pode escolher', async () => {
    const w = mountModal()
    await flushPromises()
    const select = w.findAll('[data-testid="select"]').find((s) => s.attributes('data-label') === 'customers_manage.field_tenant')
    expect(select).toBeTruthy()
    expect(select.attributes('data-count')).toBe('2')
  })

  it('esconde o seletor e não chama a lista de organizações para Director e Manager', async () => {
    h.permissions.canPickTenant = ref(false)
    const w = mountModal()
    await flushPromises()
    expect(w.findAll('[data-testid="select"]').some((s) => s.attributes('data-label') === 'customers_manage.field_tenant')).toBe(false)
    expect(tenantService.list).not.toHaveBeenCalled()
  })

  it('ao editar, o seletor de organização fica bloqueado', async () => {
    h.formApi = makeFormApi({ isEditing: ref(true) })
    const w = mountModal({ customer: { id: 5 } })
    await flushPromises()
    const select = w.findAll('[data-testid="select"]').find((s) => s.attributes('data-label') === 'customers_manage.field_tenant')
    expect(select.attributes('data-disabled')).toBe('true')
    expect(select.attributes('data-hint')).toBe('customers_manage.field_tenant_locked')
  })
})

describe('CustomerModal — dados de referência', () => {
  it('carrega países e organizações ao montar já aberto', async () => {
    mountModal()
    await flushPromises()
    expect(countryService.list).toHaveBeenCalledTimes(1)
    expect(tenantService.list).toHaveBeenCalledTimes(1)
  })

  it('não carrega nada enquanto fechado e carrega ao abrir', async () => {
    const w = mountModal({ isOpen: false })
    await flushPromises()
    expect(countryService.list).not.toHaveBeenCalled()

    await w.setProps({ isOpen: true })
    await flushPromises()
    expect(countryService.list).toHaveBeenCalledTimes(1)
    expect(tenantService.list).toHaveBeenCalledTimes(1)
  })

  it('aceita a resposta paginada ({ data: [...] }) nas duas listas', async () => {
    countryService.list.mockResolvedValue({ data: [{ id: 1 }, { id: 2 }, { id: 3 }] })
    tenantService.list.mockResolvedValue({ data: [{ id: 1 }] })
    const w = mountModal()
    await flushPromises()
    const selects = w.findAll('[data-testid="select"]')
    const country = selects.find((s) => s.attributes('data-label') === 'customers_manage.field_country')
    const tenant = selects.find((s) => s.attributes('data-label') === 'customers_manage.field_tenant')
    expect(country.attributes('data-count')).toBe('3')
    expect(tenant.attributes('data-count')).toBe('1')
  })

  it('se a lista de países falhar, segue com a lista vazia sem quebrar', async () => {
    countryService.list.mockRejectedValue(new Error('rede'))
    const w = mountModal()
    await flushPromises()
    const country = w.findAll('[data-testid="select"]').find((s) => s.attributes('data-label') === 'customers_manage.field_country')
    expect(country.attributes('data-count')).toBe('0')
  })

  it('se a lista de organizações falhar, segue com a lista vazia sem quebrar', async () => {
    tenantService.list.mockRejectedValue(new Error('rede'))
    const w = mountModal()
    await flushPromises()
    const tenant = w.findAll('[data-testid="select"]').find((s) => s.attributes('data-label') === 'customers_manage.field_tenant')
    expect(tenant.attributes('data-count')).toBe('0')
    expect(tenant.attributes('data-disabled')).not.toBe('true')
  })

  it('ignora uma resposta que não é lista', async () => {
    countryService.list.mockResolvedValue({ data: { id: 1 } })
    const w = mountModal()
    await flushPromises()
    const country = w.findAll('[data-testid="select"]').find((s) => s.attributes('data-label') === 'customers_manage.field_country')
    expect(country.attributes('data-count')).toBe('0')
  })
})

describe('CustomerModal — ações', () => {
  it('salvar com sucesso envia o id do cliente, avisa "saved" e fecha', async () => {
    const w = mountModal({ customer: { id: 5 } })
    await saveButton(w).trigger('click')
    await flushPromises()

    expect(h.formApi.save).toHaveBeenCalledWith(5)
    expect(w.emitted('saved')).toHaveLength(1)
    expect(h.formApi.reset).toHaveBeenCalled()
    expect(w.emitted('close')).toHaveLength(1)
  })

  it('criar: salva sem id', async () => {
    const w = mountModal()
    await saveButton(w).trigger('click')
    await flushPromises()
    expect(h.formApi.save).toHaveBeenCalledWith(undefined)
  })

  it('salvar com falha mantém o modal aberto, sem "saved" nem "close"', async () => {
    h.formApi.save.mockResolvedValue(false)
    const w = mountModal()
    await saveButton(w).trigger('click')
    await flushPromises()

    expect(w.emitted('saved')).toBeUndefined()
    expect(w.emitted('close')).toBeUndefined()
    expect(h.formApi.reset).not.toHaveBeenCalled()
  })

  it('cancelar limpa o formulário e fecha', async () => {
    const w = mountModal()
    await cancelButton(w).trigger('click')
    expect(h.formApi.reset).toHaveBeenCalledTimes(1)
    expect(w.emitted('close')).toHaveLength(1)
    expect(h.formApi.save).not.toHaveBeenCalled()
  })

  it('o X do cabeçalho também fecha', async () => {
    const w = mountModal()
    await w.find('.modal-header button').trigger('click')
    expect(w.emitted('close')).toHaveLength(1)
  })

  it('não fecha ao clicar fora do cartão (regra do padrão de modais)', async () => {
    const w = mountModal()
    await w.find('.fixed.inset-0').trigger('click')
    expect(w.emitted('close')).toBeUndefined()
  })
})
