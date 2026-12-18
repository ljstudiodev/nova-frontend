import { describe, it, expect, vi, beforeEach } from 'vitest'
import { useGroupMembers } from '../useGroupMembers'

vi.mock('@/services/user.service', () => ({
  default: { list: vi.fn(), update: vi.fn() },
}))
import userService from '@/services/user.service'

const GROUP_ID = 7

const paginatedResponse = (data, meta = {}) => ({
  data: { data, meta: { current_page: 1, last_page: 1, total: data.length, ...meta } },
})

beforeEach(() => vi.clearAllMocks())

describe('loadCurrentMembers', () => {
  it('fetches users filtered by groups[]=<id> with pagination params', async () => {
    userService.list.mockResolvedValue(paginatedResponse([{ id: 1, name: 'Alice', groups: [{ id: GROUP_ID }] }]))
    const { loadCurrentMembers, currentMembers } = useGroupMembers()
    await loadCurrentMembers(GROUP_ID, 2)
    expect(userService.list).toHaveBeenCalledWith({ groups: [GROUP_ID], page: 2, perPage: 10 })
    expect(currentMembers.value).toHaveLength(1)
  })

  it('sets pagination from response meta', async () => {
    userService.list.mockResolvedValue(
      paginatedResponse([{ id: 1, name: 'Alice', groups: [] }], { current_page: 2, last_page: 3, total: 25 }),
    )
    const { loadCurrentMembers, currentMembersPagination } = useGroupMembers()
    await loadCurrentMembers(GROUP_ID, 2)
    expect(currentMembersPagination.value).toEqual({ currentPage: 2, totalPages: 3, total: 25 })
  })

  it('sets loading true during fetch and false after', async () => {
    let capturedLoading
    userService.list.mockImplementation(async () => {
      capturedLoading = true
      return paginatedResponse([])
    })
    const { loadCurrentMembers, loadingMembers } = useGroupMembers()
    await loadCurrentMembers(GROUP_ID)
    expect(capturedLoading).toBe(true)
    expect(loadingMembers.value).toBe(false)
  })

  it('sets errorMessage and clears the list on failure', async () => {
    userService.list.mockRejectedValue(new Error('network'))
    const { loadCurrentMembers, errorMessage, currentMembers } = useGroupMembers()
    await loadCurrentMembers(GROUP_ID)
    expect(errorMessage.value).toBeTruthy()
    expect(currentMembers.value).toEqual([])
  })
})

describe('searchUsers', () => {
  it('fetches without a name filter when searchQuery is empty', async () => {
    userService.list.mockResolvedValue(paginatedResponse([]))
    const { searchUsers } = useGroupMembers()
    await searchUsers()
    expect(userService.list).toHaveBeenCalledWith({ page: 1, perPage: 10 })
  })

  it('includes the name filter when searchQuery is set', async () => {
    userService.list.mockResolvedValue(paginatedResponse([]))
    const { searchQuery, searchUsers } = useGroupMembers()
    searchQuery.value = 'ali'
    await searchUsers()
    expect(userService.list).toHaveBeenCalledWith({ page: 1, perPage: 10, name: 'ali' })
  })

  it('populates searchResults and pagination', async () => {
    userService.list.mockResolvedValue(paginatedResponse([{ id: 2, name: 'Bob', groups: [] }]))
    const { searchUsers, searchResults } = useGroupMembers()
    await searchUsers()
    expect(searchResults.value).toEqual([{ id: 2, name: 'Bob', groups: [] }])
  })

  it('sets errorMessage and clears results on failure', async () => {
    userService.list.mockRejectedValue(new Error('network'))
    const { searchUsers, errorMessage, searchResults } = useGroupMembers()
    await searchUsers()
    expect(errorMessage.value).toBeTruthy()
    expect(searchResults.value).toEqual([])
  })
})

describe('isMemberOf', () => {
  it('returns true when the user has the group id in their groups array', () => {
    const { isMemberOf } = useGroupMembers()
    expect(isMemberOf({ groups: [{ id: GROUP_ID }] }, GROUP_ID)).toBe(true)
  })

  it('returns false when the user does not have the group', () => {
    const { isMemberOf } = useGroupMembers()
    expect(isMemberOf({ groups: [{ id: 1 }] }, GROUP_ID)).toBe(false)
  })

  it('returns false when the user has no groups at all', () => {
    const { isMemberOf } = useGroupMembers()
    expect(isMemberOf({}, GROUP_ID)).toBe(false)
  })
})

describe('addMember', () => {
  it('PUTs the user with the group id appended, preserving existing groups', async () => {
    userService.update.mockResolvedValue({})
    userService.list.mockResolvedValue(paginatedResponse([]))
    const { addMember } = useGroupMembers()
    const user = { id: 2, name: 'Bob', groups: [{ id: 99 }] }
    const result = await addMember(GROUP_ID, user)
    expect(userService.update).toHaveBeenCalledWith(2, { groups: expect.arrayContaining([99, GROUP_ID]) })
    expect(result).toBe(true)
  })

  it('does not duplicate the group id if already present', async () => {
    userService.update.mockResolvedValue({})
    userService.list.mockResolvedValue(paginatedResponse([]))
    const { addMember } = useGroupMembers()
    const user = { id: 2, name: 'Bob', groups: [{ id: GROUP_ID }] }
    await addMember(GROUP_ID, user)
    const [, payload] = userService.update.mock.calls[0]
    expect(payload.groups.filter((id) => id === GROUP_ID)).toHaveLength(1)
  })

  it('reloads both lists after a successful add', async () => {
    userService.update.mockResolvedValue({})
    userService.list.mockResolvedValue(paginatedResponse([]))
    const { addMember } = useGroupMembers()
    await addMember(GROUP_ID, { id: 2, groups: [] })
    expect(userService.list).toHaveBeenCalledTimes(2)
  })

  it('sets errorMessage and returns false on failure', async () => {
    userService.update.mockRejectedValue(new Error('forbidden'))
    const { addMember, errorMessage } = useGroupMembers()
    const result = await addMember(GROUP_ID, { id: 2, groups: [] })
    expect(result).toBe(false)
    expect(errorMessage.value).toBeTruthy()
  })

  it('sets mutatingUserId during the call and clears it after', async () => {
    const { addMember, mutatingUserId } = useGroupMembers()
    let capturedDuring
    userService.update.mockImplementation(async () => {
      capturedDuring = mutatingUserId.value
      return {}
    })
    userService.list.mockResolvedValue(paginatedResponse([]))
    await addMember(GROUP_ID, { id: 2, groups: [] })
    expect(capturedDuring).toBe(2)
    expect(mutatingUserId.value).toBeNull()
  })
})

describe('removeMember', () => {
  it('PUTs the user with the group id filtered out, preserving other groups', async () => {
    userService.update.mockResolvedValue({})
    userService.list.mockResolvedValue(paginatedResponse([]))
    const { removeMember } = useGroupMembers()
    const user = { id: 1, name: 'Alice', groups: [{ id: GROUP_ID }, { id: 5 }] }
    const result = await removeMember(GROUP_ID, user)
    expect(userService.update).toHaveBeenCalledWith(1, { groups: [5] })
    expect(result).toBe(true)
  })

  it('reloads both lists after a successful remove', async () => {
    userService.update.mockResolvedValue({})
    userService.list.mockResolvedValue(paginatedResponse([]))
    const { removeMember } = useGroupMembers()
    await removeMember(GROUP_ID, { id: 1, groups: [{ id: GROUP_ID }] })
    expect(userService.list).toHaveBeenCalledTimes(2)
  })

  it('sets errorMessage and returns false on failure', async () => {
    userService.update.mockRejectedValue(new Error('forbidden'))
    const { removeMember, errorMessage } = useGroupMembers()
    const result = await removeMember(GROUP_ID, { id: 1, groups: [{ id: GROUP_ID }] })
    expect(result).toBe(false)
    expect(errorMessage.value).toBeTruthy()
  })
})
