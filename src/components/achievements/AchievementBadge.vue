<template>
  <div class="relative inline-flex justify-center flex-shrink-0" :style="wrapperStyle">
    <!-- Hidden defs: SVG-native gradients for the icon fill. A flat CSS gradient can't
         be used as an SVG `fill`, but `fill: url(#id)` referencing a <linearGradient>
         can — this is what makes the icon glyph itself look metallic, not just the ring. -->
    <svg width="0" height="0" class="absolute" aria-hidden="true">
      <defs>
        <linearGradient
          v-for="lvl in LEVELS"
          :id="`achievement-gradient-${lvl.toLowerCase()}`"
          :key="lvl"
          x1="0%" y1="0%" x2="100%" y2="100%"
        >
          <stop v-for="(stop, i) in levelGradientStops(lvl)" :key="i" :offset="stop.offset" :stop-color="stop.color" />
        </linearGradient>
      </defs>
    </svg>

    <!-- Ring: metallic gradient per level, drawn as a filled circle slightly larger
         than the inner circle so the gradient shows through as a rim. A flat
         border can't take a gradient without breaking border-radius, hence the
         "bigger circle behind a smaller one" trick instead of `border`. -->
    <div
      class="badge-ring relative rounded-full flex items-center justify-center z-10"
      :class="[ringClass, { 'badge-ring--pop': animateEntrance }]"
      :style="ringStyle"
    >
      <!-- Circle: the achievement's own background color -->
      <div
        class="badge-circle rounded-full flex items-center justify-center"
        :class="{ 'badge-circle--pop': animateEntrance }"
        :style="circleStyle"
      >
        <component
          :is="iconComponent"
          :style="iconStyle"
          class="transition-opacity"
          :class="[
            earned ? [iconColorClasses, iconGradientClass] : 'text-zinc-300 dark:text-zinc-600',
            { 'badge-icon--pop': animateEntrance },
          ]"
          :weight="earned ? 'fill' : 'duotone'"
        />
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { getAchievementIcon } from '@/lib/achievementIcons'
import { LEVELS, levelIconClasses, levelGradient, levelGradientStops, blendBackgroundWithLevel } from '@/lib/achievementLevels'
import { DEFAULT_BACKGROUND_COLOR } from '@/lib/achievementColors'
import { mixHexColors } from '@/lib/colorMix'

const props = defineProps({
  iconKey: { type: String, default: '' },
  level: { type: String, default: '' },
  backgroundColor: { type: String, default: '' },
  /** Whether this badge was actually earned — unearned badges render muted. */
  earned: { type: Boolean, default: true },
  /** Diameter of the circle in pixels. Ring and icon scale proportionally. */
  size: { type: Number, default: 64 },
  /** Plays a one-shot "pop" sequence on mount: ring expands from its center,
   *  then the background circle, then the icon fades in. Off by default —
   *  every existing usage (family grid, admin table, modal preview) renders
   *  the badge already fully formed; only a "just unlocked" moment (the
   *  global toast) wants this. */
  animateEntrance: { type: Boolean, default: false },
})

const iconComponent = computed(() => getAchievementIcon(props.iconKey))
const iconColorClasses = computed(() =>
  props.level ? levelIconClasses(props.level) : 'text-zinc-400 dark:text-zinc-500',
)
// Only 4 possible values, so a plain class name is simpler and safer here
// than piping a dynamic id through v-bind() in <style>.
const iconGradientClass = computed(() => (props.level ? `icon-gradient-${props.level.toLowerCase()}` : ''))
// Rule: only PLATINUM achievements carry a custom background color. Bronze,
// Silver and Gold always render on white — but the same tinted white every
// level already got via blendBackgroundWithLevel (a light tint of the
// level's own tone), not flat #ffffff, so the circle keeps that soft
// metallic-adjacent warmth instead of looking flat/blank.
const resolvedBackground = computed(() => {
  if (props.level !== 'PLATINUM') return blendBackgroundWithLevel('#ffffff', props.level)
  return blendBackgroundWithLevel(props.backgroundColor || DEFAULT_BACKGROUND_COLOR, props.level)
})
// Outer bezel thickness, same for every level — this is what separates the
// `.badge-ring` (size×size) from whatever sits inside it. Rounded to a whole
// pixel: at small sizes (e.g. the 36px admin table thumbnail) a fractional
// thickness like 2.88px makes each side round independently and the ring
// ends up visibly thicker on one edge than the other.
const ringThickness = computed(() => Math.round(props.size * 0.08))

const wrapperStyle = computed(() => ({
  width: `${props.size}px`,
  height: `${props.size}px`,
}))

// The ring shows the level's metallic gradient only once a level is actually
// picked; otherwise (or when unearned) it falls back to a flat neutral gray
// via Tailwind classes so dark mode is handled without extra inline logic.
const innerSize = computed(() => props.size - ringThickness.value * 2)

const ringClass = computed(() => (!props.earned || !props.level ? 'bg-zinc-200 dark:bg-zinc-600' : ''))

const ringStyle = computed(() => ({
  width: `${props.size}px`,
  height: `${props.size}px`,
  background: props.earned && props.level ? levelGradient(props.level) : undefined,
}))

// Platinum's colored circle gets a faint metallic sweep of its own — same
// 135deg direction and 5-stop rhythm as the ring's gradient (levelGradient),
// just built from whatever color the admin picked instead of a fixed level
// tone, and much subtler (a hint, not a match for the ring). White/other
// levels stay a flat tint — no chosen color to sweep, and Bronze/Silver/Gold
// already get their "metal" read entirely from the ring.
const circleGradient = computed(() => {
  const base = resolvedBackground.value
  const highlight = mixHexColors(base, '#ffffff', 0.3)
  const shadow = mixHexColors(base, '#000000', 0.12)
  const stops = [highlight, base, shadow, base, highlight]
  const offsets = ['0%', '22%', '50%', '78%', '100%']
  return `linear-gradient(135deg, ${stops.map((color, i) => `${color} ${offsets[i]}`).join(', ')})`
})

const circleStyle = computed(() => {
  const size = { width: `${innerSize.value}px`, height: `${innerSize.value}px` }
  if (!props.earned) return size
  if (props.level === 'PLATINUM') return { ...size, background: circleGradient.value }
  return { ...size, backgroundColor: resolvedBackground.value }
})

// Rounded for the same reason as `ringThickness`: a fractional size (e.g.
// 16.5px at the 36px admin table thumbnail) rounds asymmetrically once
// rendered, making the icon look off-center inside the circle even though
// it's centered via flex.
const iconStyle = computed(() => {
  const iconSize = Math.round(innerSize.value * 0.55)
  return { width: `${iconSize}px`, height: `${iconSize}px` }
})
</script>

<style scoped>
/* Depth cue: an inner highlight on the ring makes it read as a raised bezel
   sitting *in front of* the flat background circle, and a matching inset
   shadow on the circle makes it read as slightly recessed behind that bezel
   — same trick as a coin's rim vs. its face. Both shadows stay inset only,
   no drop shadow, so the badge doesn't float off whatever it sits on. */
.badge-ring {
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.4);
}

.badge-circle {
  box-shadow: inset 0 1px 3px rgba(0, 0, 0, 0.18);
}

/* Overrides the icon's `fill="currentColor"` attribute with the level's SVG
   gradient def — CSS author styles win over presentation attributes, so this
   applies even though Phosphor sets `fill` directly on the <svg> element. */
.icon-gradient-bronze {
  fill: url(#achievement-gradient-bronze);
}
.icon-gradient-silver {
  fill: url(#achievement-gradient-silver);
}
.icon-gradient-gold {
  fill: url(#achievement-gradient-gold);
}
.icon-gradient-platinum {
  fill: url(#achievement-gradient-platinum);
}

/* Entrance "pop" sequence (animateEntrance prop): the ring expands from its
   own center first, then the background circle, then the icon fades in.
   Each element already renders at its final size/position — only `transform:
   scale()` and `opacity` animate, so nothing shifts the layout. */
@keyframes badge-pop-scale {
  from {
    transform: scale(0);
  }
  to {
    transform: scale(1);
  }
}

@keyframes badge-pop-fade {
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
}

.badge-ring--pop {
  animation: badge-pop-scale 0.55s cubic-bezier(0.34, 1.56, 0.64, 1) both;
}

/* Each stage waits until the previous one has visibly settled — a small gap
   after the prior animation's end time, not back-to-back — so the sequence
   reads as "this happened, then that happened" instead of one blur. */
.badge-circle--pop {
  animation: badge-pop-scale 0.5s cubic-bezier(0.34, 1.56, 0.64, 1) both;
  animation-delay: 0.7s;
}

.badge-icon--pop {
  animation: badge-pop-fade 0.4s ease-out both;
  animation-delay: 1.35s;
}
</style>
