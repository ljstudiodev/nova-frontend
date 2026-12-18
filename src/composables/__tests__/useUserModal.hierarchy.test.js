import { describe, it, expect, vi, beforeEach } from 'vitest'
import { ref } from 'vue'
import { useUserModal } from '../useUserModal'

vi.mock('@/services/user.service', () => ({ default: { update: vi.fn(), create: vi.fn() } }))
vi.mock('@/services/customer.service', () => ({ default: { list: vi.fn() } }))
vi.mock('@/services/tenant.service', () => ({ default: { list: vi.fn() } }))
vi.mock('@/services/preference.service', () => ({
  default: {
    getTrainingTypes: vi.fn(),
    getEntities: vi.fn(),
    listByUser: vi.fn(),
    createBatch: vi.fn(),
    delete: vi.fn(),
  },
}))
vi.mock('@/services/course.service', () => ({ default: { list: vi.fn() } }))
vi.mock('@/services/group.service', () => ({ default: { listPaginated: vi.fn() } }))

import userService from '@/services/user.service'
import customerService from '@/services/customer.service'
import tenantService from '@/services/tenant.service'
import preferenceService from '@/services/preference.service'
import groupService from '@/services/group.service'

function make(overrides = {}) {
  const { userRef = ref(null), ...rest } = overrides
  return useUserModal({
    userRef,
    isOpenRef: ref(false),
    onSaved: vi.fn(),
    onClose: vi.fn(),
    ...rest,
  })
}

const fillCreateForm = (form) => {
  form.value.name = 'Alice'
  form.value.email = 'alice@test.com'
  form.value.user_doc = '123'
  form.value.password = 'senha123'
  form.value.password_confirmation = 'senha123'
  form.value.role = 'Student'
}

beforeEach(() => {
  vi.clearAllMocks()
  groupService.listPaginated.mockResolvedValue({ data: [] })
  tenantService.list.mockResolvedValue({ data: [] })
  customerService.list.mockResolvedValue([{ id: 1, company_name: 'Acme' }])
  preferenceService.getTrainingTypes.mockResolvedValue([])
  preferenceService.getEntities.mockResolvedValue([])
})

// — hierarquia de tenant e customer por perfil
describe('useUserModal — quem carrega o quê', () => {
  it('Director: carrega os customers mas não chama tenants/list (restrito a Admin/Developer)', async () => {
    const { loadReferenceData, customers, tenants } = make({ loadCustomers: true, loadTenants: false })
    await loadReferenceData()
    expect(customerService.list).toHaveBeenCalledTimes(1)
    expect(tenantService.list).not.toHaveBeenCalled()
    expect(customers.value).toHaveLength(1)
    expect(tenants.value).toEqual([])
  })

  it('loadTenants aceita um ref e segue o valor atual', async () => {
    const flag = ref(false)
    const modal = make({ loadCustomers: true, loadTenants: flag })
    await modal.loadReferenceData()
    expect(tenantService.list).not.toHaveBeenCalled()
    flag.value = true
    await modal.loadReferenceData()
    expect(tenantService.list).toHaveBeenCalledTimes(1)
  })

  it('sem loadTenants, o tenant segue o loadCustomers (compatível com o comportamento anterior)', async () => {
    const off = make({ loadCustomers: false })
    await off.loadReferenceData()
    expect(tenantService.list).not.toHaveBeenCalled()

    const on = make({ loadCustomers: true })
    await on.loadReferenceData()
    expect(tenantService.list).toHaveBeenCalledTimes(1)
  })
})

describe('useUserModal — setRole', () => {
  it('Admin: limpa tenant e customer ao criar', () => {
    const { form, setRole } = make()
    form.value.tenant_id = 2
    form.value.customer_id = 4
    setRole('Admin')
    expect(form.value.role).toBe('Admin')
    expect(form.value.tenant_id).toBeNull()
    expect(form.value.customer_id).toBeNull()
  })

  it('Director: limpa o customer e mantém o tenant', () => {
    const { form, setRole } = make()
    form.value.tenant_id = 2
    form.value.customer_id = 4
    setRole('Director')
    expect(form.value.customer_id).toBeNull()
    expect(form.value.tenant_id).toBe(2)
  })

  it('Manager, Trainer e Student mantêm tenant e customer', () => {
    for (const role of ['Manager', 'Trainer', 'Student']) {
      const { form, setRole } = make()
      form.value.tenant_id = 2
      form.value.customer_id = 4
      setRole(role)
      expect(form.value.tenant_id).toBe(2)
      expect(form.value.customer_id).toBe(4)
    }
  })

  it('na edição o tenant não é limpo (ele nem vai no corpo), mas o customer sim', () => {
    const userRef = ref({
      id: 7, name: 'B', email: 'b@t.com', user_doc: '1',
      roles: [{ name: 'Manager' }], customer: { id: 4 }, tenant: { id: 2 },
    })
    const { form, setRole } = make({ userRef })
    setRole('Admin')
    expect(form.value.customer_id).toBeNull()
    expect(form.value.tenant_id).toBe(2)
  })

  it('apaga os erros de hierarquia da escolha anterior e preserva os demais', () => {
    const { form, errors, setRole } = make()
    errors.value = { customer_id: 'x', tenant_id: 'y', name: 'z' }
    setRole('Student')
    expect(errors.value).toEqual({ name: 'z' })
    expect(form.value.role).toBe('Student')
  })
})

describe('useUserModal — salvar com a hierarquia', () => {
  it('Director criando Manager sem customer: a validação local bloqueia, sem chamar o backend', async () => {
    const modal = make({ actorRole: 'director' })
    fillCreateForm(modal.form)
    modal.setRole('Manager')
    await modal.handleSave()
    expect(modal.errors.value.customer_id).toBeTruthy()
    expect(userService.create).not.toHaveBeenCalled()
  })

  it('Director criando Manager com customer: envia o customer', async () => {
    userService.create.mockResolvedValue({ data: { id: 10 } })
    const modal = make({ actorRole: 'director' })
    fillCreateForm(modal.form)
    modal.setRole('Manager')
    modal.form.value.customer_id = 1
    await modal.handleSave()
    expect(userService.create.mock.calls[0][0]).toMatchObject({ role: 'Manager', customer_id: 1 })
  })

  it('Admin criando Admin: o corpo não leva tenant e o customer vai nulo', async () => {
    userService.create.mockResolvedValue({ data: { id: 10 } })
    const modal = make({ actorRole: 'admin' })
    fillCreateForm(modal.form)
    modal.form.value.tenant_id = 2
    modal.form.value.customer_id = 4
    modal.setRole('Admin')
    await modal.handleSave()
    const payload = userService.create.mock.calls[0][0]
    expect(payload).not.toHaveProperty('tenant_id')
    expect(payload.customer_id).toBeNull()
  })
})
