import {
  PhMedal,
  PhTrophy,
  PhCrown,
  PhStar,
  PhFire,
  PhLightning,
  PhGraduationCap,
  PhBookOpen,
  PhRocket,
  PhTarget,
  PhDiamondsFour,
  PhShieldStar,
  PhCompass,
  PhFlagBanner,
  PhSparkle,
  PhLightbulb,
  PhSeal,
  PhCertificate,
  PhPuzzlePiece,
  PhHeart,
  PhMountains,
  PhFeather,
  PhSun,
  PhCheckCircle,
} from '@phosphor-icons/vue'

/**
 * achievementIcons — curated set of icons an admin can pick when creating
 * an achievement.
 *
 * A badge's `icon_key` holds one of these keys (validated against this same
 * list on the backend). These are bundled Phosphor components, not files —
 * no upload, no Azure Blob involved. If custom icon upload is ever added,
 * it would be a separate field/migration, not a repurposing of this one.
 */
export const ACHIEVEMENT_ICONS = {
  medal: PhMedal,
  trophy: PhTrophy,
  crown: PhCrown,
  star: PhStar,
  fire: PhFire,
  lightning: PhLightning,
  graduation_cap: PhGraduationCap,
  book_open: PhBookOpen,
  rocket: PhRocket,
  target: PhTarget,
  diamond: PhDiamondsFour,
  shield_star: PhShieldStar,
  compass: PhCompass,
  flag: PhFlagBanner,
  sparkle: PhSparkle,
  lightbulb: PhLightbulb,
  seal: PhSeal,
  certificate: PhCertificate,
  puzzle_piece: PhPuzzlePiece,
  heart: PhHeart,
  mountains: PhMountains,
  feather: PhFeather,
  sun: PhSun,
  check_circle: PhCheckCircle,
}

export const ACHIEVEMENT_ICON_KEYS = Object.keys(ACHIEVEMENT_ICONS)

/** Resolves a badge's icon_key to a renderable icon component, with a safe fallback. */
export function getAchievementIcon(iconKey) {
  return ACHIEVEMENT_ICONS[iconKey] || PhMedal
}
