import { describe, it, expect, vi, beforeEach } from 'vitest'
import { ref } from 'vue'
import { useExamAttemptsData } from '../useExamAttemptsData'

vi.mock('@/services/examAttempt.service', () => ({
  default: { listByUser: vi.fn() },
}))
import examAttemptService from '@/services/examAttempt.service'

const makeAuthStore = () => ({ user: { id: 42 } })
const makeT = () => (key) => key

function make(overrides = {}) {
  const attempts = ref([])
  const isLoading = ref(false)
  const error = ref('')
  const setPaginationFromMeta = vi.fn()
  const authStore = overrides.authStore ?? makeAuthStore()
  const t = overrides.t ?? makeT()
  const data = useExamAttemptsData({ attempts, isLoading, error, setPaginationFromMeta, authStore, t })
  return { ...data, attempts, isLoading, error, setPaginationFromMeta, authStore }
}

beforeEach(() => vi.clearAllMocks())

describe('useExamAttemptsData — fetchAttempts', () => {
  it('sets isLoading true during fetch', async () => {
    let capturedLoading
    examAttemptService.listByUser.mockImplementation(async () => {
      capturedLoading = true
      return { data: [], meta: {} }
    })
    const { fetchAttempts, isLoading } = make()
    await fetchAttempts()
    expect(capturedLoading).toBe(true)
    expect(isLoading.value).toBe(false)
  })

  it('populates attempts from response.data', async () => {
    examAttemptService.listByUser.mockResolvedValue({ data: [{ id: 1, score: 90 }], meta: {} })
    const { fetchAttempts, attempts } = make()
    await fetchAttempts()
    expect(attempts.value).toEqual([{ id: 1, score: 90 }])
  })

  it('calls setPaginationFromMeta with meta', async () => {
    const meta = { current_page: 1, last_page: 2, total: 15 }
    examAttemptService.listByUser.mockResolvedValue({ data: [], meta })
    const { fetchAttempts, setPaginationFromMeta } = make()
    await fetchAttempts()
    expect(setPaginationFromMeta).toHaveBeenCalledWith(meta)
  })

  it('passes the logged-in user id and pagination/order params to the service', async () => {
    examAttemptService.listByUser.mockResolvedValue({ data: [], meta: {} })
    const { fetchAttempts } = make()
    await fetchAttempts(2)
    expect(examAttemptService.listByUser).toHaveBeenCalledWith(
      42,
      expect.objectContaining({ page: 2, perPage: 10, orderColumn: 'completed_at', orderDirection: 'DESC' }),
    )
  })

  it('sets error on API failure', async () => {
    examAttemptService.listByUser.mockRejectedValue(new Error('network'))
    const { fetchAttempts, error } = make()
    await fetchAttempts()
    expect(error.value).toBe('exam_history.error_load')
  })

  it('resets isLoading false after failure', async () => {
    examAttemptService.listByUser.mockRejectedValue(new Error('network'))
    const { fetchAttempts, isLoading } = make()
    await fetchAttempts()
    expect(isLoading.value).toBe(false)
  })

  it('falls back to empty array when meta is missing', async () => {
    examAttemptService.listByUser.mockResolvedValue({ data: [{ id: 1 }] })
    const { fetchAttempts, setPaginationFromMeta } = make()
    await fetchAttempts()
    expect(setPaginationFromMeta).toHaveBeenCalledWith({})
  })
})
