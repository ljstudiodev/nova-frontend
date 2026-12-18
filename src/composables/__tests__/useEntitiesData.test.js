import { describe, it, expect, vi, beforeEach } from 'vitest'
import { ref } from 'vue'
import { useEntitiesData } from '../useEntitiesData'

vi.mock('@/services/entity.service', () => ({
  default: { listPaginated: vi.fn(), delete: vi.fn() },
}))
import entityService from '@/services/entity.service'

const makeToast = () => ({ error: vi.fn() })
const makeT = () => (key) => key

function make(overrides = {}) {
  const entities = ref([])
  const isLoading = ref(false)
  const error = ref('')
  const filters = ref({ name: '' })
  const setPaginationFromMeta = vi.fn()
  const toast = overrides.toast ?? makeToast()
  const t = overrides.t ?? makeT()
  const data = useEntitiesData({ entities, isLoading, error, setPaginationFromMeta, filters, toast, t })
  return { ...data, entities, isLoading, error, filters, setPaginationFromMeta, toast }
}

beforeEach(() => vi.clearAllMocks())

describe('useEntitiesData – fetchEntities', () => {
  it('sets isLoading true during fetch', async () => {
    let capturedLoading
    entityService.listPaginated.mockImplementation(async () => {
      capturedLoading = true
      return { data: [], meta: {} }
    })
    const { fetchEntities, isLoading } = make()
    await fetchEntities()
    expect(capturedLoading).toBe(true)
    expect(isLoading.value).toBe(false) // reset in finally
  })

  it('populates entities from response.data', async () => {
    entityService.listPaginated.mockResolvedValue({ data: [{ id: 1 }], meta: {} })
    const { fetchEntities, entities } = make()
    await fetchEntities()
    expect(entities.value).toEqual([{ id: 1 }])
  })

  it('calls setPaginationFromMeta with meta', async () => {
    const meta = { current_page: 1, last_page: 3, total: 30 }
    entityService.listPaginated.mockResolvedValue({ data: [], meta })
    const { fetchEntities, setPaginationFromMeta } = make()
    await fetchEntities()
    expect(setPaginationFromMeta).toHaveBeenCalledWith(meta)
  })

  it('passes page param to service', async () => {
    entityService.listPaginated.mockResolvedValue({ data: [], meta: {} })
    const { fetchEntities } = make()
    await fetchEntities(2)
    expect(entityService.listPaginated).toHaveBeenCalledWith(expect.objectContaining({ page: 2 }))
  })

  it('includes name filter when set', async () => {
    entityService.listPaginated.mockResolvedValue({ data: [], meta: {} })
    const { fetchEntities, filters } = make()
    filters.value.name = 'Acme'
    await fetchEntities()
    expect(entityService.listPaginated).toHaveBeenCalledWith(expect.objectContaining({ name: 'Acme' }))
  })

  it('omits name filter when empty', async () => {
    entityService.listPaginated.mockResolvedValue({ data: [], meta: {} })
    const { fetchEntities } = make()
    await fetchEntities()
    const call = entityService.listPaginated.mock.calls[0][0]
    expect(call).not.toHaveProperty('name')
  })

  it('sets error on API failure', async () => {
    entityService.listPaginated.mockRejectedValue(new Error('network'))
    const { fetchEntities, error } = make()
    await fetchEntities()
    expect(error.value).toBe('entities_manage.error_load')
  })

  it('resets isLoading false after failure', async () => {
    entityService.listPaginated.mockRejectedValue(new Error('network'))
    const { fetchEntities, isLoading } = make()
    await fetchEntities()
    expect(isLoading.value).toBe(false)
  })
})

describe('useEntitiesData – deleteEntity', () => {
  it('calls entityService.delete with the id', async () => {
    entityService.delete.mockResolvedValue({})
    const { deleteEntity } = make()
    await deleteEntity(5)
    expect(entityService.delete).toHaveBeenCalledWith(5)
  })

  it('toasts error and re-throws on failure', async () => {
    entityService.delete.mockRejectedValue(new Error('forbidden'))
    const toast = makeToast()
    const { deleteEntity } = make({ toast })
    await expect(deleteEntity(5)).rejects.toThrow()
    expect(toast.error).toHaveBeenCalled()
  })
})
