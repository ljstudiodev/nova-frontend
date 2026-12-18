/**
 * Rascunho do wizard de trilhas, guardado no `sessionStorage` do navegador.
 *
 * Sobrevive a F5 e a fechar/reabrir a tela na mesma aba, mas não vai para outras abas nem fica
 * depois de fechar o navegador. É por usuário e por escopo: 'new' para a trilha em criação, ou o
 * id da trilha que está sendo editada. Tudo tolera storage indisponível (modo privado, quota).
 */

const keyFor = (userId, scope) => `nova_trail_draft:${userId}:${scope}`

/** Há algo preenchido que valha a pena guardar? */
export const hasDraftContent = (draft) =>
  Boolean(draft && ((draft.name ?? '').trim() !== '' || (draft.courses ?? []).length > 0))

export function saveTrailDraft(userId, scope, draft) {
  if (userId == null) return
  try {
    sessionStorage.setItem(keyFor(userId, scope), JSON.stringify({ ...draft, savedAt: Date.now() }))
  } catch {
    // sem storage o rascunho simplesmente não persiste
  }
}

/** @returns {?{ name: string, is_public: boolean, courses: Array, step: number }} nulo se não houver rascunho válido */
export function loadTrailDraft(userId, scope) {
  if (userId == null) return null
  try {
    const raw = sessionStorage.getItem(keyFor(userId, scope))
    if (!raw) return null
    const data = JSON.parse(raw)
    if (!data || typeof data !== 'object' || !Array.isArray(data.courses)) return null
    return {
      name: typeof data.name === 'string' ? data.name : '',
      is_public: Boolean(data.is_public),
      courses: data.courses.filter((course) => course && course.id != null),
      step: Number.isInteger(data.step) ? data.step : 1,
    }
  } catch {
    return null
  }
}

export function clearTrailDraft(userId, scope) {
  if (userId == null) return
  try {
    sessionStorage.removeItem(keyFor(userId, scope))
  } catch {
    // nada a fazer
  }
}
