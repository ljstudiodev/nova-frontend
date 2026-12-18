import { ref, computed } from 'vue'
import courseService from '@/services/course.service'
import authService from '@/services/auth.service'
import logger from '@/lib/logger'

/**
 * useCoursesCatalog — preference-course loading, section grouping and carousel scroll
 * logic for CoursesCatalogView. (The filtered list lives in useCatalogFilters.)
 *
 * What stays in the view: DOM scroll refs, addCart/goToCourse store/router
 * delegates (1-line calls), i18n label maps and the wishlist store setup.
 *
 * @param {Object} deps
 * @param {Function} deps.t             i18n translate function.
 * @param {Function} [deps.isOwned]     (courseId) => boolean. Cursos que o usuário já tem não são
 *                                      oferecidos: saem das seções e da lista (ver `hideOwned`).
 */
export function useCoursesCatalog({ t, isOwned = () => false }) {
  const preferenceCourses = ref([])

  /** Tira de uma lista os cursos que o usuário já tem. */
  const hideOwned = (list) => (list ?? []).filter((course) => !isOwned(course.id))
  const offeredPreferenceCourses = computed(() => hideOwned(preferenceCourses.value))

  // ─── Preference-course sections ───────────────────────────────────────────
  /**
   * Groups preference courses by entity and returns the top 2 entities
   * with up to 15 courses each.
   */
  const entitySections = computed(() => {
    const groups = {}
    offeredPreferenceCourses.value.forEach((course) => {
      if (!course.training?.entity) return
      const id = course.training.entity.id
      if (!groups[id]) {
        groups[id] = { entity: course.training.entity, courses: [] }
      }
      groups[id].courses.push(course)
    })

    return Object.entries(groups)
      .sort((a, b) => b[1].courses.length - a[1].courses.length)
      .slice(0, 2)
      .map(([id, data]) => ({
        id: `entity-${id}`,
        title: data.entity.name,
        courses: data.courses.slice(0, 15),
        total: data.courses.length,
        canScrollLeft: false,
        canScrollRight: false,
      }))
  })

  /**
   * Groups preference courses by training type and returns the top 2 types
   * with up to 15 courses each.
   */
  const trainingTypeLabels = computed(() => ({
    commercial: t('courses_catalog.type_commercial'),
    technical: t('courses_catalog.type_technical'),
    operations: t('courses_catalog.type_operations'),
    financial: t('courses_catalog.type_financial'),
    marketing: t('courses_catalog.type_marketing'),
    communication: t('courses_catalog.type_communication'),
  }))

  const trainingTypeSections = computed(() => {
    const groups = {}
    offeredPreferenceCourses.value.forEach((course) => {
      if (!course.training?.training_type) return
      const type = course.training.training_type
      if (!groups[type]) {
        groups[type] = { type, courses: [] }
      }
      groups[type].courses.push(course)
    })

    return Object.entries(groups)
      .sort((a, b) => b[1].courses.length - a[1].courses.length)
      .slice(0, 2)
      .map(([type, data]) => ({
        id: `type-${type}`,
        title: trainingTypeLabels.value[type] || type,
        courses: data.courses.slice(0, 15),
        total: data.courses.length,
        canScrollLeft: false,
        canScrollRight: false,
      }))
  })

  /**
   * As seções de carrossel numa lista só (entidades primeiro, depois tipos), já com o título pronto:
   * a tela desenha todas com o mesmo bloco, sem repetir o marcado.
   */
  const carouselSections = computed(() => [
    ...entitySections.value.map((section) => ({
      ...section,
      heading: t('courses_catalog.courses_by_entity', { entity: section.title }),
    })),
    ...trainingTypeSections.value.map((section) => ({
      ...section,
      heading: t('courses_catalog.courses_by_type', { type: section.title }),
    })),
  ])

  // ─── Carousel scroll arrows ───────────────────────────────────────────────
  // Elements live in a plain object (not reactive); only the left/right flags
  // are reactive, so the arrows react to scrolling.
  const scrollEls = {}
  const scrollState = ref({})

  /** Function ref for each carousel track: `:ref="(el) => registerScrollEl(id, el)"`. */
  const registerScrollEl = (sectionId, el) => {
    if (el) scrollEls[sectionId] = el
    else delete scrollEls[sectionId]
  }

  const checkScroll = (sectionId) => {
    const el = scrollEls[sectionId]
    if (!el) return
    scrollState.value = {
      ...scrollState.value,
      [sectionId]: {
        left: el.scrollLeft > 10,
        right: el.scrollLeft < el.scrollWidth - el.clientWidth - 10,
      },
    }
  }

  const canScroll = (sectionId, direction) => !!scrollState.value[sectionId]?.[direction]

  const scrollSection = (sectionId, direction) => {
    scrollEls[sectionId]?.scrollBy({ left: direction === 'left' ? -1000 : 1000, behavior: 'smooth' })
  }

  const checkAllScroll = () => {
    carouselSections.value.forEach((section) => checkScroll(section.id))
  }

  // ─── Load ─────────────────────────────────────────────────────────────────
  /**
   * Loads courses tailored to the current user's preferences.
   * Falls back silently on error.
   */
  const loadPreferenceCourses = async () => {
    try {
      const user = authService.getUser()
      if (user?.id) {
        const response = await courseService.getByUserPreferences(user.id, { perPage: 50 })
        preferenceCourses.value = response.data || []
      }
    } catch (error) {
      // The catalog still works without the personalised sections, but the
      // failure must be visible (a wrong route used to hide them silently).
      logger.error('Failed to load preference courses', error)
    }
  }

  return {
    preferenceCourses,
    hideOwned,
    trainingTypeLabels,
    entitySections,
    trainingTypeSections,
    carouselSections,
    loadPreferenceCourses,
    registerScrollEl,
    checkScroll,
    checkAllScroll,
    canScroll,
    scrollSection,
  }
}
