import authService from '@/services/auth.service'

/**
 * Catálogo público: visitante lê cursos e entidades pelas rotas `/public/*` do backend;
 * quem está logado continua nas rotas autenticadas, que devolvem mais dados.
 */

/** Máximo de itens por página aceito por `GET /public/courses/list`. */
export const PUBLIC_COURSES_MAX_PER_PAGE = 50

export const isVisitor = () => !authService.isAuthenticated()

/**
 * Filtros que `GET /public/courses/list` aceita. A rota limita `perPage` a 50 e não conhece `per_page`
 * nem `perPage: 'all'`; qualquer outro filtro é descartado.
 *
 * @param {Object} [filters]
 */
export function toPublicCourseParams(filters = {}) {
  const params = {}
  const { name, training_id, course_dependency_id, entity_id, price, page, orderColumn, orderDirection } = filters

  if (name) params.name = name
  if (training_id) params.training_id = training_id
  if (course_dependency_id) params.course_dependency_id = course_dependency_id
  if (entity_id) params.entity_id = entity_id
  if (price !== undefined && price !== null && price !== '') params.price = price
  if (page) params.page = page
  if (orderColumn) params.orderColumn = orderColumn
  if (orderDirection) params.orderDirection = orderDirection

  const requested = filters.perPage ?? filters.per_page
  if (requested !== undefined && requested !== null && requested !== '') {
    const parsed = parseInt(requested, 10)
    params.perPage = Number.isNaN(parsed) ? PUBLIC_COURSES_MAX_PER_PAGE : Math.min(Math.max(parsed, 1), PUBLIC_COURSES_MAX_PER_PAGE)
  }

  return params
}

/**
 * A rota pública devolve só o nome do instrutor e do supervisor (`instructor_name`); as telas leem
 * `course.instructor?.name`. Sem id, o botão de seguir não aparece para o visitante.
 *
 * @param {Object} course
 */
export function normalizePublicCourse(course) {
  if (!course || typeof course !== 'object') return course
  const { instructor_name, supervisor_name, ...rest } = course
  return {
    ...rest,
    instructor: instructor_name ? { name: instructor_name } : null,
    supervisor: supervisor_name ? { name: supervisor_name } : null,
  }
}

/** Aplica `normalizePublicCourse` em `{ data: Course }` ou `{ data: Course[], meta }`. */
export function normalizePublicCourseResponse(body) {
  if (!body || body.data === undefined) return body
  return {
    ...body,
    data: Array.isArray(body.data) ? body.data.map(normalizePublicCourse) : normalizePublicCourse(body.data),
  }
}
