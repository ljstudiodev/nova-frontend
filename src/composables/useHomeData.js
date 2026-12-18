import { ref } from 'vue'
import api from '@/lib/axios'
import preferenceService from '@/services/preference.service'
import { getCourseEntityColor } from '@/lib/entityColors'

/**
 * useHomeData — data fetching and transformation for HomeView.
 *
 * Fetches user progress, enrolled courses and suggested courses; transforms
 * the raw API responses into the shapes expected by widget components.
 *
 * Fluxo em duas fases:
 *   Fase 1 (paralela): última aula acessada + cursos matriculados + preferências
 *   Fase 2 (paralela): progresso filtrado pelos course_ids matriculados + catálogo
 *
 * O filtro course_id (adicionado ao backend em c2f7645) reduz a query de
 * progresso para apenas os cursos em que o usuário está matriculado, sem
 * trazer registros de cursos antigos ou não relacionados.
 *
 * @param {Object} deps
 * @param {Object} deps.authStore  Auth Pinia store (provides user.id).
 */
export function useHomeData({ authStore }) {
  // ─── State ────────────────────────────────────────────────────────────────
  const loadingLastLesson = ref(false)
  const loadingCourses = ref(false)
  const loadingSuggested = ref(false)

  const lastLesson = ref({
    courseName: '',
    currentLesson: 0,
    lessonName: '',
    progress: 0,
    completedLessons: 0,
    totalLessons: 0,
    progressTime: null,
    courseId: null,
    lessonId: null,
    entityLogo: null,
    entityId: null,
    entityColor: null,
    thumbnail_path: null,
  })

  const currentCourses = ref([])
  const suggestedCourses = ref([])
  const hasLastLesson = ref(false)

  // ─── Private helpers ──────────────────────────────────────────────────────
  const _getCourseFromProgress = (entry) => entry?.lesson?.node?.course ?? null

  const _extractEntityInfo = (course) => ({
    entityName: course?.training?.entity?.name ?? null,
    entityLogo: course?.training?.entity?.logo ?? null,
    entityColor: getCourseEntityColor(course),
    entityId: course?.training?.entity?.id ?? null,
    trainingId: course?.training?.id ?? course?.training_id ?? null,
    trainingName: course?.training?.name ?? null,
    thumbnail_path: course?.thumbnail_path ?? null,
  })

  const _mapCatalogCourse = (course) => ({
    id: course.id,
    name: course.name,
    price: course.price ?? 0,
    thumbnail_path: course.thumbnail_path ?? null,
    trainingName: course.training?.name ?? null,
    entityName: course.training?.entity?.name ?? null,
    entityLogo: course.training?.entity?.logo ?? null,
    entityId: course.training?.entity?.id ?? null,
    entityColor: getCourseEntityColor(course),
  })

  // ─── Load ─────────────────────────────────────────────────────────────────
  const loadHomeData = async () => {
    const userId = authStore.user?.id
    if (!userId) {
      loadingLastLesson.value = false
      loadingCourses.value = false
      loadingSuggested.value = false
      return
    }

    loadingLastLesson.value = true
    loadingCourses.value = true
    loadingSuggested.value = true

    // ── Fase 1: última aula + cursos matriculados + preferências (paralelo) ──
    const [lastLessonResult, enrolledResult, preferencesResult] = await Promise.allSettled([
      api.get('/users-progress/list', {
        params: {
          user_id: userId,
          only_not_completed_courses: 1,
          orderColumn: 'updated_at',
          orderDirection: 'DESC',
          perPage: 1,
        },
      }),
      api.get(`/users/${userId}/courses`, { params: { perPage: 500 } }),
      preferenceService.listByUser(userId),
    ])

    // IDs dos cursos matriculados — usados para filtrar o progresso na fase 2
    const enrolledCourses = enrolledResult.status === 'fulfilled'
      ? (enrolledResult.value.data?.data ?? [])
      : []
    const enrolledCourseIds = new Set(enrolledCourses.map((c) => c.course_id))
    const courseIdList = enrolledCourses.map((c) => c.course_id)

    // ── Última aula (pode exibir imediatamente) ────────────────────────────
    const lastLessonItems = lastLessonResult.status === 'fulfilled'
      ? (lastLessonResult.value.data?.data ?? [])
      : []

    if (lastLessonItems.length > 0) {
      const last = lastLessonItems[0]
      const course = _getCourseFromProgress(last)
      const entity = _extractEntityInfo(course)
      lastLesson.value = {
        courseName: course?.name ?? '',
        currentLesson: last.lesson?.order ?? 1,
        lessonName: last.lesson?.name ?? '',
        progress: 0,
        completedLessons: 0,
        totalLessons: 0,
        progressTime: last.progress_time ?? null,
        courseId: course?.id ?? null,
        lessonId: last.lesson?.id ?? null,
        entityLogo: entity.entityLogo,
        entityId: entity.entityId,
        entityColor: entity.entityColor,
        thumbnail_path: entity.thumbnail_path,
      }
      hasLastLesson.value = true
    } else {
      hasLastLesson.value = false
    }
    loadingLastLesson.value = false

    // ── Fase 2: progresso filtrado por curso_id + catálogo (paralelo) ──────
    // O filtro course_id (backend c2f7645) retorna apenas os registros dos
    // cursos matriculados, sem precisar de perPage arbitrariamente alto.
    const [progressResult, catalogResult] = await Promise.allSettled([
      courseIdList.length > 0
        ? api.get('/users-progress/list', {
            params: {
              user_id: userId,
              course_id: courseIdList,
              orderColumn: 'updated_at',
              orderDirection: 'DESC',
            },
          })
        : Promise.resolve({ data: { data: [] } }),
      api.get('/courses/list', { params: { perPage: 100 } }),
    ])

    // ── Cursos em progresso (agrupados pelo Map) ───────────────────────────
    const progressItems = progressResult.status === 'fulfilled'
      ? (progressResult.value.data?.data ?? [])
      : []

    const courseMap = new Map()
    for (const item of progressItems) {
      const course = _getCourseFromProgress(item)
      if (!course?.id) continue
      if (!courseMap.has(course.id)) {
        courseMap.set(course.id, {
          id: course.id,
          name: course.name,
          lessonsCount: course.lessons_count ?? 0,
          completedLessons: 0,
          ..._extractEntityInfo(course),
        })
      }
      const entry = courseMap.get(course.id)
      if (item.is_completed) entry.completedLessons++
    }

    // Matriculados que ainda não têm nenhum registro de progresso também são
    // "em andamento" (0%): entram depois dos que já têm progresso, que já vêm
    // do mais recente para o mais antigo.
    for (const enrolled of enrolledCourses) {
      if (courseMap.has(enrolled.course_id)) continue
      courseMap.set(enrolled.course_id, {
        id: enrolled.course_id,
        name: enrolled.course_name ?? '',
        lessonsCount: 0,
        completedLessons: 0,
        ..._extractEntityInfo(null),
        thumbnail_path: enrolled.thumbnail_path ?? null,
      })
    }

    // Cursos concluídos (todas as aulas feitas, ou vínculo marcado como
    // concluído) saem da lista de "em andamento".
    const completedByEnrollment = new Set(
      enrolledCourses.filter((c) => c.is_completed || c.completed_at).map((c) => c.course_id),
    )
    const isFinished = (c) =>
      completedByEnrollment.has(c.id) ||
      (c.lessonsCount > 0 && c.completedLessons >= c.lessonsCount)

    currentCourses.value = [...courseMap.values()]
      .filter((c) => !isFinished(c))
      .slice(0, 6)
      .map((c) => ({
        id: c.id,
        name: c.name,
        completedLessons: c.completedLessons,
        totalLessons: c.lessonsCount,
        progress: c.lessonsCount > 0
          ? Math.round((c.completedLessons / c.lessonsCount) * 100)
          : 0,
        trainingName: c.trainingName,
        thumbnail_path: c.thumbnail_path,
        entityName: c.entityName,
        entityLogo: c.entityLogo,
        entityId: c.entityId,
        entityColor: c.entityColor,
      }))
    loadingCourses.value = false

    // Back-fill progresso na última aula
    if (lastLesson.value.courseId) {
      const lc = courseMap.get(lastLesson.value.courseId)
      if (lc) {
        lastLesson.value.completedLessons = lc.completedLessons
        lastLesson.value.totalLessons = lc.lessonsCount
        lastLesson.value.progress = lc.lessonsCount > 0
          ? Math.round((lc.completedLessons / lc.lessonsCount) * 100)
          : 0
      }
    }

    // ── Cursos sugeridos ───────────────────────────────────────────────────
    const preferences = preferencesResult.status === 'fulfilled'
      ? (Array.isArray(preferencesResult.value) ? preferencesResult.value : [])
      : []

    const preferredEntityIds = new Set(preferences.map((p) => p.entity?.id).filter(Boolean))
    const preferredTrainingTypes = new Set(preferences.map((p) => p.training_type).filter(Boolean))
    const hasPreferences = preferredEntityIds.size > 0 || preferredTrainingTypes.size > 0

    const fallbackTrainingIds = new Set([...courseMap.values()].map((c) => c.trainingId).filter(Boolean))
    const fallbackEntityIds = new Set([...courseMap.values()].map((c) => c.entityId).filter(Boolean))

    const allCourses = catalogResult.status === 'fulfilled'
      ? (catalogResult.value.data?.data ?? [])
      : []

    const related = []
    for (const course of allCourses) {
      if (enrolledCourseIds.has(course.id)) continue
      const courseEntityId = course.training?.entity?.id ?? null
      const courseTrainingType = course.training?.training_type ?? null
      const courseTrainingId = course.training_id ?? course.training?.id ?? null

      const matchesPreferences = hasPreferences && (
        (courseEntityId !== null && preferredEntityIds.has(courseEntityId)) ||
        (courseTrainingType !== null && preferredTrainingTypes.has(courseTrainingType))
      )
      const matchesFallback = !hasPreferences && (
        (courseTrainingId !== null && fallbackTrainingIds.has(courseTrainingId)) ||
        (courseEntityId !== null && fallbackEntityIds.has(courseEntityId))
      )

      if (matchesPreferences || matchesFallback) related.push(_mapCatalogCourse(course))
      if (related.length >= 8) break
    }

    suggestedCourses.value = related.length === 0 && allCourses.length > 0
      ? allCourses.filter((c) => !enrolledCourseIds.has(c.id)).slice(0, 8).map(_mapCatalogCourse)
      : related

    loadingSuggested.value = false
  }

  return {
    loadingLastLesson,
    loadingCourses,
    loadingSuggested,
    hasLastLesson,
    lastLesson,
    currentCourses,
    suggestedCourses,
    loadHomeData,
  }
}
