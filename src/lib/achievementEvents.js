/**
 * Eventos que podem render uma conquista (aula concluída, prova enviada).
 *
 * Quem conclui algo chama `emitAchievementTrigger()`; o aviso global de conquistas (`useAchievementNotifier`)
 * escuta e reconsulta o backend. Sem ouvinte, emitir não faz nada.
 */
const handlers = new Set()

/** Registra um ouvinte e devolve a função que o remove. */
export function onAchievementTrigger(handler) {
  handlers.add(handler)
  return () => handlers.delete(handler)
}

export function emitAchievementTrigger() {
  for (const handler of [...handlers]) handler()
}
