/**
 * Cores da entidade de um curso.
 *
 * A cor vem pela relação `curso → categoria → entidade` (`course.training.entity`), que é onde o
 * backend a entrega. O campo solto `course.entity_color` só vale para payloads antigos, sem a entidade
 * aninhada; quando a entidade existe, ele é ignorado.
 *
 * Sem cor da entidade, o helper devolve `fallback` (ex.: a cor do tenant) e, sem ele, `null` — quem
 * chama decide o visual padrão.
 *
 * @param {Object} course
 * @param {{ dominant?: ?string, secondary?: ?string }} [fallback]
 * @returns {{ dominant: ?string, secondary: ?string }}
 */
export function getCourseEntityColors(course, fallback = {}) {
  const entity = course?.training?.entity
  const dominant = entity ? entity.dominant_color : course?.entity_color
  const secondary = entity ? entity.secondary_color : null

  return {
    dominant: dominant || fallback.dominant || null,
    secondary: secondary || fallback.secondary || null,
  }
}

/** Só a cor dominante da entidade do curso, ou `fallback` / `null`. */
export const getCourseEntityColor = (course, fallback) => getCourseEntityColors(course, { dominant: fallback }).dominant
