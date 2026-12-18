/**
 * achievementColors — curated background palette for achievements.
 *
 * Unlike entity/tenant colors (extracted from an uploaded logo via
 * ColorThief), achievements have no image to sample from, so admins pick
 * from this fixed palette via ColorPalettePicker.
 *
 * Only PLATINUM achievements actually use this (see AchievementBadge's
 * resolvedBackground — Bronze/Silver/Gold always render on a tinted white).
 * Since it's a single, deliberate accent per Platinum badge rather than a
 * per-tier tint, the palette leans into full hue coverage: 15 rich, dark
 * colors evenly spread across the wheel — pastel is only the direction to
 * lean *if* a color needs to sit closer to a neighbor to fit (better a soft
 * version than a shocking/neon one), not the palette's default character,
 * which stays dark/saturated.
 *
 * Deliberately trimmed to avoid clumping: `indigo`/`purple` are left out
 * (they read as near-duplicates of their neighbors `blue`/`violet` and
 * `violet`/`fuchsia`), and the green→blue stretch keeps only 4 stops
 * (`teal`/`cyan`/`sky`/`blue`) instead of 6, freeing room for a true
 * `yellow` and a dark neutral gray — both real families of their own that
 * were otherwise entirely missing.
 *
 * One exception to the "700 = dark" rule: yellow is at "600", not "700" —
 * Tailwind's yellow-700 is a muddy olive/brown at that depth, which reads as
 * "another brown" next to amber/orange rather than as yellow at all.
 */
export const ACHIEVEMENT_BACKGROUND_PALETTE = [
  '#b91c1c', // red-700
  '#c2410c', // orange-700
  '#b45309', // amber-700
  '#ca8a04', // yellow-600 (kept a touch lighter so it actually reads as yellow)
  '#4d7c0f', // lime-700
  '#15803d', // green-700
  '#0f766e', // teal-700
  '#0e7490', // cyan-700
  '#0369a1', // sky-700
  '#1d4ed8', // blue-700
  '#6d28d9', // violet-700
  '#a21caf', // fuchsia-700
  '#be185d', // pink-700
  '#be123c', // rose-700
  '#3f3f46', // zinc-700 (dark neutral gray)
]

export const DEFAULT_BACKGROUND_COLOR = '#1d4ed8'
