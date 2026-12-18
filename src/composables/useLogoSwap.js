import { ref, computed, getCurrentInstance, onUnmounted } from 'vue'

/**
 * useLogoSwap — drives a logo that swaps to another one on hover and comes back by itself.
 *
 * The animation always plays through, whatever the pointer does. It has three phases: `idle`
 * (regular logo), `in` (the other logo is coming in or on screen) and `out` (the other logo is
 * leaving). `start` (pointer enters) goes `idle` → `in`; after `holdMs` it goes by itself to `out`,
 * and when the leaving animation ends (`finish`) it is `idle` again. Entering while the animation
 * is playing does nothing: it neither restarts nor cuts it. Only from `idle` a new hover plays it.
 *
 * `out` also ends on its own after `outMs`, in case the browser never reports the end of the
 * transition (no support for it, or reduced motion), so the logo can never get stuck.
 *
 * @param {Object} [options]
 * @param {number} [options.holdMs=1600]  From the start until the other logo begins to leave (ms).
 * @param {number} [options.outMs=800]    Safety time for the leaving animation to end (ms).
 * @returns {{
 *   phase: import('vue').Ref<'idle'|'in'|'out'>,
 *   swapped: import('vue').ComputedRef<boolean>,
 *   start: () => void,
 *   finish: () => void,
 * }}
 */
export function useLogoSwap({ holdMs = 1600, outMs = 800 } = {}) {
  const phase = ref('idle')
  // True while the other logo is the one on its way in or on screen
  const swapped = computed(() => phase.value === 'in')
  let holdTimer = null
  let outTimer = null

  const clearTimers = () => {
    if (holdTimer !== null) {
      clearTimeout(holdTimer)
      holdTimer = null
    }
    if (outTimer !== null) {
      clearTimeout(outTimer)
      outTimer = null
    }
  }

  // Only the end of the LEAVING animation counts. The end of the entering one (also reported as a
  // transition end) must leave the timers alone, or the return would never be scheduled.
  const finish = () => {
    if (phase.value !== 'out') return
    clearTimers()
    phase.value = 'idle'
  }

  const leave = () => {
    holdTimer = null
    if (phase.value !== 'in') return
    phase.value = 'out'
    outTimer = setTimeout(finish, outMs)
  }

  const start = () => {
    if (phase.value !== 'idle') return
    phase.value = 'in'
    holdTimer = setTimeout(leave, holdMs)
  }

  if (getCurrentInstance()) onUnmounted(clearTimers)

  return { phase, swapped, start, finish }
}
