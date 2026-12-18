/**
 * Centralised logger — single point for console output.
 *
 * - error: always emitted (critical boundary failures must surface in prod).
 * - warn/info/log: emitted only in development so production stays quiet.
 *
 * To silence everything in production replace the implementations with a
 * remote logging service (Sentry, Datadog, etc.) without touching call sites.
 */

const isDev = import.meta.env.DEV

const logger = {
  /** Always logs — use at critical error boundaries only. */
  error: (...args) => console.error(...args),

  /** Development-only warning. */
  warn: (...args) => { if (isDev) console.warn(...args) },

  /** Development-only info. */
  info: (...args) => { if (isDev) console.info(...args) },

  /** Development-only debug log. */
  log: (...args) => { if (isDev) console.log(...args) },
}

export default logger
