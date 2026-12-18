import { ref, computed } from 'vue'
import lessonService from '@/services/lesson.service'

/**
 * useLessonData — fetches a single lesson from the API.
 *
 * Keeps `lesson` as a reactive ref so downstream composables
 * (useVideoPlayer, useLessonProgress) can observe changes.
 *
 * Error handling is left to the caller so it can be combined with
 * the course/nodes loading error state in LessonDetails.
 */
export function useLessonData() {
  const lesson = ref(null)
  // 403 = o backend recusou a aula (aluno sem matrícula no curso).
  const accessDenied = ref(false)

  // Aula sem vídeo (só anexo) não deve montar o player — ver LessonDetails.
  const hasVideo = computed(() => !!lesson.value?.video_path)

  /**
   * Fetches the lesson and populates `lesson.value`.
   * Throws on failure so the caller's try/catch can set the view error state.
   *
   * @param {string|number} lessonId
   * @returns {Object} The fetched lesson.
   */
  const fetchLesson = async (lessonId) => {
    accessDenied.value = false
    try {
      const response = await lessonService.show(lessonId)
      lesson.value = response.data || response
      return lesson.value
    } catch (error) {
      accessDenied.value = error?.response?.status === 403
      throw error
    }
  }

  return { lesson, hasVideo, accessDenied, fetchLesson }
}
