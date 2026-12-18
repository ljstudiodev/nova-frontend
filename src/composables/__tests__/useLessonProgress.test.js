import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { useLessonProgress } from '../useLessonProgress'
import { onAchievementTrigger } from '@/lib/achievementEvents'

vi.mock('@/services/userProgress.service', () => ({
  default: {
    list: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
  },
}))
import userProgressService from '@/services/userProgress.service'

const makeAuthStore = (userId = 1) => ({ user: { id: userId } })

beforeEach(() => vi.clearAllMocks())
afterEach(() => vi.useRealTimers())

// ─── loadInitialProgress ──────────────────────────────────────────────────────

describe('loadInitialProgress', () => {
  it('resposta sem data é tratada como sem progresso', async () => {
    userProgressService.list.mockResolvedValue({})
    const { loadInitialProgress } = useLessonProgress(makeAuthStore())
    expect(await loadInitialProgress(1)).toBeNull()
  })

  it('returns null when userId is missing', async () => {
    const { loadInitialProgress } = useLessonProgress({ user: null })
    const result = await loadInitialProgress(1)
    expect(result).toBeNull()
    expect(userProgressService.list).not.toHaveBeenCalled()
  })

  it('returns null when lessonId is missing', async () => {
    const { loadInitialProgress } = useLessonProgress(makeAuthStore())
    const result = await loadInitialProgress(null)
    expect(result).toBeNull()
  })

  it('sets userProgressId from first progress record', async () => {
    userProgressService.list.mockResolvedValue({ data: [{ id: 42 }] })
    const { loadInitialProgress, userProgressId } = useLessonProgress(makeAuthStore())
    const result = await loadInitialProgress(5)
    expect(result).toEqual({ id: 42 })
    expect(userProgressId.value).toBe(42)
  })

  it('returns null when list is empty', async () => {
    userProgressService.list.mockResolvedValue({ data: [] })
    const { loadInitialProgress } = useLessonProgress(makeAuthStore())
    const result = await loadInitialProgress(5)
    expect(result).toBeNull()
  })

  it('returns null on API failure', async () => {
    userProgressService.list.mockRejectedValue(new Error())
    const { loadInitialProgress } = useLessonProgress(makeAuthStore())
    const result = await loadInitialProgress(5)
    expect(result).toBeNull()
  })
})

// ─── sendProgressToBackend ────────────────────────────────────────────────────

describe('sendProgressToBackend', () => {
  it('does nothing when userId is missing', async () => {
    const { sendProgressToBackend } = useLessonProgress({ user: null })
    await sendProgressToBackend(1, 30)
    expect(userProgressService.update).not.toHaveBeenCalled()
    expect(userProgressService.create).not.toHaveBeenCalled()
  })

  it('calls update when userProgressId is set', async () => {
    userProgressService.list.mockResolvedValue({ data: [{ id: 7 }] })
    userProgressService.update.mockResolvedValue({})
    const { loadInitialProgress, sendProgressToBackend } = useLessonProgress(makeAuthStore())
    await loadInitialProgress(1)
    await sendProgressToBackend(1, 45.9)
    expect(userProgressService.update).toHaveBeenCalledWith(7, { progress_time: 45 })
  })

  it('calls create when no userProgressId and sets it from response', async () => {
    userProgressService.create.mockResolvedValue({ data: { id: 99 } })
    const { sendProgressToBackend, userProgressId } = useLessonProgress(makeAuthStore())
    await sendProgressToBackend(3, 20)
    expect(userProgressService.create).toHaveBeenCalledWith({
      user_id: 1,
      lesson_id: 3,
      is_completed: false,
      progress_time: 20,
    })
    expect(userProgressId.value).toBe(99)
  })

  it('lê o id do create também quando a resposta vem sem envelope data', async () => {
    userProgressService.create.mockResolvedValue({ id: 12 })
    const { sendProgressToBackend, userProgressId } = useLessonProgress(makeAuthStore())
    await sendProgressToBackend(3, 20)
    expect(userProgressId.value).toBe(12)
  })

  it('create sem id nem envelope deixa userProgressId nulo', async () => {
    userProgressService.create.mockResolvedValue({})
    const { sendProgressToBackend, userProgressId } = useLessonProgress(makeAuthStore())
    await sendProgressToBackend(3, 20)
    expect(userProgressId.value).toBeNull()
  })

  it('is silent on failure', async () => {
    userProgressService.create.mockRejectedValue(new Error())
    const { sendProgressToBackend } = useLessonProgress(makeAuthStore())
    await expect(sendProgressToBackend(1, 10)).resolves.toBeUndefined()
  })
})

// ─── startProgressInterval / stopProgressInterval ────────────────────────────

describe('startProgressInterval', () => {
  it('calls getTimeFn and sendProgressToBackend on each tick', async () => {
    vi.useFakeTimers()
    userProgressService.create.mockResolvedValue({ data: { id: 1 } })
    const getTimeFn = vi.fn().mockReturnValue(15)
    const onSaveLocal = vi.fn()
    const { startProgressInterval } = useLessonProgress(makeAuthStore())
    startProgressInterval(getTimeFn, 1, onSaveLocal)
    vi.advanceTimersByTime(10000)
    await Promise.resolve()
    expect(getTimeFn).toHaveBeenCalled()
    expect(onSaveLocal).toHaveBeenCalledWith(15)
  })

  it('does not call backend when time is 0', async () => {
    vi.useFakeTimers()
    const getTimeFn = vi.fn().mockReturnValue(0)
    const { startProgressInterval } = useLessonProgress(makeAuthStore())
    startProgressInterval(getTimeFn, 1)
    vi.advanceTimersByTime(10000)
    await Promise.resolve()
    expect(userProgressService.create).not.toHaveBeenCalled()
  })

  it('stopProgressInterval clears the interval', () => {
    vi.useFakeTimers()
    const getTimeFn = vi.fn().mockReturnValue(5)
    const { startProgressInterval, stopProgressInterval } = useLessonProgress(makeAuthStore())
    startProgressInterval(getTimeFn, 1)
    stopProgressInterval()
    vi.advanceTimersByTime(30000)
    expect(getTimeFn).not.toHaveBeenCalled()
  })
})

// ─── markAsCompleted ──────────────────────────────────────────────────────────

describe('markAsCompleted', () => {
  it('calls update when userProgressId is set', async () => {
    userProgressService.list.mockResolvedValue({ data: [{ id: 7 }] })
    userProgressService.update.mockResolvedValue({})
    const { loadInitialProgress, markAsCompleted } = useLessonProgress(makeAuthStore())
    await loadInitialProgress(1)
    const result = await markAsCompleted(1)
    expect(result).toBe(true)
    expect(userProgressService.update).toHaveBeenCalledWith(7, expect.objectContaining({ is_completed: true }))
  })

  it('avisa o aviso global de conquistas depois de concluir a aula, e só em sucesso', async () => {
    const handler = vi.fn()
    const stop = onAchievementTrigger(handler)
    userProgressService.create.mockResolvedValue({ data: { id: 50 } })
    userProgressService.update.mockRejectedValue(new Error('fail'))
    const { markAsCompleted } = useLessonProgress(makeAuthStore())

    await markAsCompleted(2)
    expect(handler).toHaveBeenCalledTimes(1)

    await markAsCompleted(2)
    expect(handler).toHaveBeenCalledTimes(1)
    stop()
  })

  it('sem progresso ainda: o create já leva is_completed true e dispensa o segundo passo', async () => {
    userProgressService.create.mockResolvedValue({ data: { id: 50 } })
    const { markAsCompleted, userProgressId } = useLessonProgress(makeAuthStore())
    const result = await markAsCompleted(2)

    expect(result).toBe(true)
    expect(userProgressService.create).toHaveBeenCalledWith({ user_id: 1, lesson_id: 2, is_completed: true })
    expect(userProgressService.update).not.toHaveBeenCalled()
    expect(userProgressId.value).toBe(50)
  })

  it('nunca envia completed_at (o servidor o define e responde 422 se vier no corpo)', async () => {
    userProgressService.create.mockResolvedValue({ data: { id: 50 } })
    userProgressService.update.mockResolvedValue({})
    const { markAsCompleted } = useLessonProgress(makeAuthStore())
    await markAsCompleted(2)
    for (const call of [...userProgressService.create.mock.calls, ...userProgressService.update.mock.calls]) {
      const body = call[call.length - 1]
      expect(body).not.toHaveProperty('completed_at')
    }
  })

  it('o tempo assistido enviado antes não conclui a aula e o create de conclusão depois vira update', async () => {
    userProgressService.create.mockResolvedValue({ data: { id: 50 } })
    userProgressService.update.mockResolvedValue({})
    const { sendProgressToBackend, markAsCompleted } = useLessonProgress(makeAuthStore())

    await sendProgressToBackend(2, 10)
    await markAsCompleted(2)

    expect(userProgressService.create.mock.calls[0][0]).toMatchObject({ is_completed: false })
    expect(userProgressService.create).toHaveBeenCalledTimes(1)
    expect(userProgressService.update).toHaveBeenCalledWith(50, { is_completed: true })
  })

  it('com progresso existente só atualiza, sem criar e sem zerar o tempo assistido', async () => {
    userProgressService.list.mockResolvedValue({ data: [{ id: 7 }] })
    userProgressService.update.mockResolvedValue({})
    const { loadInitialProgress, markAsCompleted } = useLessonProgress(makeAuthStore())
    await loadInitialProgress(1)
    await markAsCompleted(1)
    expect(userProgressService.create).not.toHaveBeenCalled()
    expect(userProgressService.update).toHaveBeenCalledWith(7, { is_completed: true })
  })

  it('falha ao criar o registro devolve false, não tenta atualizar e não avisa conquistas', async () => {
    userProgressService.create.mockRejectedValue(new Error('422'))
    const { markAsCompleted } = useLessonProgress(makeAuthStore())
    expect(await markAsCompleted(2)).toBe(false)
    expect(userProgressService.update).not.toHaveBeenCalled()
  })

  it('create sem id no retorno ainda conta como concluída, sem update', async () => {
    userProgressService.create.mockResolvedValue({})
    const { markAsCompleted, userProgressId } = useLessonProgress(makeAuthStore())

    expect(await markAsCompleted(2)).toBe(true)
    expect(userProgressService.update).not.toHaveBeenCalled()
    expect(userProgressId.value).toBeNull()
  })

  it('returns false on failure', async () => {
    userProgressService.update.mockRejectedValue(new Error())
    userProgressService.list.mockResolvedValue({ data: [{ id: 1 }] })
    const { loadInitialProgress, markAsCompleted } = useLessonProgress(makeAuthStore())
    await loadInitialProgress(1)
    const result = await markAsCompleted(1)
    expect(result).toBe(false)
  })

  it('prevents concurrent calls', async () => {
    let resolve
    userProgressService.create.mockReturnValue(new Promise((r) => { resolve = r }))
    userProgressService.update.mockResolvedValue({})
    const { markAsCompleted } = useLessonProgress(makeAuthStore())
    const first = markAsCompleted(1)
    const second = markAsCompleted(1)
    resolve({ data: { id: 1 } })
    const [r1, r2] = await Promise.all([first, second])
    expect(r1).toBe(true)
    expect(r2).toBe(false)
  })

  it('sets isMarkingComplete false after completion', async () => {
    userProgressService.create.mockResolvedValue({ data: { id: 1 } })
    userProgressService.update.mockResolvedValue({})
    const { markAsCompleted, isMarkingComplete } = useLessonProgress(makeAuthStore())
    await markAsCompleted(1)
    expect(isMarkingComplete.value).toBe(false)
  })
})
