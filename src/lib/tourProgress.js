/**
 * Onde o tutorial guiado está para cada usuário, guardado no navegador:
 * ausente (nunca agendado), 'pending' (deve aparecer na próxima home) ou 'done'.
 * Tudo é tolerante a storage indisponível (modo privado, quota, bloqueio).
 */
const PENDING = 'pending'
const DONE = 'done'

const keyFor = (userId) => `nova_tour:${userId}`

const read = (userId) => {
  try {
    return localStorage.getItem(keyFor(userId))
  } catch {
    return null
  }
}

const write = (userId, value) => {
  try {
    localStorage.setItem(keyFor(userId), value)
  } catch {
    // sem storage o tutorial simplesmente não persiste
  }
}

/** Agenda o tutorial — só se o usuário ainda não o viu nem já o tem agendado. */
export function scheduleTour(userId) {
  if (userId == null || read(userId)) return
  write(userId, PENDING)
}

export function isTourPending(userId) {
  return userId != null && read(userId) === PENDING
}

export function completeTour(userId) {
  if (userId == null) return
  write(userId, DONE)
}
