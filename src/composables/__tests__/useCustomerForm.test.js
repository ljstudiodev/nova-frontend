import { describe, it, expect, vi, beforeEach } from 'vitest'
import { ref } from 'vue'
import { useCustomerForm } from '../useCustomerForm'

vi.mock('@/services/customer.service', () => ({
  default: { create: vi.fn(), update: vi.fn() },
}))
import customerService from '@/services/customer.service'

const validForm = {
  tenant_id: 3,
  company_alias: 'Acme',
  company_name: 'Acme Ltda',
  company_doc: '12.345.678/0001-90',
  phone: '',
  site: '',
  country_id: 1,
  state: '',
  city: '',
  zipcode: '00000-000',
  address: 'Rua X, 100',
}

function makeForm(customer = null) {
  const customerProp = ref(customer)
  return { ...useCustomerForm(customerProp), customerProp }
}

beforeEach(() => vi.clearAllMocks())

describe('useCustomerForm – initial state', () => {
  it('starts in create mode with empty form', () => {
    const { form, isEditing } = makeForm()
    expect(form.value.company_name).toBe('')
    expect(isEditing.value).toBe(false)
  })

  it('populates form and sets isEditing when customer prop has value', () => {
    const { form, isEditing } = makeForm({
      company_alias: 'Acme',
      company_name: 'Acme Ltda',
      company_doc: '123',
      country: { id: 2, name: 'Brasil' },
      tenant: { id: 9, name: 'T' },
      zipcode: '11111-111',
      address: 'Rua Y',
    })
    expect(form.value.company_name).toBe('Acme Ltda')
    expect(form.value.country_id).toBe(2)
    expect(form.value.tenant_id).toBe(9)
    expect(isEditing.value).toBe(true)
  })

  it('defaults country_id/tenant_id to null when nested relations are absent', () => {
    const { form } = makeForm({ company_alias: 'X', company_name: 'X', company_doc: '1', zipcode: '1', address: '1' })
    expect(form.value.country_id).toBeNull()
    expect(form.value.tenant_id).toBeNull()
  })
})

describe('validateForm', () => {
  it('returns true when all required fields are valid', () => {
    const { form, validateForm } = makeForm()
    form.value = { ...validForm }
    expect(validateForm()).toBe(true)
  })

  it.each([
    ['company_alias', ''],
    ['company_name', ''],
    ['company_doc', ''],
    ['country_id', null],
    ['zipcode', ''],
    ['address', ''],
  ])('errors when %s is missing', (field, emptyValue) => {
    const { form, errors, validateForm } = makeForm()
    form.value = { ...validForm, [field]: emptyValue }
    expect(validateForm()).toBe(false)
    expect(errors.value[field]).toBeTruthy()
  })
})

describe('save – create mode', () => {
  it('exige o tenant na criação, sem chamar o backend', async () => {
    const { form, save, errors } = makeForm()
    form.value = { ...validForm, tenant_id: null }
    expect(await save(null)).toBe(false)
    expect(errors.value.tenant_id).toBeTruthy()
    expect(customerService.create).not.toHaveBeenCalled()
  })

  it('returns false when validation fails', async () => {
    const { save } = makeForm()
    const result = await save(null)
    expect(result).toBe(false)
    expect(customerService.create).not.toHaveBeenCalled()
  })

  it('calls customerService.create with the required fields', async () => {
    customerService.create.mockResolvedValue({ data: { id: 1 } })
    const { form, save } = makeForm()
    form.value = { ...validForm }
    const result = await save(null)
    expect(result).toBe(true)
    expect(customerService.create).toHaveBeenCalledWith({
      tenant_id: 3,
      company_alias: 'Acme',
      company_name: 'Acme Ltda',
      company_doc: '12.345.678/0001-90',
      country_id: 1,
      zipcode: '00000-000',
      address: 'Rua X, 100',
    })
  })

  it('includes optional fields only when filled', async () => {
    customerService.create.mockResolvedValue({ data: { id: 1 } })
    const { form, save } = makeForm()
    form.value = { ...validForm, phone: '11999999999', site: 'https://acme.com', state: 'SP', city: 'SP', tenant_id: 3 }
    await save(null)
    const [body] = customerService.create.mock.calls[0]
    expect(body).toMatchObject({ phone: '11999999999', site: 'https://acme.com', state: 'SP', city: 'SP', tenant_id: 3 })
  })

  it('sets successMessage on success', async () => {
    customerService.create.mockResolvedValue({ data: { id: 1 } })
    const { form, save, successMessage } = makeForm()
    form.value = { ...validForm }
    await save(null)
    expect(successMessage.value).toBeTruthy()
  })

  it('sets errorMessage and returns false on API failure', async () => {
    customerService.create.mockRejectedValue(new Error())
    const { form, save, errorMessage } = makeForm()
    form.value = { ...validForm }
    const result = await save(null)
    expect(result).toBe(false)
    expect(errorMessage.value).toBeTruthy()
  })

  it('sets loading false after completion', async () => {
    customerService.create.mockResolvedValue({ data: { id: 1 } })
    const { form, save, loading } = makeForm()
    form.value = { ...validForm }
    await save(null)
    expect(loading.value).toBe(false)
  })
})

describe('save – edit mode', () => {
  it('calls customerService.update with id and payload', async () => {
    customerService.update.mockResolvedValue({})
    const { form, save } = makeForm({
      company_alias: 'Old', company_name: 'Old Ltda', company_doc: '1', country: { id: 1 }, zipcode: '1', address: '1',
    })
    form.value = { ...validForm }
    const result = await save(3)
    expect(result).toBe(true)
    expect(customerService.update).toHaveBeenCalledWith(3, expect.objectContaining({ company_name: 'Acme Ltda' }))
  })

  it('nunca envia tenant_id no update (o backend o recusa), mesmo com o tenant carregado', async () => {
    customerService.update.mockResolvedValue({})
    const { form, save } = makeForm({
      tenant: { id: 5 }, company_alias: 'Old', company_name: 'Old Ltda', company_doc: '1', country: { id: 1 }, zipcode: '1', address: '1',
    })
    expect(form.value.tenant_id).toBe(5)
    await save(3)
    expect(customerService.update.mock.calls[0][1]).not.toHaveProperty('tenant_id')
  })

  it('editar sem tenant no formulário não é erro de validação', async () => {
    customerService.update.mockResolvedValue({})
    const { form, save, errors } = makeForm({
      company_alias: 'Old', company_name: 'Old Ltda', company_doc: '1', country: { id: 1 }, zipcode: '1', address: '1',
    })
    form.value = { ...validForm, tenant_id: null }
    expect(await save(3)).toBe(true)
    expect(errors.value.tenant_id).toBeUndefined()
  })

  it('merges field errors from API response', async () => {
    customerService.update.mockRejectedValue({
      response: { data: { errors: { company_doc: ['Já existe'] } } },
    })
    const { form, save, errors } = makeForm({
      company_alias: 'Old', company_name: 'Old Ltda', company_doc: '1', country: { id: 1 }, zipcode: '1', address: '1',
    })
    form.value = { ...validForm }
    await save(3)
    expect(errors.value.company_doc).toEqual(['Já existe'])
  })
})

describe('reset', () => {
  it('clears form and state', () => {
    const { form, reset, isEditing } = makeForm({
      company_alias: 'X', company_name: 'X', company_doc: '1', zipcode: '1', address: '1',
    })
    reset()
    expect(form.value.company_name).toBe('')
    expect(isEditing.value).toBe(false)
  })
})

// — Director (tenant fixo) e Manager (sem company_doc)
describe('opções por perfil', () => {
  const existing = {
    company_alias: 'Old', company_name: 'Old Ltda', company_doc: '1', country: { id: 1 }, zipcode: '1', address: '1',
  }

  it('Director criando: usa o tenant fixo no lugar do seletor', async () => {
    customerService.create.mockResolvedValue({})
    const { form, save, errors } = useCustomerForm(ref(null), { fixedTenantId: ref(7) })
    form.value = { ...validForm, tenant_id: null }
    expect(await save()).toBe(true)
    expect(errors.value.tenant_id).toBeUndefined()
    expect(customerService.create.mock.calls[0][0].tenant_id).toBe(7)
  })

  it('sem tenant escolhido nem fixo, criar continua exigindo o tenant', async () => {
    const { form, save, errors } = useCustomerForm(ref(null))
    form.value = { ...validForm, tenant_id: null }
    expect(await save()).toBe(false)
    expect(errors.value.tenant_id).toBeTruthy()
  })

  it('o tenant escolhido (Admin) tem prioridade sobre o fixo', async () => {
    customerService.create.mockResolvedValue({})
    const { form, save } = useCustomerForm(ref(null), { fixedTenantId: 7 })
    form.value = { ...validForm, tenant_id: 3 }
    await save()
    expect(customerService.create.mock.calls[0][0].tenant_id).toBe(3)
  })

  it('Director editando: não envia tenant_id', async () => {
    customerService.update.mockResolvedValue({})
    const { form, save } = useCustomerForm(ref({ ...existing, tenant: { id: 7 } }), { fixedTenantId: 7 })
    form.value = { ...form.value, company_alias: 'Novo' }
    await save(3)
    const payload = customerService.update.mock.calls[0][1]
    expect(payload).not.toHaveProperty('tenant_id')
    expect(payload.company_doc).toBe('1')
  })

  it('Manager editando: não envia company_doc (regra missing do backend)', async () => {
    customerService.update.mockResolvedValue({})
    const { save } = useCustomerForm(ref(existing), { canEditCompanyDoc: ref(false) })
    expect(await save(3)).toBe(true)
    const payload = customerService.update.mock.calls[0][1]
    expect(payload).not.toHaveProperty('company_doc')
    expect(payload).not.toHaveProperty('tenant_id')
    expect(payload.company_alias).toBe('Old')
  })

  it('Manager: documento vazio não bloqueia a edição (o campo está travado e não vai no corpo)', async () => {
    customerService.update.mockResolvedValue({})
    const { save } = useCustomerForm(ref({ ...existing, company_doc: '' }), { canEditCompanyDoc: false })
    expect(await save(3)).toBe(true)
  })

  it('quem pode editar o documento continua obrigado a preenchê-lo', async () => {
    const { save, errors } = useCustomerForm(ref({ ...existing, company_doc: '' }))
    expect(await save(3)).toBe(false)
    expect(errors.value.company_doc).toBeTruthy()
  })
})
