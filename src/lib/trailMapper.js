/**
 * Conversão entre o formato da API de trilhas e o formato usado pelas telas.
 *
 * A API devolve datas como "dd/mm/yyyy HH:ii:ss", não manda a ordem dos cursos
 * dentro da trilha nem a dependência no formato que as telas leem
 * (`course.dependency.id`). Aqui isso é normalizado num só lugar.
 */

const API_DATE = /^(\d{2})\/(\d{2})\/(\d{4})(?: (\d{2}):(\d{2}):(\d{2}))?$/

/** "09/10/2026 14:30:00" → "2026-10-09T14:30:00". Outros formatos passam como estão. */
export function parseApiDate(value) {
  if (typeof value !== 'string') return value ?? null
  const match = value.match(API_DATE)
  if (!match) return value
  const [, day, month, year, hour = '00', minute = '00', second = '00'] = match
  return `${year}-${month}-${day}T${hour}:${minute}:${second}`
}

/** Curso dentro da trilha: a posição na lista vira `order` e a dependência vira objeto. */
export function normalizeTrailCourse(course, index) {
  return {
    ...course,
    order: index + 1,
    dependency: course.course_dependency_id ? { id: course.course_dependency_id } : null,
  }
}

export function normalizeTrail(raw) {
  if (!raw) return null
  return {
    ...raw,
    is_public: Boolean(raw.is_public),
    created_at: parseApiDate(raw.created_at),
    updated_at: parseApiDate(raw.updated_at),
    courses: (raw.courses ?? []).map(normalizeTrailCourse),
  }
}

/**
 * Corpo de criação/atualização da API a partir do formulário das telas.
 * `courses` só entra quando é uma lista: o backend sincroniza os cursos sempre que o campo
 * vem (inclusive vazio), então omiti-lo preserva os cursos já salvos.
 *
 * @param {{ name?: string, is_public?: boolean, courses?: Array<{ id?: number, course_id?: number }> }} data
 */
export function toTrailPayload({ name, is_public, courses } = {}) {
  const payload = { is_public: Boolean(is_public) }
  if (name !== undefined) payload.name = name
  if (Array.isArray(courses)) {
    payload.courses = courses.map((course, index) => ({
      course_id: course.course_id ?? course.id,
      order: index + 1,
    }))
  }
  return payload
}
