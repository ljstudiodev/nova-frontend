/**
 * dashboardColors — shared color tokens for the dashboard's reusable
 * components (StatCard, MonthlyBarChart, RankingList).
 *
 * Every class string is written out in full, never built with template
 * interpolation (`bg-${color}-100`) — Tailwind's JIT scanner only picks up
 * class names that appear literally in source, so a dynamically-built
 * string would silently produce no CSS. Keeping the whole map here also
 * means the four dashboards this is meant to be shared across (Admin,
 * Trainer, Director, Manager — see) draw from the same palette
 * instead of each view inventing its own.
 */
const DASHBOARD_COLORS = {
  blue: {
    iconBg: 'bg-blue-100 dark:bg-blue-900',
    iconText: 'text-blue-600 dark:text-blue-400',
    accent: 'text-blue-600 dark:text-blue-400',
    bar: 'fill-blue-500 dark:fill-blue-400',
    line: 'stroke-blue-500 dark:stroke-blue-400',
  },
  green: {
    iconBg: 'bg-green-100 dark:bg-green-900',
    iconText: 'text-green-600 dark:text-green-400',
    accent: 'text-green-600 dark:text-green-400',
    bar: 'fill-green-500 dark:fill-green-400',
    line: 'stroke-green-500 dark:stroke-green-400',
  },
  purple: {
    iconBg: 'bg-purple-100 dark:bg-purple-900',
    iconText: 'text-purple-600 dark:text-purple-400',
    accent: 'text-purple-600 dark:text-purple-400',
    bar: 'fill-purple-500 dark:fill-purple-400',
    line: 'stroke-purple-500 dark:stroke-purple-400',
  },
  orange: {
    iconBg: 'bg-orange-100 dark:bg-orange-900',
    iconText: 'text-orange-600 dark:text-orange-400',
    accent: 'text-orange-600 dark:text-orange-400',
    bar: 'fill-orange-500 dark:fill-orange-400',
    line: 'stroke-orange-500 dark:stroke-orange-400',
  },
  cyan: {
    iconBg: 'bg-cyan-100 dark:bg-cyan-900',
    iconText: 'text-cyan-600 dark:text-cyan-400',
    accent: 'text-cyan-600 dark:text-cyan-400',
    bar: 'fill-cyan-500 dark:fill-cyan-400',
    line: 'stroke-cyan-500 dark:stroke-cyan-400',
  },
  indigo: {
    iconBg: 'bg-indigo-100 dark:bg-indigo-900',
    iconText: 'text-indigo-600 dark:text-indigo-400',
    accent: 'text-indigo-600 dark:text-indigo-400',
    bar: 'fill-indigo-500 dark:fill-indigo-400',
    line: 'stroke-indigo-500 dark:stroke-indigo-400',
  },
  pink: {
    iconBg: 'bg-pink-100 dark:bg-pink-900',
    iconText: 'text-pink-600 dark:text-pink-400',
    accent: 'text-pink-600 dark:text-pink-400',
    bar: 'fill-pink-500 dark:fill-pink-400',
    line: 'stroke-pink-500 dark:stroke-pink-400',
  },
  teal: {
    iconBg: 'bg-teal-100 dark:bg-teal-900',
    iconText: 'text-teal-600 dark:text-teal-400',
    accent: 'text-teal-600 dark:text-teal-400',
    bar: 'fill-teal-500 dark:fill-teal-400',
    line: 'stroke-teal-500 dark:stroke-teal-400',
  },
  violet: {
    iconBg: 'bg-violet-100 dark:bg-violet-900',
    iconText: 'text-violet-600 dark:text-violet-400',
    accent: 'text-violet-600 dark:text-violet-400',
    bar: 'fill-violet-500 dark:fill-violet-400',
    line: 'stroke-violet-500 dark:stroke-violet-400',
  },
  emerald: {
    iconBg: 'bg-emerald-100 dark:bg-emerald-900',
    iconText: 'text-emerald-600 dark:text-emerald-400',
    accent: 'text-emerald-600 dark:text-emerald-400',
    bar: 'fill-emerald-500 dark:fill-emerald-400',
    line: 'stroke-emerald-500 dark:stroke-emerald-400',
  },
  amber: {
    iconBg: 'bg-amber-100 dark:bg-amber-900',
    iconText: 'text-amber-600 dark:text-amber-400',
    accent: 'text-amber-600 dark:text-amber-400',
    bar: 'fill-amber-500 dark:fill-amber-400',
    line: 'stroke-amber-500 dark:stroke-amber-400',
  },
  red: {
    iconBg: 'bg-red-100 dark:bg-red-900',
    iconText: 'text-red-600 dark:text-red-400',
    accent: 'text-red-600 dark:text-red-400',
    bar: 'fill-red-500 dark:fill-red-400',
    line: 'stroke-red-500 dark:stroke-red-400',
  },
}

const FALLBACK_COLOR = 'blue'

/**
 * Returns the class tokens for a named dashboard color, falling back to
 * blue for an unknown name instead of throwing — a typo'd color prop
 * shouldn't take the whole card down.
 * @param {string} name
 * @returns {{iconBg: string, iconText: string, accent: string, bar: string, line: string}}
 */
export function getDashboardColor(name) {
  return DASHBOARD_COLORS[name] || DASHBOARD_COLORS[FALLBACK_COLOR]
}

export { DASHBOARD_COLORS }
