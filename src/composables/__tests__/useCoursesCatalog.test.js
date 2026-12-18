import { describe, it, expect, vi, beforeEach } from 'vitest'
import { useCoursesCatalog } from '../useCoursesCatalog'

vi.mock('@/services/course.service', () => ({
  default: { getByUserPreferences: vi.fn() },
}))
vi.mock('@/services/auth.service', () => ({
  default: { getUser: vi.fn() },
}))
vi.mock('@/lib/logger', () => ({ default: { error: vi.fn(), warn: vi.fn() } }))
import courseService from '@/services/course.service'
import authService from '@/services/auth.service'
import logger from '@/lib/logger'

vi.stubGlobal('scrollTo', vi.fn())

const makeT = () => (key) => key

function makeCatalog() {
  return useCoursesCatalog({ t: makeT() })
}

beforeEach(() => vi.clearAllMocks())

describe('useCoursesCatalog', () => {
  // ── entitySections ─────────────────────────────────────────────────────────
  describe('entitySections', () => {
    it('groups preference courses by entity and returns top 2', () => {
      const { preferenceCourses, entitySections } = makeCatalog()
      preferenceCourses.value = [
        { training: { entity: { id: 1, name: 'Acme' } } },
        { training: { entity: { id: 1, name: 'Acme' } } },
        { training: { entity: { id: 2, name: 'BetaCorp' } } },
        { training: { entity: { id: 3, name: 'GammaInc' } } },
      ]
      expect(entitySections.value).toHaveLength(2)
      // Top entity (most courses) should be Acme with 2 courses
      expect(entitySections.value[0].title).toBe('Acme')
      expect(entitySections.value[0].courses).toHaveLength(2)
    })

    it('returns empty when no preference courses', () => {
      const { entitySections } = makeCatalog()
      expect(entitySections.value).toHaveLength(0)
    })
  })

  // ── cursos que o usuário já tem ────────────────────────────────────────────
  describe('hideOwned', () => {
    const owned = new Set([1, 3])
    const make = () => {
      return useCoursesCatalog({ t: makeT(), isOwned: (id) => owned.has(id) })
    }

    it('tira da lista os cursos que o usuário já tem', () => {
      const { hideOwned } = make()
      expect(hideOwned([{ id: 1 }, { id: 2 }, { id: 3 }, { id: 4 }]).map((c) => c.id)).toEqual([2, 4])
    })

    it('aceita lista vazia ou ausente', () => {
      const { hideOwned } = make()
      expect(hideOwned([])).toEqual([])
      expect(hideOwned(undefined)).toEqual([])
    })

    it('sem a dependência, nada é escondido', () => {
      const { hideOwned } = makeCatalog()
      expect(hideOwned([{ id: 1 }])).toHaveLength(1)
    })

    it('as seções de entidade e de tipo não trazem cursos que o usuário já tem', () => {
      const { preferenceCourses, entitySections, trainingTypeSections } = make()
      const training = { entity: { id: 9, name: 'Acme' }, training_type: 'technical' }
      preferenceCourses.value = [
        { id: 1, training },
        { id: 2, training },
      ]
      expect(entitySections.value[0].courses.map((c) => c.id)).toEqual([2])
      expect(trainingTypeSections.value[0].courses.map((c) => c.id)).toEqual([2])
    })

    it('uma seção em que todos os cursos já são do usuário some', () => {
      const { preferenceCourses, entitySections } = make()
      preferenceCourses.value = [{ id: 1, training: { entity: { id: 9, name: 'Acme' } } }]
      expect(entitySections.value).toHaveLength(0)
    })
  })

  // ── carouselSections ──────────────────────────────────────────────────────
  describe('carouselSections', () => {
    it('junta entidades e tipos numa lista, com o título de cada seção pronto', () => {
      const { preferenceCourses, carouselSections } = makeCatalog()
      const training = { entity: { id: 9, name: 'Acme' }, training_type: 'technical' }
      preferenceCourses.value = [{ id: 1, training }]
      expect(carouselSections.value.map((s) => s.id)).toEqual(['entity-9', 'type-technical'])
      expect(carouselSections.value[0].heading).toBe('courses_catalog.courses_by_entity')
      expect(carouselSections.value[1].heading).toBe('courses_catalog.courses_by_type')
    })

    it('sem cursos de preferência, não há seções', () => {
      expect(makeCatalog().carouselSections.value).toEqual([])
    })
  })

  // ── trainingTypeSections ──────────────────────────────────────────────────
  describe('trainingTypeSections', () => {
    it('groups preference courses by training type and returns top 2', () => {
      const { preferenceCourses, trainingTypeSections } = makeCatalog()
      preferenceCourses.value = [
        { training: { entity: { id: 1 }, training_type: 'commercial' } },
        { training: { entity: { id: 1 }, training_type: 'commercial' } },
        { training: { entity: { id: 2 }, training_type: 'technical' } },
        { training: { entity: { id: 3 }, training_type: 'financial' } },
      ]
      expect(trainingTypeSections.value).toHaveLength(2)
      expect(trainingTypeSections.value[0].courses).toHaveLength(2)
    })
  })

  // ── loadPreferenceCourses ─────────────────────────────────────────────────
  describe('loadPreferenceCourses', () => {
    it('does nothing when no user is authenticated', async () => {
      authService.getUser.mockReturnValue(null)
      const { loadPreferenceCourses, preferenceCourses } = makeCatalog()
      await loadPreferenceCourses()
      expect(courseService.getByUserPreferences).not.toHaveBeenCalled()
      expect(preferenceCourses.value).toHaveLength(0)
    })

    it('populates preferenceCourses for authenticated user', async () => {
      authService.getUser.mockReturnValue({ id: 5 })
      courseService.getByUserPreferences.mockResolvedValue({ data: [{ id: 1 }, { id: 2 }] })
      const { loadPreferenceCourses, preferenceCourses } = makeCatalog()
      await loadPreferenceCourses()
      expect(preferenceCourses.value).toHaveLength(2)
    })

    it('não lança em caso de erro, mas registra a falha no logger', async () => {
      authService.getUser.mockReturnValue({ id: 5 })
      const failure = new Error('network')
      courseService.getByUserPreferences.mockRejectedValue(failure)
      const { loadPreferenceCourses, preferenceCourses } = makeCatalog()
      await expect(loadPreferenceCourses()).resolves.not.toThrow()
      expect(preferenceCourses.value).toHaveLength(0)
      expect(logger.error).toHaveBeenCalledWith('Failed to load preference courses', failure)
    })
  })

  // ── setas dos carrosséis ──────────────────────────────────────────────────
  describe('scroll das seções', () => {
    const track = (over = {}) => ({
      scrollLeft: 0,
      scrollWidth: 1000,
      clientWidth: 400,
      scrollBy: vi.fn(),
      ...over,
    })

    it('no início só pode rolar para a direita', () => {
      const { registerScrollEl, checkScroll, canScroll } = makeCatalog()
      registerScrollEl('entity-1', track())
      checkScroll('entity-1')
      expect(canScroll('entity-1', 'left')).toBe(false)
      expect(canScroll('entity-1', 'right')).toBe(true)
    })

    it('no meio pode rolar para os dois lados', () => {
      const { registerScrollEl, checkScroll, canScroll } = makeCatalog()
      registerScrollEl('a', track({ scrollLeft: 300 }))
      checkScroll('a')
      expect(canScroll('a', 'left')).toBe(true)
      expect(canScroll('a', 'right')).toBe(true)
    })

    it('no fim só pode rolar para a esquerda', () => {
      const { registerScrollEl, checkScroll, canScroll } = makeCatalog()
      registerScrollEl('a', track({ scrollLeft: 600 }))
      checkScroll('a')
      expect(canScroll('a', 'left')).toBe(true)
      expect(canScroll('a', 'right')).toBe(false)
    })

    it('conteúdo que cabe na tela não mostra seta nenhuma', () => {
      const { registerScrollEl, checkScroll, canScroll } = makeCatalog()
      registerScrollEl('a', track({ scrollWidth: 400 }))
      checkScroll('a')
      expect(canScroll('a', 'left')).toBe(false)
      expect(canScroll('a', 'right')).toBe(false)
    })

    it('o estado é reativo: atualiza ao rolar de novo', () => {
      const { registerScrollEl, checkScroll, canScroll } = makeCatalog()
      const el = track()
      registerScrollEl('a', el)
      checkScroll('a')
      expect(canScroll('a', 'left')).toBe(false)
      el.scrollLeft = 200
      checkScroll('a')
      expect(canScroll('a', 'left')).toBe(true)
    })

    it('seção sem elemento registrado (ou removido) não quebra e não tem setas', () => {
      const { registerScrollEl, checkScroll, canScroll, scrollSection } = makeCatalog()
      expect(() => checkScroll('x')).not.toThrow()
      expect(() => scrollSection('x', 'left')).not.toThrow()
      expect(canScroll('x', 'right')).toBe(false)
      registerScrollEl('x', track())
      registerScrollEl('x', null)
      checkScroll('x')
      expect(canScroll('x', 'right')).toBe(false)
    })

    it('scrollSection rola 1000px para o lado pedido', () => {
      const { registerScrollEl, scrollSection } = makeCatalog()
      const el = track()
      registerScrollEl('a', el)
      scrollSection('a', 'left')
      scrollSection('a', 'right')
      expect(el.scrollBy).toHaveBeenNthCalledWith(1, { left: -1000, behavior: 'smooth' })
      expect(el.scrollBy).toHaveBeenNthCalledWith(2, { left: 1000, behavior: 'smooth' })
    })

    it('checkAllScroll confere todas as seções (entidade e tipo)', async () => {
      authService.getUser.mockReturnValue({ id: 5 })
      courseService.getByUserPreferences.mockResolvedValue({
        data: [{ id: 1, training: { training_type: 'technical', entity: { id: 9, name: 'E' } } }],
      })
      const { loadPreferenceCourses, registerScrollEl, checkAllScroll, canScroll } = makeCatalog()
      await loadPreferenceCourses()
      registerScrollEl('entity-9', track())
      registerScrollEl('type-technical', track())
      checkAllScroll()
      expect(canScroll('entity-9', 'right')).toBe(true)
      expect(canScroll('type-technical', 'right')).toBe(true)
    })
  })
})
