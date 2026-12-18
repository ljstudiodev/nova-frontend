import { describe, it, expect, vi, beforeEach } from 'vitest'
import { useLessonData } from '../useLessonData'

vi.mock('@/services/lesson.service', () => ({
  default: { show: vi.fn() },
}))
import lessonService from '@/services/lesson.service'

const lesson = { id: 5, title: 'Aula 5', type: 'video' }

beforeEach(() => vi.clearAllMocks())

describe('useLessonData', () => {
  it('starts with null lesson', () => {
    const { lesson: lessonRef } = useLessonData()
    expect(lessonRef.value).toBeNull()
  })

  it('fetchLesson populates lesson.value from response.data', async () => {
    lessonService.show.mockResolvedValue({ data: lesson })
    const { lesson: lessonRef, fetchLesson } = useLessonData()
    await fetchLesson(5)
    expect(lessonRef.value).toEqual(lesson)
  })

  it('fetchLesson falls back to response directly when no .data', async () => {
    lessonService.show.mockResolvedValue(lesson)
    const { lesson: lessonRef, fetchLesson } = useLessonData()
    await fetchLesson(5)
    expect(lessonRef.value).toEqual(lesson)
  })

  it('fetchLesson returns the lesson object', async () => {
    lessonService.show.mockResolvedValue({ data: lesson })
    const { fetchLesson } = useLessonData()
    const result = await fetchLesson(5)
    expect(result).toEqual(lesson)
  })

  it('fetchLesson calls service with the given id', async () => {
    lessonService.show.mockResolvedValue({ data: lesson })
    const { fetchLesson } = useLessonData()
    await fetchLesson(99)
    expect(lessonService.show).toHaveBeenCalledWith(99)
  })

  it('fetchLesson throws on API error (caller handles it)', async () => {
    lessonService.show.mockRejectedValue(new Error('not found'))
    const { fetchLesson } = useLessonData()
    await expect(fetchLesson(99)).rejects.toThrow()
  })

  it('accessDenied começa false', () => {
    expect(useLessonData().accessDenied.value).toBe(false)
  })

  it('accessDenied vira true quando o backend responde 403 e o erro continua propagando', async () => {
    lessonService.show.mockRejectedValue({ response: { status: 403 } })
    const { accessDenied, lesson: lessonRef, fetchLesson } = useLessonData()
    await expect(fetchLesson(5)).rejects.toBeTruthy()
    expect(accessDenied.value).toBe(true)
    expect(lessonRef.value).toBeNull()
  })

  it('accessDenied continua false para outros erros (404, 500, rede)', async () => {
    const { accessDenied, fetchLesson } = useLessonData()
    for (const err of [{ response: { status: 404 } }, { response: { status: 500 } }, new Error('Network')]) {
      lessonService.show.mockRejectedValueOnce(err)
      await expect(fetchLesson(5)).rejects.toBeTruthy()
      expect(accessDenied.value).toBe(false)
    }
  })

  it('accessDenied é zerado numa nova busca bem-sucedida', async () => {
    const { accessDenied, fetchLesson } = useLessonData()
    lessonService.show.mockRejectedValueOnce({ response: { status: 403 } })
    await expect(fetchLesson(5)).rejects.toBeTruthy()
    expect(accessDenied.value).toBe(true)

    lessonService.show.mockResolvedValueOnce({ data: lesson })
    await fetchLesson(5)
    expect(accessDenied.value).toBe(false)
  })

  it('hasVideo é false sem aula carregada', () => {
    const { hasVideo } = useLessonData()
    expect(hasVideo.value).toBe(false)
  })

  it('hasVideo é true quando a aula tem video_path', async () => {
    lessonService.show.mockResolvedValue({ data: { id: 5, video_path: 'lessons/5/video.mp4' } })
    const { hasVideo, fetchLesson } = useLessonData()
    await fetchLesson(5)
    expect(hasVideo.value).toBe(true)
  })

  it('hasVideo é false quando a aula é só de anexo (video_path nulo)', async () => {
    lessonService.show.mockResolvedValue({ data: { id: 6, video_path: null, attachments: [{ id: 1 }] } })
    const { hasVideo, fetchLesson } = useLessonData()
    await fetchLesson(6)
    expect(hasVideo.value).toBe(false)
  })
})
