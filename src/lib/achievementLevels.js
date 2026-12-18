import { mixHexColors } from '@/lib/colorMix'

/**
 * achievementLevels — shared visual language for the 4 badge tiers
 * (Bronze/Silver/Gold/Platinum), used by the catalog view, the admin table
 * and the create/edit modal preview so they never drift from each other.
 *
 * Platinum has its own color, but a subtle one: a near-white, barely-tinted
 * gray — noticeably lighter than Silver's zinc-400, with just a hair of cool
 * tint rather than Silver's neutral "zinc" — so the two read as related but
 * distinguishable (Platinum reads as "brighter/rarer than Silver") without
 * needing an extra ring or ornament.
 */
export const LEVELS = ['BRONZE', 'SILVER', 'GOLD', 'PLATINUM']

const LEVEL_ICON = {
  BRONZE: 'text-orange-700 dark:text-orange-400',
  SILVER: 'text-zinc-500 dark:text-zinc-300',
  GOLD: 'text-yellow-600 dark:text-yellow-400',
  // Slate, not zinc — the module intro above calls for Platinum to read
  // with "a hair of cool tint" versus Silver's neutral zinc; Tailwind's
  // slate is its cool-leaning gray specifically for that, so reusing zinc
  // here (as this used to) collapsed the two tiers into the same hue.
  PLATINUM: 'text-slate-400 dark:text-slate-200',
}

const LEVEL_DOT = {
  BRONZE: 'bg-orange-700 dark:bg-orange-400',
  SILVER: 'bg-zinc-500 dark:bg-zinc-300',
  GOLD: 'bg-yellow-600 dark:bg-yellow-400',
  PLATINUM: 'bg-slate-400 dark:bg-slate-200',
}

/**
 * Single source of truth for each level's metallic sweep: highlight → mid-tone
 * → shadow → mid-tone → highlight, so it reads as polished metal rather than
 * a flat color. Bronze leans warm/brown so it doesn't get confused with gold.
 * Kept subtle on purpose — each stop is a light tint/shade of the level's own
 * `LEVEL_HEX` tone (not near-white/near-black), so the sheen reads as a soft
 * highlight rather than a shiny, high-contrast metal effect.
 *
 * Consumed two ways in AchievementBadge.vue:
 *  - `levelGradient()` turns this into a CSS `linear-gradient(...)` string,
 *    used as the ring's background (a flat `border` can't take a gradient
 *    without breaking `border-radius`).
 *  - `levelGradientStops()` turns this into SVG `<stop>` data for a
 *    `<linearGradient>` def, since SVG `fill` accepts `url(#id)` but not a
 *    CSS gradient — this is what lets the icon itself look metallic too.
 */
const LEVEL_STOPS = {
  BRONZE: ['#e6ccb4', '#c17f43', '#ae723c', '#c17f43', '#e6ccb4'],
  SILVER: ['#d9d9dd', '#a1a1aa', '#919199', '#a1a1aa', '#d9d9dd'],
  GOLD: ['#eed9a2', '#d4a017', '#bf9015', '#d4a017', '#eed9a2'],
  PLATINUM: ['#f4f4f6', '#c7c9cf', '#b3b6bd', '#c7c9cf', '#f4f4f6'], // near-white, barely-cool gray — lighter than Silver, not blue
}
const STOP_OFFSETS = ['0%', '22%', '50%', '78%', '100%']

/**
 * Solid hex equivalents of the level colors above, used to tint the
 * achievement's own background color (see `blendBackgroundWithLevel`) so
 * the same base color reads slightly differently per tier.
 */
const LEVEL_HEX = {
  BRONZE: '#c17f43',
  SILVER: '#a1a1aa',
  GOLD: '#d4a017',
  PLATINUM: '#c7c9cf', // near-white, barely-cool gray — lighter than Silver, not blue
}

export function levelIconClasses(level) {
  return LEVEL_ICON[level] || 'text-zinc-400'
}

/** Same 4-tier palette as levelIconClasses, as a solid `bg-*` fill instead
 *  of `text-*` — for a small filled dot/pip rather than an icon glyph. */
export function levelDotClasses(level) {
  return LEVEL_DOT[level] || 'bg-zinc-400'
}

export function levelGradient(level) {
  const stops = LEVEL_STOPS[level]
  if (!stops) return null
  return `linear-gradient(135deg, ${stops.map((color, i) => `${color} ${STOP_OFFSETS[i]}`).join(', ')})`
}

/** SVG `<stop>` data ({ offset, color }[]) for the given level, or [] if unknown. */
export function levelGradientStops(level) {
  const stops = LEVEL_STOPS[level]
  if (!stops) return []
  return stops.map((color, i) => ({ offset: STOP_OFFSETS[i], color }))
}

export function levelHexColor(level) {
  return LEVEL_HEX[level] || '#a1a1aa'
}

/**
 * Blends the achievement's own background color with its level's tone, so
 * e.g. the same "blue" reads slightly warmer on a Bronze badge and slightly
 * richer on a Gold one, instead of every tier of a family looking identical.
 * A light touch (25%) keeps the chosen color recognizable.
 */
export function blendBackgroundWithLevel(backgroundColor, level, ratio = 0.25) {
  if (!backgroundColor) return backgroundColor
  const levelTone = LEVEL_HEX[level]
  if (!levelTone) return backgroundColor
  return mixHexColors(backgroundColor, levelTone, ratio)
}
