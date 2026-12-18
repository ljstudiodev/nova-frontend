import { describe, it, expect, vi, beforeEach } from 'vitest'
import { ref } from 'vue'
import { useCustomersData } from '../useCustomersData'

vi.mock('@/services/customer.service', () => ({
  default: { listPaginated: vi.fn(), delete: vi.fn(), show: vi.fn() },
}))
vi.mock('@/services/user.service', () => ({ default: { getUser: vi.fn() } }))
import customerService from '@/services/customer.service'
import userService from '@/services/user.service'

const makeToast = () => ({ error: vi.fn() })
const makeT = () => (key) => key

function make(overrides = {}) {
  const customers = ref([])
  const isLoading = ref(false)
  const error = ref('')
  const filters = ref({ name: '' })
  const setPaginationFromMeta = vi.fn()
  const toast = overrides.toast ?? makeToast()
  const t = overrides.t ?? makeT()
  const data = useCustomersData({ customers, isLoading, error, setPaginationFromMeta, filters, toast, t, ownCustomer: overrides.ownCustomer })
  return { ...data, customers, isLoading, error, filters, setPaginationFromMeta, toast }
}

beforeEach(() => vi.clearAllMocks())

describe('useCustomersData – fetchCustomers', () => {
  it('sets isLoading true during fetch', async () => {
    let capturedLoading
    customerService.listPaginated.mockImplementation(async () => {
      capturedLoading = true
      return { data: [], meta: {} }
    })
    const { fetchCustomers, isLoading } = make()
    await fetchCustomers()
    expect(capturedLoading).toBe(true)
    expect(isLoading.value).toBe(false)
  })

  it('populates customers from response.data', async () => {
    customerService.listPaginated.mockResolvedValue({ data: [{ id: 1 }], meta: {} })
    const { fetchCustomers, customers } = make()
    await fetchCustomers()
    expect(customers.value).toEqual([{ id: 1 }])
  })

  it('calls setPaginationFromMeta with meta', async () => {
    const meta = { current_page: 1, last_page: 2, total: 15 }
    customerService.listPaginated.mockResolvedValue({ data: [], meta })
    const { fetchCustomers, setPaginationFromMeta } = make()
    await fetchCustomers()
    expect(setPaginationFromMeta).toHaveBeenCalledWith(meta)
  })

  it('passes page and perPage params to service', async () => {
    customerService.listPaginated.mockResolvedValue({ data: [], meta: {} })
    const { fetchCustomers } = make()
    await fetchCustomers(2)
    expect(customerService.listPaginated).toHaveBeenCalledWith(
      expect.objectContaining({ page: 2, perPage: 10 }),
    )
  })

  it('maps name filter to company_name param', async () => {
    customerService.listPaginated.mockResolvedValue({ data: [], meta: {} })
    const { fetchCustomers, filters } = make()
    filters.value.name = 'Acme'
    await fetchCustomers()
    expect(customerService.listPaginated).toHaveBeenCalledWith(
      expect.objectContaining({ company_name: 'Acme' }),
    )
  })

  it('omits company_name filter when empty', async () => {
    customerService.listPaginated.mockResolvedValue({ data: [], meta: {} })
    const { fetchCustomers } = make()
    await fetchCustomers()
    const call = customerService.listPaginated.mock.calls[0][0]
    expect(call).not.toHaveProperty('company_name')
  })

  it('sets error on API failure', async () => {
    customerService.listPaginated.mockRejectedValue(new Error('network'))
    const { fetchCustomers, error } = make()
    await fetchCustomers()
    expect(error.value).toBe('customers_manage.error_load')
  })

  it('resets isLoading false after failure', async () => {
    customerService.listPaginated.mockRejectedValue(new Error('network'))
    const { fetchCustomers, isLoading } = make()
    await fetchCustomers()
    expect(isLoading.value).toBe(false)
  })

  it('falls back to empty array when meta is missing', async () => {
    customerService.listPaginated.mockResolvedValue({ data: [{ id: 1 }] })
    const { fetchCustomers, setPaginationFromMeta } = make()
    await fetchCustomers()
    expect(setPaginationFromMeta).toHaveBeenCalledWith({})
  })
})

describe('useCustomersData – deleteCustomer', () => {
  it('calls customerService.delete with the id', async () => {
    customerService.delete.mockResolvedValue({})
    const { deleteCustomer } = make()
    await deleteCustomer(5)
    expect(customerService.delete).toHaveBeenCalledWith(5)
  })

  it('toasts error and re-throws on failure', async () => {
    customerService.delete.mockRejectedValue(new Error('forbidden'))
    const toast = makeToast()
    const { deleteCustomer } = make({ toast })
    await expect(deleteCustomer(5)).rejects.toThrow()
    expect(toast.error).toHaveBeenCalled()
  })
})

// — Manager não lista: busca o próprio cliente via users/{id} → customers/{id}
describe('useCustomersData – cliente próprio (Manager)', () => {
  const ownCustomer = { enabled: true, userId: ref(9) }

  it('busca o usuário, depois o cliente dele, e mostra só esse cliente', async () => {
    userService.getUser.mockResolvedValue({ data: { data: { id: 9, customer: { id: 4 } } } })
    customerService.show.mockResolvedValue({ data: { id: 4, company_name: 'Acme' } })
    const { fetchCustomers, customers, setPaginationFromMeta, error } = make({ ownCustomer })
    await fetchCustomers()
    expect(userService.getUser).toHaveBeenCalledWith(9)
    expect(customerService.show).toHaveBeenCalledWith(4)
    expect(customerService.listPaginated).not.toHaveBeenCalled()
    expect(customers.value).toEqual([{ id: 4, company_name: 'Acme' }])
    expect(setPaginationFromMeta).toHaveBeenCalledWith({ current_page: 1, last_page: 1, total: 1 })
    expect(error.value).toBe('')
  })

  it('aceita o usuário sem o envelope data', async () => {
    userService.getUser.mockResolvedValue({ data: { id: 9, customer: { id: 4 } } })
    customerService.show.mockResolvedValue({ id: 4 })
    const { fetchCustomers, customers } = make({ ownCustomer })
    await fetchCustomers()
    expect(customers.value).toEqual([{ id: 4 }])
  })

  it('usuário sem cliente: lista vazia, sem chamar customers/{id}', async () => {
    userService.getUser.mockResolvedValue({ data: { data: { id: 9, customer: null } } })
    const { fetchCustomers, customers, setPaginationFromMeta } = make({ ownCustomer })
    await fetchCustomers()
    expect(customerService.show).not.toHaveBeenCalled()
    expect(customers.value).toEqual([])
    expect(setPaginationFromMeta).toHaveBeenCalledWith({ current_page: 1, last_page: 1, total: 0 })
  })

  it('falha em qualquer chamada: mensagem de erro e loading desligado', async () => {
    userService.getUser.mockRejectedValue(new Error('x'))
    const { fetchCustomers, error, isLoading } = make({ ownCustomer })
    await fetchCustomers()
    expect(error.value).toBe('customers_manage.error_load')
    expect(isLoading.value).toBe(false)
  })

  it('desabilitado (Admin/Director): usa a listagem normal', async () => {
    customerService.listPaginated.mockResolvedValue({ data: [{ id: 1 }], meta: {} })
    const { fetchCustomers, customers } = make({ ownCustomer: { enabled: ref(false), userId: 9 } })
    await fetchCustomers()
    expect(userService.getUser).not.toHaveBeenCalled()
    expect(customers.value).toEqual([{ id: 1 }])
  })

  it('o ref de enabled é lido a cada busca', async () => {
    const enabled = ref(false)
    customerService.listPaginated.mockResolvedValue({ data: [], meta: {} })
    userService.getUser.mockResolvedValue({ data: { customer: { id: 4 } } })
    customerService.show.mockResolvedValue({ id: 4 })
    const { fetchCustomers } = make({ ownCustomer: { enabled, userId: 9 } })
    await fetchCustomers()
    expect(customerService.listPaginated).toHaveBeenCalledTimes(1)
    enabled.value = true
    await fetchCustomers()
    expect(customerService.show).toHaveBeenCalledWith(4)
  })
})
