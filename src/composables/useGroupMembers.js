import { ref } from 'vue'
import userService from '@/services/user.service'

const PER_PAGE = 10

/**
 * useGroupMembers — manages the "members" section of the Group modal using
 * real server-side pagination, never a `perPage=all` full-table load.
 *
 * The backend has no group-centric membership endpoint (confirmed against
 * nova-backend: GroupController only has list/show/create/update/delete).
 * Membership lives entirely on the User side — `PUT /users/{id}` accepts a
 * `groups` array that Eloquent `sync()`s (a full replace, not an incremental
 * attach) — so add/remove here recomputes that user's full `groups` id array
 * from the `groups` already embedded in their `UserResource` and PUTs it
 * back, one user at a time, right when the admin clicks add/remove.
 *
 * Two independent paginated lists:
 *   - currentMembers: `GET /users/list?groups[]=<id>` — who's in the group now.
 *   - searchResults:  `GET /users/list?name=<query>`  — candidates to add.
 */
export function useGroupMembers() {
  const currentMembers = ref([])
  const currentMembersPagination = ref({ currentPage: 1, totalPages: 1, total: 0 })
  const loadingMembers = ref(false)

  const searchQuery = ref('')
  const searchResults = ref([])
  const searchPagination = ref({ currentPage: 1, totalPages: 1, total: 0 })
  const loadingSearch = ref(false)

  const mutatingUserId = ref(null)
  const errorMessage = ref('')

  const setPagination = (target, meta = {}) => {
    target.value = {
      currentPage: meta.current_page || 1,
      totalPages: meta.last_page || 1,
      total: meta.total || 0,
    }
  }

  const groupIdsOf = (user) => (user.groups || []).map((g) => g.id)

  // ─── Current members (paginated) ─────────────────────────────────────────
  const loadCurrentMembers = async (groupId, page = 1) => {
    loadingMembers.value = true
    errorMessage.value = ''
    try {
      const response = await userService.list({ groups: [groupId], page, perPage: PER_PAGE })
      currentMembers.value = response.data?.data || []
      setPagination(currentMembersPagination, response.data?.meta)
    } catch {
      errorMessage.value = 'Erro ao carregar membros do grupo'
      currentMembers.value = []
    } finally {
      loadingMembers.value = false
    }
  }

  // ─── Search candidates (paginated) ───────────────────────────────────────
  const searchUsers = async (page = 1) => {
    loadingSearch.value = true
    errorMessage.value = ''
    try {
      const params = { page, perPage: PER_PAGE }
      if (searchQuery.value) params.name = searchQuery.value

      const response = await userService.list(params)
      searchResults.value = response.data?.data || []
      setPagination(searchPagination, response.data?.meta)
    } catch {
      errorMessage.value = 'Erro ao buscar usuários'
      searchResults.value = []
    } finally {
      loadingSearch.value = false
    }
  }

  // ─── Membership check (works on any user object, any page) ──────────────
  const isMemberOf = (user, groupId) => groupIdsOf(user).includes(groupId)

  // ─── Add / remove (immediate, one PUT per action) ────────────────────────
  const addMember = async (groupId, user) => {
    mutatingUserId.value = user.id
    errorMessage.value = ''
    try {
      const nextGroupIds = [...new Set([...groupIdsOf(user), groupId])]
      await userService.update(user.id, { groups: nextGroupIds })
      await Promise.all([
        loadCurrentMembers(groupId, currentMembersPagination.value.currentPage),
        searchUsers(searchPagination.value.currentPage),
      ])
      return true
    } catch {
      errorMessage.value = 'Erro ao adicionar membro'
      return false
    } finally {
      mutatingUserId.value = null
    }
  }

  const removeMember = async (groupId, user) => {
    mutatingUserId.value = user.id
    errorMessage.value = ''
    try {
      const nextGroupIds = groupIdsOf(user).filter((id) => id !== groupId)
      await userService.update(user.id, { groups: nextGroupIds })
      await Promise.all([
        loadCurrentMembers(groupId, currentMembersPagination.value.currentPage),
        searchUsers(searchPagination.value.currentPage),
      ])
      return true
    } catch {
      errorMessage.value = 'Erro ao remover membro'
      return false
    } finally {
      mutatingUserId.value = null
    }
  }

  return {
    currentMembers,
    currentMembersPagination,
    loadingMembers,
    searchQuery,
    searchResults,
    searchPagination,
    loadingSearch,
    mutatingUserId,
    errorMessage,
    loadCurrentMembers,
    searchUsers,
    isMemberOf,
    addMember,
    removeMember,
  }
}
