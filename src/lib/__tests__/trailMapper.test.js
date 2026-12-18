import { describe, it, expect } from 'vitest'
import { parseApiDate, normalizeTrailCourse, normalizeTrail, toTrailPayload } from '@/lib/trailMapper'

describe('parseApiDate', () => {
  it('converte dd/mm/yyyy HH:ii:ss para ISO', () => {
    expect(parseApiDate('09/10/2026 14:30:05')).toBe('2026-10-09T14:30:05')
  })

  it('converte só a data, com hora zerada', () => {
    expect(parseApiDate('02/02/2026')).toBe('2026-02-02T00:00:00')
  })

  it('devolve como está o que não é dd/mm/yyyy (ex.: já ISO)', () => {
    expect(parseApiDate('2026-10-09T14:30:05')).toBe('2026-10-09T14:30:05')
  })

  it('valores que não são texto viram nulo', () => {
    expect(parseApiDate(null)).toBeNull()
    expect(parseApiDate(undefined)).toBeNull()
  })
})

describe('normalizeTrailCourse', () => {
  it('a posição vira order (1-based)', () => {
    expect(normalizeTrailCourse({ id: 5 }, 0).order).toBe(1)
    expect(normalizeTrailCourse({ id: 6 }, 2).order).toBe(3)
  })

  it('course_dependency_id vira dependency.id', () => {
    expect(normalizeTrailCourse({ id: 1, course_dependency_id: 9 }, 0).dependency).toEqual({ id: 9 })
  })

  it('sem dependência, dependency é nulo', () => {
    expect(normalizeTrailCourse({ id: 1, course_dependency_id: null }, 0).dependency).toBeNull()
  })

  it('preserva os demais campos do curso', () => {
    expect(normalizeTrailCourse({ id: 1, name: 'Vue', price: 10 }, 0)).toMatchObject({ name: 'Vue', price: 10 })
  })
})

describe('normalizeTrail', () => {
  const raw = {
    id: 3,
    name: 'Minha trilha',
    is_public: 1,
    created_by: { id: 7 },
    created_at: '09/10/2026 10:00:00',
    updated_at: '10/10/2026 11:00:00',
    courses: [{ id: 1 }, { id: 2, course_dependency_id: 1 }],
  }

  it('normaliza datas, visibilidade e cursos', () => {
    const trail = normalizeTrail(raw)
    expect(trail.created_at).toBe('2026-10-09T10:00:00')
    expect(trail.updated_at).toBe('2026-10-10T11:00:00')
    expect(trail.is_public).toBe(true)
    expect(trail.courses.map((c) => c.order)).toEqual([1, 2])
    expect(trail.courses[1].dependency).toEqual({ id: 1 })
    expect(trail.created_by).toEqual({ id: 7 })
  })

  it('trilha sem cursos vira lista vazia', () => {
    expect(normalizeTrail({ id: 1, name: 'x' }).courses).toEqual([])
  })

  it('nulo vira nulo', () => {
    expect(normalizeTrail(null)).toBeNull()
  })
})

describe('toTrailPayload', () => {
  it('monta o corpo com course_id e order pela posição', () => {
    expect(
      toTrailPayload({ name: 'T', is_public: false, courses: [{ id: 10 }, { course_id: 20 }] }),
    ).toEqual({
      name: 'T',
      is_public: false,
      courses: [
        { course_id: 10, order: 1 },
        { course_id: 20, order: 2 },
      ],
    })
  })

  it('sem courses, não envia o campo (preserva os cursos salvos)', () => {
    const payload = toTrailPayload({ name: 'T', is_public: true })
    expect(payload).toEqual({ name: 'T', is_public: true })
    expect('courses' in payload).toBe(false)
  })

  it('courses vazio é enviado (limpa a trilha de propósito)', () => {
    expect(toTrailPayload({ name: 'T', courses: [] }).courses).toEqual([])
  })

  it('is_public sempre vai como booleano', () => {
    expect(toTrailPayload({ name: 'T' }).is_public).toBe(false)
    expect(toTrailPayload({ name: 'T', is_public: 1 }).is_public).toBe(true)
  })

  it('sem name, não envia o campo', () => {
    expect('name' in toTrailPayload({ is_public: false })).toBe(false)
  })

  it('aceita ser chamado sem argumento', () => {
    expect(toTrailPayload()).toEqual({ is_public: false })
  })
})
