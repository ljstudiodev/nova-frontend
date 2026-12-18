import { ref } from 'vue'
import userProgressService from '@/services/userProgress.service'
import { emitAchievementTrigger } from '@/lib/achievementEvents'

/**
 * Gerencia o progresso do usuário em uma aula:
 * carregamento inicial, envio periódico ao backend e marcação de conclusão.
 *
 * @param {object} authStore - store de autenticação (precisa de authStore.user?.id)
 */
export function useLessonProgress(authStore) {
  const userProgressId = ref(null)
  const isMarkingComplete = ref(false)
  let progressInterval = null

  /**
   * Carrega o progresso existente para a aula.
   * Define userProgressId e retorna o objeto de progresso (ou null).
   */
  const loadInitialProgress = async (lessonId) => {
    const userId = authStore.user?.id
    if (!userId || !lessonId) return null

    try {
      const response = await userProgressService.list({
        user_id: userId,
        lesson_id: lessonId,
        perPage: 1,
      })
      const progress = (response?.data ?? [])[0] ?? null
      if (progress) userProgressId.value = progress.id
      return progress
    } catch {
      return null
    }
  }

  /**
   * Envia o tempo assistido ao backend (upsert silencioso).
   */
  const sendProgressToBackend = async (lessonId, seconds) => {
    const userId = authStore.user?.id
    if (!userId || !lessonId) return

    try {
      const payload = { progress_time: Math.floor(seconds) }
      if (userProgressId.value) {
        await userProgressService.update(userProgressId.value, payload)
      } else {
        const result = await userProgressService.create({
          user_id: userId,
          lesson_id: lessonId,
          // O create exige `is_completed`; o tempo assistido nunca conclui a aula.
          is_completed: false,
          ...payload,
        })
        userProgressId.value = result?.data?.id ?? result?.id ?? null
      }
    } catch {
      // falha silenciosa — o progresso local já foi salvo
    }
  }

  /**
   * Inicia o intervalo de envio de progresso (a cada 10s).
   * @param {Function} getTimeFn   retorna o tempo atual em segundos
   * @param {string|number} lessonId
   * @param {Function} [onSaveLocal]  callback opcional para salvar tempo local (ex: localStorage)
   */
  const startProgressInterval = (getTimeFn, lessonId, onSaveLocal) => {
    stopProgressInterval()
    progressInterval = setInterval(async () => {
      const time = getTimeFn()
      if (time <= 0) return
      onSaveLocal?.(time)
      await sendProgressToBackend(lessonId, time)
    }, 10000)
  }

  const stopProgressInterval = () => {
    if (progressInterval) {
      clearInterval(progressInterval)
      progressInterval = null
    }
  }

  /**
   * Marca a aula como concluída.
   *
   * Sem progresso ainda, o create já vai com `is_completed: true` (o backend exige o campo no create),
   * sem segundo passo. Com progresso existente, atualiza com `is_completed: true`. A data de conclusão
   * (`completed_at`) é definida pelo servidor — enviá-la dá 422 ("The completed at field is prohibited").
   * Retorna true em sucesso, false em falha.
   */
  const markAsCompleted = async (lessonId) => {
    if (isMarkingComplete.value) return false
    isMarkingComplete.value = true

    try {
      const userId = authStore.user?.id
      if (userProgressId.value) {
        // Sem progress_time: concluir não deve zerar o tempo assistido já enviado.
        await userProgressService.update(userProgressId.value, { is_completed: true })
      } else {
        const result = await userProgressService.create({ user_id: userId, lesson_id: lessonId, is_completed: true })
        userProgressId.value = result?.data?.id ?? result?.id ?? null
      }
      emitAchievementTrigger()
      return true
    } catch {
      return false
    } finally {
      isMarkingComplete.value = false
    }
  }

  return {
    userProgressId,
    isMarkingComplete,
    loadInitialProgress,
    sendProgressToBackend,
    startProgressInterval,
    stopProgressInterval,
    markAsCompleted,
  }
}
