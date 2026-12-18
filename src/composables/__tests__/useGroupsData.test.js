import { describe, it, expect, vi, beforeEach } from 'vitest'
import { ref } from 'vue'
import { useGroupsData } from '../useGroupsData'

vi.mock('@/services/group.service', () => ({
  default: { listPaginated: vi.fn(), delete: vi.fn() },
}))
import groupService from '@/services/group.service'

const makeToast = () => ({ error: vi.fn() })
const makeT = () => (key) => key

function make(overrides = {}) {
  const groups = ref([])
  const isLoading = ref(false)
  const error = ref('')
  const filters = ref({ name: '' })
  const setPaginationFromMeta = vi.fn()
  const toast = overrides.toast ?? makeToast()
  const t = overrides.t ?? makeT()
  const data = useGroupsData({ groups, isLoading, error, setPaginationFromMeta, filters, toast, t })
  return { ...data, groups, isLoading, error, filters, setPaginationFromMeta, toast }
}

beforeEach(() => vi.clearAllMocks())

describe('useGroupsData – fetchGroups', () => {
  it('sets isLoading true during fetch', async () => {
    let capturedLoading
    groupService.listPaginated.mockImplementation(async () => {
      capturedLoading = true
      return { data: [], meta: {} }
    })
    const { fetchGroups, isLoading } = make()
    await fetchGroups()
    expect(capturedLoading).toBe(true)
    expect(isLoading.value).toBe(false)
  })

  it('populates groups from response.data', async () => {
    groupService.listPaginated.mockResolvedValue({ data: [{ id: 1, name: 'RH' }], meta: {} })
    const { fetchGroups, groups } = make()
    await fetchGroups()
    expect(groups.value).toEqual([{ id: 1, name: 'RH' }])
  })

  it('calls setPaginationFromMeta with meta', async () => {
    const meta = { current_page: 1, last_page: 2, total: 15 }
    groupService.listPaginated.mockResolvedValue({ data: [], meta })
    const { fetchGroups, setPaginationFromMeta } = make()
    await fetchGroups()
    expect(setPaginationFromMeta).toHaveBeenCalledWith(meta)
  })

  it('passes page and perPage params to service', async () => {
    groupService.listPaginated.mockResolvedValue({ data: [], meta: {} })
    const { fetchGroups } = make()
    await fetchGroups(2)
    expect(groupService.listPaginated).toHaveBeenCalledWith(expect.objectContaining({ page: 2, perPage: 10 }))
  })

  it('includes name filter when set', async () => {
    groupService.listPaginated.mockResolvedValue({ data: [], meta: {} })
    const { fetchGroups, filters } = make()
    filters.value.name = 'RH'
    await fetchGroups()
    expect(groupService.listPaginated).toHaveBeenCalledWith(expect.objectContaining({ name: 'RH' }))
  })

  it('omits name filter when empty', async () => {
    groupService.listPaginated.mockResolvedValue({ data: [], meta: {} })
    const { fetchGroups } = make()
    await fetchGroups()
    const call = groupService.listPaginated.mock.calls[0][0]
    expect(call).not.toHaveProperty('name')
  })

  it('sets error on API failure', async () => {
    groupService.listPaginated.mockRejectedValue(new Error('network'))
    const { fetchGroups, error } = make()
    await fetchGroups()
    expect(error.value).toBe('groups_manage.error_load')
  })

  it('resets isLoading false after failure', async () => {
    groupService.listPaginated.mockRejectedValue(new Error('network'))
    const { fetchGroups, isLoading } = make()
    await fetchGroups()
    expect(isLoading.value).toBe(false)
  })
})

describe('useGroupsData – deleteGroup', () => {
  it('calls groupService.delete with the id', async () => {
    groupService.delete.mockResolvedValue({})
    const { deleteGroup } = make()
    await deleteGroup(5)
    expect(groupService.delete).toHaveBeenCalledWith(5)
  })

  it('toasts error and re-throws on failure', async () => {
    groupService.delete.mockRejectedValue(new Error('forbidden'))
    const toast = makeToast()
    const { deleteGroup } = make({ toast })
    await expect(deleteGroup(5)).rejects.toThrow()
    expect(toast.error).toHaveBeenCalled()
  })
})
