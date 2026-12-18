import { describe, it, expect, vi, beforeEach } from 'vitest'
import { ref } from 'vue'
import { useUsersData } from '../useUsersData'

vi.mock('@/services/user.service', () => ({
  default: { listInstructors: vi.fn(), delete: vi.fn() },
}))
import userService from '@/services/user.service'

const makeT = () => (key) => key
const makeToast = () => ({ error: vi.fn() })

function make(overrides = {}) {
  const users = ref([])
  const isLoading = ref(false)
  const error = ref('')
  const toast = overrides.toast ?? makeToast()
  const t = overrides.t ?? makeT()
  const data = useUsersData({ users, isLoading, error, toast, t })
  return { ...data, users, isLoading, error, toast }
}

beforeEach(() => vi.clearAllMocks())

describe('useUsersData – fetchUsers', () => {
  it('sets isLoading true during fetch', async () => {
    let capturedLoading
    userService.listInstructors.mockImplementation(async () => {
      capturedLoading = true
      return { data: { data: [] } }
    })
    const { fetchUsers, isLoading } = make()
    await fetchUsers()
    expect(capturedLoading).toBe(true)
    expect(isLoading.value).toBe(false) // reset in finally
  })

  it('populates users from response.data.data', async () => {
    userService.listInstructors.mockResolvedValue({ data: { data: [{ id: 1 }] } })
    const { fetchUsers, users } = make()
    await fetchUsers()
    expect(users.value).toEqual([{ id: 1 }])
  })

  it('falls back to response.data when .data.data missing', async () => {
    userService.listInstructors.mockResolvedValue({ data: [{ id: 2 }] })
    const { fetchUsers, users } = make()
    await fetchUsers()
    expect(users.value).toEqual([{ id: 2 }])
  })

  it('sets error on API failure', async () => {
    userService.listInstructors.mockRejectedValue(new Error('network'))
    const { fetchUsers, error } = make()
    await fetchUsers()
    expect(error.value).toBe('users_manage.error_load')
  })

  it('resets isLoading false after failure', async () => {
    userService.listInstructors.mockRejectedValue(new Error('network'))
    const { fetchUsers, isLoading } = make()
    await fetchUsers()
    expect(isLoading.value).toBe(false)
  })
})

describe('useUsersData – deleteUser', () => {
  it('calls userService.delete with the id', async () => {
    userService.delete.mockResolvedValue({})
    const { deleteUser } = make()
    await deleteUser(7)
    expect(userService.delete).toHaveBeenCalledWith(7)
  })

  it('toasts error and re-throws on failure', async () => {
    userService.delete.mockRejectedValue(new Error('forbidden'))
    const toast = makeToast()
    const { deleteUser } = make({ toast })
    await expect(deleteUser(7)).rejects.toThrow()
    expect(toast.error).toHaveBeenCalled()
  })
})
