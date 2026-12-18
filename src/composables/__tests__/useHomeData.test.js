import { describe, it, expect, vi, beforeEach } from 'vitest'
import { useHomeData } from '../useHomeData'

vi.mock('@/lib/axios', () => ({
  default: { get: vi.fn() },
}))

vi.mock('@/services/preference.service', () => ({
  default: { listByUser: vi.fn() },
}))

import api from '@/lib/axios'
import preferenceService from '@/services/preference.service'

// ─── Helpers ──────────────────────────────────────────────────────────────────

function make(userId = 1) {
  const authStore = { user: { id: userId } }
  return { ...useHomeData({ authStore }), authStore }
}

/**
 * Monta um item de users-progress com a estrutura aninhada completa.
 * lessons_count representa o total real de aulas do curso (vem do CourseResource).
 */
const makeProgressItem = (courseId = 1, lessonId = 1, opts = {}) => ({
  lesson: {
    id: lessonId,
    name: 'Aula 1',
    order: 1,
    node: {
      course: {
        id: courseId,
        name: 'Curso A',
        lessons_count: opts.lessons_count ?? 10,
        thumbnail_path: opts.thumbnail_path ?? null,
        training: {
          id: 10,
          name: 'Trilha X',
          training_type: 'online',
          entity: { id: 5, name: 'Org', logo: 'logo.png', dominant_color: '#fff' },
        },
      },
    },
  },
  is_completed: opts.is_completed ?? false,
  progress_time: opts.progress_time ?? null,
})

/** Item retornado por /users/{id}/courses */
const makeEnrolled = (courseId = 1) => ({ course_id: courseId, course_name: 'Curso A', completed_at: null })

/**
 * Configura os mocks de api.get para o novo fluxo em duas fases:
 *
 *   Fase 1 (paralela):
 *     call 1 — /users-progress/list?perPage=1   (última aula)
 *     call 2 — /users/{id}/courses              (cursos matriculados)
 *     (preferenceService é mock separado)
 *
 *   Fase 2 (paralela):
 *     call 3 — /users-progress/list?course_id=  (progresso filtrado)
 *     call 4 — /courses/list                    (catálogo)
 */
function mockPhases({ lastLesson, enrolled, progress, catalog }) {
  api.get
    .mockResolvedValueOnce({ data: { data: lastLesson } })   // fase 1 — última aula
    .mockResolvedValueOnce({ data: { data: enrolled } })     // fase 1 — matriculados
    .mockResolvedValueOnce({ data: { data: progress } })     // fase 2 — progresso filtrado
    .mockResolvedValueOnce({ data: { data: catalog } })      // fase 2 — catálogo
}

beforeEach(() => {
  vi.clearAllMocks()
  preferenceService.listByUser.mockResolvedValue([])
})

// ─── Estado inicial ────────────────────────────────────────────────────────────

describe('useHomeData – estado inicial', () => {
  it('inicia com loading false e coleções vazias', () => {
    const { loadingLastLesson, loadingCourses, loadingSuggested, currentCourses, suggestedCourses } = make()
    expect(loadingLastLesson.value).toBe(false)
    expect(loadingCourses.value).toBe(false)
    expect(loadingSuggested.value).toBe(false)
    expect(currentCourses.value).toEqual([])
    expect(suggestedCourses.value).toEqual([])
  })
})

// ─── Sem userId ───────────────────────────────────────────────────────────────

describe('loadHomeData – sem userId', () => {
  it('não chama a API quando user é null', async () => {
    const { loadHomeData } = useHomeData({ authStore: { user: null } })
    await loadHomeData()
    expect(api.get).not.toHaveBeenCalled()
  })
})

// ─── Caminho feliz ────────────────────────────────────────────────────────────

describe('loadHomeData – caminho feliz', () => {
  it('popula lastLesson a partir do primeiro item de progresso', async () => {
    const item = makeProgressItem(1, 1, { progress_time: 120 })
    mockPhases({
      lastLesson: [item],
      enrolled:   [makeEnrolled(1)],
      progress:   [item],
      catalog:    [],
    })

    const { loadHomeData, lastLesson } = make()
    await loadHomeData()

    expect(lastLesson.value.courseName).toBe('Curso A')
    expect(lastLesson.value.lessonName).toBe('Aula 1')
    expect(lastLesson.value.progressTime).toBe(120)
    expect(lastLesson.value.courseId).toBe(1)
  })

  it('popula currentCourses agrupados por curso usando lessons_count real', async () => {
    // Curso com 10 aulas reais; usuário visitou 2, completou 1
    const items = [
      makeProgressItem(1, 1, { is_completed: true,  lessons_count: 10 }),
      makeProgressItem(1, 2, { is_completed: false, lessons_count: 10 }),
    ]
    mockPhases({
      lastLesson: [items[0]],
      enrolled:   [makeEnrolled(1)],
      progress:   items,
      catalog:    [],
    })

    const { loadHomeData, currentCourses } = make()
    await loadHomeData()

    expect(currentCourses.value).toHaveLength(1)
    expect(currentCourses.value[0].id).toBe(1)
    expect(currentCourses.value[0].completedLessons).toBe(1)
    expect(currentCourses.value[0].totalLessons).toBe(10)
    expect(currentCourses.value[0].progress).toBe(10)    // 1/10 = 10%
  })

  it('repassa a capa do curso (thumbnail_path) para currentCourses e lastLesson', async () => {
    const item = makeProgressItem(1, 1, { thumbnail_path: 'https://pub/c.png' })
    mockPhases({ lastLesson: [item], enrolled: [makeEnrolled(1)], progress: [item], catalog: [] })

    const { loadHomeData, currentCourses, lastLesson } = make()
    await loadHomeData()

    expect(currentCourses.value[0].thumbnail_path).toBe('https://pub/c.png')
    expect(lastLesson.value.thumbnail_path).toBe('https://pub/c.png')
  })

  it('matrícula sem progresso usa o thumbnail_path da matrícula; sem capa fica nulo', async () => {
    mockPhases({
      lastLesson: [],
      enrolled: [{ ...makeEnrolled(2), thumbnail_path: 'https://pub/m.png' }, makeEnrolled(3)],
      progress: [],
      catalog: [],
    })

    const { loadHomeData, currentCourses } = make()
    await loadHomeData()

    const byId = Object.fromEntries(currentCourses.value.map((c) => [c.id, c.thumbnail_path]))
    expect(byId[2]).toBe('https://pub/m.png')
    expect(byId[3]).toBeNull()
  })

  it('faz back-fill de progresso na lastLesson usando lessons_count real', async () => {
    const items = [
      makeProgressItem(1, 1, { is_completed: true,  lessons_count: 10 }),
      makeProgressItem(1, 2, { is_completed: false, lessons_count: 10 }),
    ]
    mockPhases({
      lastLesson: [items[0]],
      enrolled:   [makeEnrolled(1)],
      progress:   items,
      catalog:    [],
    })

    const { loadHomeData, lastLesson } = make()
    await loadHomeData()

    expect(lastLesson.value.completedLessons).toBe(1)
    expect(lastLesson.value.totalLessons).toBe(10)
    expect(lastLesson.value.progress).toBe(10)
  })

  it('filtra o progresso pelo course_id dos cursos matriculados (fase 2)', async () => {
    const item = makeProgressItem(1, 1)
    mockPhases({
      lastLesson: [item],
      enrolled:   [makeEnrolled(1)],
      progress:   [item],
      catalog:    [],
    })

    const { loadHomeData } = make(1)
    await loadHomeData()

    // A segunda chamada a api.get (fase 2 — progresso filtrado) deve incluir course_id
    const progressCall = api.get.mock.calls[2]
    expect(progressCall[1].params).toHaveProperty('course_id')
    expect(progressCall[1].params.course_id).toContain(1)
  })

  it('matriculado sem nenhum progresso aparece em andamento com 0%, depois dos que têm progresso', async () => {
    const items = [makeProgressItem(1, 1, { is_completed: false, lessons_count: 10 })]
    mockPhases({
      lastLesson: [],
      enrolled:   [makeEnrolled(1), { course_id: 2, course_name: 'Curso Novo', completed_at: null }],
      progress:   items,
      catalog:    [],
    })

    const { loadHomeData, currentCourses } = make()
    await loadHomeData()

    expect(currentCourses.value.map((c) => c.id)).toEqual([1, 2])
    expect(currentCourses.value[1]).toMatchObject({ name: 'Curso Novo', progress: 0, completedLessons: 0, totalLessons: 0 })
  })

  it('curso com todas as aulas concluídas sai de "em andamento"', async () => {
    const items = [
      makeProgressItem(1, 1, { is_completed: true, lessons_count: 1 }),
      makeProgressItem(2, 5, { is_completed: false, lessons_count: 4 }),
    ]
    mockPhases({
      lastLesson: [],
      enrolled:   [makeEnrolled(1), makeEnrolled(2)],
      progress:   items,
      catalog:    [],
    })

    const { loadHomeData, currentCourses } = make()
    await loadHomeData()

    expect(currentCourses.value.map((c) => c.id)).toEqual([2])
  })

  it('vínculo marcado como concluído (completed_at ou is_completed) sai de "em andamento"', async () => {
    mockPhases({
      lastLesson: [],
      enrolled:   [
        { course_id: 1, course_name: 'A', completed_at: '2026-10-01' },
        { course_id: 2, course_name: 'B', is_completed: true },
        { course_id: 3, course_name: 'C', completed_at: null },
      ],
      progress:   [],
      catalog:    [],
    })

    const { loadHomeData, currentCourses } = make()
    await loadHomeData()

    expect(currentCourses.value.map((c) => c.id)).toEqual([3])
  })

  it('matriculado sem nome no vínculo usa string vazia', async () => {
    mockPhases({ lastLesson: [], enrolled: [{ course_id: 9 }], progress: [], catalog: [] })
    const { loadHomeData, currentCourses } = make()
    await loadHomeData()
    expect(currentCourses.value[0]).toMatchObject({ id: 9, name: '' })
  })

  it('não faz request de progresso quando não há cursos matriculados', async () => {
    api.get
      .mockResolvedValueOnce({ data: { data: [] } })   // última aula
      .mockResolvedValueOnce({ data: { data: [] } })   // matriculados (vazio)
      .mockResolvedValueOnce({ data: { data: [] } })   // catálogo

    const { loadHomeData, currentCourses } = make()
    await loadHomeData()

    // api.get chamado 3 vezes: lastLesson + enrolled + catalog (sem progresso)
    expect(api.get).toHaveBeenCalledTimes(3)
    expect(currentCourses.value).toEqual([])
  })

  it('popula suggestedCourses com cursos relacionados não matriculados', async () => {
    const item = makeProgressItem(1, 1)
    const catalogCourse = {
      id: 99,
      name: 'Curso Sugerido',
      price: 0,
      training_id: 10,
      training: { id: 10, name: 'Trilha X', entity: { id: 5, name: 'Org', logo: null, dominant_color: null } },
    }
    mockPhases({
      lastLesson: [item],
      enrolled:   [makeEnrolled(1)],
      progress:   [item],
      catalog:    [catalogCourse],
    })

    const { loadHomeData, suggestedCourses } = make()
    await loadHomeData()

    expect(suggestedCourses.value).toHaveLength(1)
    expect(suggestedCourses.value[0].id).toBe(99)
  })

  it('usa preferências para filtrar sugestões', async () => {
    const item = makeProgressItem(1, 1)
    const matching = {
      id: 99, name: 'Curso por Preferência', price: 0,
      training: { id: 20, name: 'Outra Trilha', training_type: 'online', entity: { id: 99, name: 'Outra Org', logo: null, dominant_color: null } },
    }
    const unrelated = {
      id: 100, name: 'Não Relacionado', price: 0,
      training: { id: 30, name: 'Trilha Z', training_type: 'presential', entity: { id: 88, name: 'Org Z', logo: null, dominant_color: null } },
    }
    preferenceService.listByUser.mockResolvedValue([{ entity: { id: 99 }, training_type: 'online' }])

    mockPhases({
      lastLesson: [item],
      enrolled:   [makeEnrolled(1)],
      progress:   [item],
      catalog:    [matching, unrelated],
    })

    const { loadHomeData, suggestedCourses } = make()
    await loadHomeData()

    expect(suggestedCourses.value).toHaveLength(1)
    expect(suggestedCourses.value[0].id).toBe(99)
  })

  it('exclui cursos já matriculados das sugestões', async () => {
    const item = makeProgressItem(1, 1)
    const alreadyEnrolled = { id: 1, name: 'Já Matriculado', price: 0, training_id: 10 }
    mockPhases({
      lastLesson: [item],
      enrolled:   [makeEnrolled(1)],
      progress:   [item],
      catalog:    [alreadyEnrolled],
    })

    const { loadHomeData, suggestedCourses } = make()
    await loadHomeData()

    expect(suggestedCourses.value.find((c) => c.id === 1)).toBeUndefined()
  })

  it('usa os 8 primeiros do catálogo quando não há relacionados', async () => {
    api.get
      .mockResolvedValueOnce({ data: { data: [] } })   // última aula
      .mockResolvedValueOnce({ data: { data: [] } })   // matriculados (vazio → sem progresso)
      .mockResolvedValueOnce({                          // catálogo
        data: {
          data: Array.from({ length: 10 }, (_, i) => ({ id: i + 1, name: `Curso ${i + 1}`, price: 0 })),
        },
      })

    const { loadHomeData, suggestedCourses } = make()
    await loadHomeData()

    expect(suggestedCourses.value).toHaveLength(8)
  })
})

// ─── Falhas ───────────────────────────────────────────────────────────────────

describe('loadHomeData – tratamento de falhas', () => {
  it('trata falha no progresso sem lançar: os matriculados aparecem com 0% (sem progresso)', async () => {
    api.get
      .mockRejectedValueOnce(new Error())              // última aula falha
      .mockResolvedValueOnce({ data: { data: [makeEnrolled(1)] } })  // matriculados ok
      .mockRejectedValueOnce(new Error())              // progresso falha
      .mockResolvedValueOnce({ data: { data: [] } })  // catálogo ok

    const { loadHomeData, currentCourses } = make()
    await loadHomeData()

    expect(currentCourses.value).toHaveLength(1)
    expect(currentCourses.value[0]).toMatchObject({ id: 1, progress: 0 })
  })

  it('deixa suggestedCourses vazio quando o catálogo falha', async () => {
    const item = makeProgressItem(1, 1)
    api.get
      .mockResolvedValueOnce({ data: { data: [item] } })  // última aula
      .mockResolvedValueOnce({ data: { data: [makeEnrolled(1)] } })  // matriculados
      .mockResolvedValueOnce({ data: { data: [item] } })  // progresso
      .mockRejectedValueOnce(new Error())                 // catálogo falha

    const { loadHomeData, suggestedCourses } = make()
    await loadHomeData()

    expect(suggestedCourses.value).toEqual([])
  })

  it('reseta todos os loading flags para false após completar', async () => {
    api.get
      .mockResolvedValueOnce({ data: { data: [] } })  // última aula
      .mockResolvedValueOnce({ data: { data: [] } })  // matriculados
      .mockResolvedValueOnce({ data: { data: [] } })  // catálogo

    const { loadHomeData, loadingLastLesson, loadingCourses, loadingSuggested } = make()
    await loadHomeData()

    expect(loadingLastLesson.value).toBe(false)
    expect(loadingCourses.value).toBe(false)
    expect(loadingSuggested.value).toBe(false)
  })
})
