<template>
  <!-- Full-bleed breakout: same left-1/2/-ml-[50vw]/w-screen trick as
       HeroSection.vue, needed because this always renders inside
       DefaultLayout's max-w-[1340px] content wrapper. The cards themselves
       carry the rounding now (see below), so this outer shell has none. -->
  <div
    class="relative left-1/2 right-1/2 -ml-[50vw] -mr-[50vw] w-screen overflow-hidden group"
    @mouseenter="pauseAutoplay"
    @mouseleave="resumeAutoplay"
  >
    <!-- Card + peek track: every slide sits side by side in one flex row.
         `trackStyle` shifts the whole row by (trackIndex * (cardWidth +
         gap)), offset by a constant edgeOffset so whichever card is active
         always renders starting at that same edgeOffset from the viewport
         edge — centered, with its neighbors' edges peeking in from both
         sides, cut off at the true viewport edge (the "cartão com peek"
         look, vs. one edge-to-edge slide filling the whole width).

         `extendedEntries` pads the real slides with a clone of the last
         one in front and a clone of the first one behind, and `trackIndex`
         (not the public/logical `currentSlide`) drives this track — so
         going past the last real slide peeks, then lands on, that trailing
         clone instead of empty space or the abrupt old modulo jump.
         `handleTransitionEnd` then snaps trackIndex from a clone back to
         its real counterpart with the transition off for one frame, which
         is invisible since the clone and the real slide render identically
         — that's what makes the loop read as seamless. -->
    <div
      ref="trackRef"
      class="flex"
      :class="{ 'transition-transform duration-500 ease-out': !isSnapping }"
      :style="trackStyle"
      @transitionend="handleTransitionEnd"
    >
      <div
        v-for="({ slide, realIndex }, trackPos) in extendedEntries"
        :key="trackPos"
        class="shrink-0"
        :style="{ width: cardWidth }"
      >
        <div class="relative w-full overflow-hidden rounded-2xl" :style="{ height }">
          <slot :slide="slide" :index="realIndex">
            <div
              class="relative w-full h-full overflow-hidden"
              :class="`carousel-bg-${slide.theme || 'brand'}`"
            >
              <div class="absolute inset-0 noise-overlay"></div>

              <div
                class="relative z-10 w-full h-full flex items-center pr-12 pl-16 py-8 md:pr-12 md:pl-24 md:pt-12 md:pb-16"
              >
                <!-- flex items-center here (not just on the flex parent
                     above) is what vertically centers the text block below
                     — this div has its own explicit h-full, which fills
                     the parent's height regardless of that outer
                     items-center, so without a *second* items-center of
                     its own the text (its only in-flow child; the doodle
                     is position:absolute and ignores this) would just sit
                     at the top instead of centering. -->
                <div class="relative w-full h-full max-w-7xl mx-auto flex items-center">
                  <!-- Doodle: absolutely positioned and anchored to a
                       corner/edge of this box, sized entirely by its own
                       doodleSize/doodleWidth — NOT a grid/flex sibling of
                       the text, on purpose (same one-element absolute
                       pattern HeroSection.vue uses for its own decorative
                       image, rather than a sized wrapper around a w-full
                       child, which would leave the wrapper's own width
                       ambiguous). That's what makes it immune to the
                       text's own width: the text below is free to grow (or
                       a slide's doodleWidth free to shrink) without either
                       one resizing or displacing the other. Overlap
                       between the two, where a wide title runs under the
                       image, is expected and fine — z-10 on the text
                       (below) just keeps it painting on top.

                       doodleWidth/doodleOffset are the per-slide
                       fine-tuning knobs (see HomeView.vue) — plain inline
                       style, so they always win over the doodleSize/
                       getDoodleClass classes without touching this
                       component: doodleWidth overrides the size tier with
                       any exact CSS width, doodleOffset nudges position
                       with a `transform` string, and either is simply
                       absent (default, no style applied) when a slide
                       doesn't set it. -->
                  <img
                    v-if="slide.doodle && doodleSrc(slide.doodle, slide.theme)"
                    :src="doodleSrc(slide.doodle, slide.theme)"
                    :alt="slide.title"
                    class="absolute w-full h-auto drop-shadow-2xl"
                    :class="[getDoodleSizeClass(slide.doodleSize), getDoodleClass(slide.layout)]"
                    :style="{ width: slide.doodleWidth, transform: slide.doodleOffset }"
                  />

                  <div
                    class="relative z-10 space-y-5 md:max-w-[60%]"
                    :class="getContentAlignmentClass(slide.layout)"
                  >
                    <h2 class="text-5xl md:text-7xl font-bold text-white drop-shadow-lg">
                      {{ slide.title }}
                    </h2>
                    <p class="text-2xl md:text-3xl text-white/90 drop-shadow">
                      {{ slide.description }}
                    </p>
                    <div>
                      <button
                        v-if="slide.buttonText"
                        @click="handleSlideAction(slide)"
                        class="inline-flex items-center gap-2 px-7 py-3.5 bg-white hover:bg-zinc-100 dark:bg-zinc-100 dark:hover:bg-white text-zinc-900 text-lg font-semibold rounded-lg transition-all duration-200 shadow-lg hover:shadow-xl"
                      >
                        {{ slide.buttonText }}
                        <svg
                          class="w-6 h-6"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            stroke-linecap="round"
                            stroke-linejoin="round"
                            stroke-width="2"
                            d="M13 7l5 5m0 0l-5 5m5-5H6"
                          />
                        </svg>
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              <div
                class="absolute inset-0 bg-gradient-to-t from-black/30 via-transparent to-black/20 dark:from-black/40 dark:to-black/30 pointer-events-none"
              ></div>
            </div>
          </slot>
        </div>
      </div>
    </div>

    <!-- Arrows live in the corners of the whole carousel — over the
         peeking lateral slides, not the active center card — a wide,
         borderless white-to-transparent gradient hit-zone anchored to the
         true viewport edges. The icon stays white even over that light
         gradient — a drop-shadow (not a color swap) gives it a dark halo
         of its own, so it reads regardless of how light the gradient or
         the peeking slide's own background underneath happens to be. -->
    <button
      v-if="showArrows"
      @click="prevSlide"
      class="group/arrow absolute inset-y-0 left-0 z-20 w-16 md:w-24 flex items-center justify-start pl-3 md:pl-5 bg-gradient-to-r from-white/70 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"
      aria-label="Slide anterior"
    >
      <svg
        class="w-9 h-9 md:w-11 md:h-11 text-white/90 group-hover/arrow:text-white drop-shadow-md transition-colors duration-200"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
        stroke-width="2"
      >
        <path stroke-linecap="round" stroke-linejoin="round" d="M15 19l-7-7 7-7" />
      </svg>
    </button>

    <button
      v-if="showArrows"
      @click="nextSlide"
      class="group/arrow absolute inset-y-0 right-0 z-20 w-16 md:w-24 flex items-center justify-end pr-3 md:pr-5 bg-gradient-to-l from-white/70 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"
      aria-label="Próximo slide"
    >
      <svg
        class="w-9 h-9 md:w-11 md:h-11 text-white/90 group-hover/arrow:text-white drop-shadow-md transition-colors duration-200"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
        stroke-width="2"
      >
        <path stroke-linecap="round" stroke-linejoin="round" d="M9 5l7 7-7 7" />
      </svg>
    </button>

    <div
      v-if="showIndicators"
      class="absolute bottom-6 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2"
    >
      <button
        v-for="(slide, index) in slides"
        :key="`indicator-${index}`"
        @click="goToSlide(index)"
        :class="[
          'h-2 rounded-full transition-all duration-300',
          index === currentSlide ? 'w-8 bg-white' : 'w-2 bg-white/50 hover:bg-white/75',
        ]"
        :aria-label="`Ir para slide ${index + 1}`"
      ></button>
    </div>
  </div>
</template>

<script setup>
import { computed, ref, onMounted, onUnmounted } from 'vue'
import { useTenantColors } from '@/composables/useTenantColors'
import { useTenantDoodle } from '@/composables/useTenantDoodle'

const props = defineProps({
  slides: {
    type: Array,
    required: true,
  },
  height: {
    type: String,
    default: '400px',
  },
  // Width of the active card, as any valid CSS width. Defaults to matching
  // DefaultLayout's `max-w-[1340px]` content wrapper exactly (so the active
  // card lines up with the rest of the page instead of some arbitrary
  // fraction of the viewport) while still shrinking to fill narrower
  // screens. The gap left over on each side (see edgeOffset) is exactly
  // how much of its neighbors peeks in at the viewport edges.
  cardWidth: {
    type: String,
    default: 'min(1340px, 100%)',
  },
  gap: {
    type: String,
    default: '1rem',
  },
  autoplay: {
    type: Boolean,
    default: true,
  },
  interval: {
    type: Number,
    default: 5000,
  },
  showArrows: {
    type: Boolean,
    default: true,
  },
  showIndicators: {
    type: Boolean,
    default: true,
  },
})

const emit = defineEmits(['slide-change', 'slide-action'])

// Slide backgrounds alternate two colors: "brand" is the tenant's own color and "secondary"
// its secondary color (see useHomeCarousel and slideColors in useTenantColors)
const { slideGradients } = useTenantColors()
const gradientBrand = computed(() => slideGradients.value[0])
const gradientSecondary = computed(() => slideGradients.value[1])
const { doodleSrc } = useTenantDoodle()

const realCount = computed(() => props.slides.length)

// Loop illusion: pad the real slides with a clone of the last one in front
// and a clone of the first one behind. trackIndex (1..realCount, in this
// padded space) is what actually drives the track; currentSlide is the
// public/logical index (0..realCount-1) derived from it, used for the
// dots and for the slide-change event.
const extendedEntries = computed(() => {
  const slides = props.slides
  if (slides.length <= 1) {
    return slides.map((slide, realIndex) => ({ slide, realIndex }))
  }
  return [
    { slide: slides[slides.length - 1], realIndex: slides.length - 1 },
    ...slides.map((slide, realIndex) => ({ slide, realIndex })),
    { slide: slides[0], realIndex: 0 },
  ]
})

const trackIndex = ref(props.slides.length > 1 ? 1 : 0)
const currentSlide = computed(() => {
  if (realCount.value <= 1) return 0
  return (trackIndex.value - 1 + realCount.value) % realCount.value
})

// True only for the one frame it takes to snap trackIndex from a clone
// back to its real counterpart — see handleTransitionEnd.
const isSnapping = ref(false)

let autoplayInterval = null
let isAutoplayPaused = ref(false)
const trackRef = ref(null)

// Half of the space left over by cardWidth — the offset that centers the
// active card in the track, and that lands the arrows exactly on its
// edges. Built as a calc() string (not pre-computed to a number) since
// cardWidth can be more than a plain percentage — its default,
// `min(1340px, 100%)`, isn't something parseFloat could make sense of.
const edgeOffset = computed(() => `calc((100% - ${props.cardWidth}) / 2)`)

// No padding here on purpose: a percentage `width` on a flex child resolves
// against the flex container's own content box, so padding on this element
// would shrink that box and make each card render smaller than cardWidth
// actually asks for (a padded box sized at cardWidth% of the viewport,
// holding children sized at cardWidth% of *that*, compounds to a card
// noticeably narrower than intended). Keeping the container unpadded and
// folding the same edgeOffset into the transform instead centers the
// active card with an equivalent shift, without that compounding.
const trackStyle = computed(() => ({
  transform: `translateX(calc(${edgeOffset.value} - (${trackIndex.value} * (${props.cardWidth} + ${props.gap}))))`,
  gap: props.gap,
}))

// The doodle is positioned independently of the text now (an absolutely
// positioned sibling, not a grid/flex column it shares with the text) —
// so it needs its own anchor to a corner/edge instead of an `order` +
// `self-align` pair. `layout`'s first half is still which side the text
// reads from; the doodle anchors to the opposite edge, at the vertical
// position named by the second half.
const getContentAlignmentClass = (layout) => {
  const alignments = {
    'left-center': 'text-left',
    'right-center': 'text-left ml-auto',
    center: 'text-center mx-auto',
    'left-top': 'text-left',
    'left-bottom': 'text-left',
    'right-bottom': 'text-left ml-auto',
  }
  return alignments[layout] || 'text-left'
}

const getDoodleClass = (layout) => {
  const doodlePositions = {
    'left-center': 'right-0 top-1/2 -translate-y-1/2',
    'right-center': 'left-0 top-1/2 -translate-y-1/2',
    center: 'hidden',
    'left-top': 'right-0 top-0',
    'left-bottom': 'right-0 bottom-0',
    'right-bottom': 'left-0 bottom-0',
  }
  return doodlePositions[layout] || ''
}

const getDoodleSizeClass = (size) => {
  const sizes = {
    xs: 'max-w-xs',
    sm: 'max-w-sm',
    md: 'max-w-md',
    lg: 'max-w-lg',
    xl: 'max-w-xl',
    '2xl': 'max-w-2xl',
    '3xl': 'max-w-3xl',
    '4xl': 'max-w-4xl',
  }
  return sizes[size] || 'max-w-md'
}

// Shared by handleTransitionEnd (the normal path) and nextSlide/prevSlide
// (the recovery path — see there for why): if trackIndex is sitting on a
// clone (either padded end), jump straight to its real counterpart with
// the transition switched off for one frame — invisible, since the clone
// renders identically to the real slide it stands in for. Returns whether
// it actually snapped anything.
const snapToRealIfOnClone = () => {
  if (realCount.value <= 1) return false

  let target = null
  if (trackIndex.value === extendedEntries.value.length - 1) {
    target = 1
  } else if (trackIndex.value === 0) {
    target = realCount.value
  }
  if (target === null) return false

  isSnapping.value = true
  trackIndex.value = target
  // Two frames: the first lets the browser paint the transition-less jump,
  // the second re-enables the transition only after that's settled.
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      isSnapping.value = false
    })
  })
  return true
}

const nextSlide = () => {
  if (realCount.value <= 1) return
  // Recovery path: normally trackIndex is never still sitting on a clone
  // when this runs — handleTransitionEnd already resolved it once the
  // previous move's transition finished, well before autoplay's next tick
  // (or another click) gets here. But a hidden/backgrounded tab can pause
  // CSS transitions entirely (per the Page Visibility spec), while
  // autoplay's setInterval keeps ticking (just throttled, not stopped) —
  // so `transitionend` never fires, trackIndex is left parked on the
  // clone, and every further nextSlide() just keeps incrementing it past
  // the padded array's real bounds. Left unchecked, the track's transform
  // ends up so far past its actual last slide that nothing renders in
  // view at all — the reported "carousel disappears after switching
  // tabs". Resolving any pending snap first keeps trackIndex from ever
  // drifting out of range, tab visibility aside.
  snapToRealIfOnClone()
  trackIndex.value++
  emit('slide-change', currentSlide.value)
}

const prevSlide = () => {
  if (realCount.value <= 1) return
  snapToRealIfOnClone()
  trackIndex.value--
  emit('slide-change', currentSlide.value)
}

const goToSlide = (index) => {
  if (realCount.value <= 1) return
  trackIndex.value = index + 1
  emit('slide-change', currentSlide.value)
}

// Fires when the track's own transform transition finishes — the normal
// way trackIndex gets resolved off of a clone. See snapToRealIfOnClone.
const handleTransitionEnd = (event) => {
  if (event.target !== trackRef.value || event.propertyName !== 'transform') return
  snapToRealIfOnClone()
}

const handleSlideAction = (slide) => {
  emit('slide-action', slide)
}

const startAutoplay = () => {
  if (props.autoplay && !autoplayInterval) {
    autoplayInterval = setInterval(() => {
      if (!isAutoplayPaused.value) {
        nextSlide()
      }
    }, props.interval)
  }
}

const stopAutoplay = () => {
  if (autoplayInterval) {
    clearInterval(autoplayInterval)
    autoplayInterval = null
  }
}

const pauseAutoplay = () => {
  isAutoplayPaused.value = true
}

const resumeAutoplay = () => {
  isAutoplayPaused.value = false
}

// Belt-and-suspenders alongside snapToRealIfOnClone's recovery path: pause
// autoplay outright while the tab is hidden, instead of just letting it
// keep ticking (throttled) and relying on recovery to clean up after.
// Reuses the same isAutoplayPaused flag as hover pause/resume — the mouse
// isn't over the carousel after switching tabs away and back anyway, so
// there's no real hover state for this to clobber.
const handleVisibilityChange = () => {
  isAutoplayPaused.value = document.hidden
}

onMounted(() => {
  startAutoplay()
  document.addEventListener('visibilitychange', handleVisibilityChange)
})

onUnmounted(() => {
  stopAutoplay()
  document.removeEventListener('visibilitychange', handleVisibilityChange)
})
</script>

<style scoped>
.carousel-bg-brand {
  background: v-bind(gradientBrand);
}

.carousel-bg-secondary {
  background: v-bind(gradientSecondary);
}

.carousel-bg-gray {
  background: linear-gradient(135deg, #3f3f3f, #373737, #272727);
}

.dark .carousel-bg-gray {
  background: linear-gradient(135deg, #27272a, #1f1f23, #18181b);
}

.noise-overlay {
  background-image: url("data:image/svg+xml,%3Csvg width='100' height='100' xmlns='http://www.w3.org/2000/svg'%3E%3Cdefs%3E%3Cpattern id='grain' x='0' y='0' width='100' height='100' patternUnits='userSpaceOnUse'%3E%3Ccircle cx='25' cy='25' r='1.5' fill='rgba(255,255,255,0.04)'/%3E%3Ccircle cx='75' cy='25' r='1' fill='rgba(0,0,0,0.03)'/%3E%3Ccircle cx='50' cy='50' r='1.2' fill='rgba(255,255,255,0.03)'/%3E%3Ccircle cx='25' cy='75' r='1' fill='rgba(0,0,0,0.02)'/%3E%3Ccircle cx='75' cy='75' r='1.5' fill='rgba(255,255,255,0.04)'/%3E%3C/pattern%3E%3C/defs%3E%3Crect width='100' height='100' fill='url(%23grain)'/%3E%3C/svg%3E");
  opacity: 1;
}

.dark .noise-overlay {
  opacity: 0.7;
}
</style>
