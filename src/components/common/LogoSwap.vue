<template>
  <span
    class="logo-swap relative inline-flex"
    :class="{ 'is-in': phase === 'in', 'is-out': phase === 'out' }"
    data-testid="logo-swap"
    @mouseenter="onEnter"
    @transitionend="onTransitionEnd"
  >
    <!-- Invisible copy of the regular logo: it only gives the component its layout size (and still catches
         the pointer, since it is not hidden). The visible logos are drawn over it, in the stage -->
    <img :src="currentSrc" alt="" aria-hidden="true" class="logo-swap__spacer h-9 w-auto opacity-0" @error="onError" />

    <!-- Both logos share this one box, centered on the regular logo and at least as wide as the other
         logo. The wipe is measured on it, so both edges are at exactly the same place -->
    <span class="logo-swap__stage pointer-events-none absolute inset-y-0 left-1/2 z-10">
      <span class="logo-swap__layer logo-swap__main absolute inset-0 flex items-center justify-center">
        <img
          :src="currentSrc"
          :alt="alt"
          class="h-9 w-auto object-contain"
          :class="{ 'opacity-0': loading }"
          data-testid="logo-swap-main"
          @error="onError"
        />
      </span>
      <span
        v-if="animated"
        class="logo-swap__layer logo-swap__alt absolute inset-0 flex items-center justify-center"
      >
        <img
          :src="altSrc"
          alt=""
          aria-hidden="true"
          draggable="false"
          class="logo-swap__alt-img h-auto max-w-none shrink-0"
          data-testid="logo-swap-alt"
        />
      </span>
    </span>
  </span>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { useLogoSwap } from '@/composables/useLogoSwap'

const props = defineProps({
  /** The regular logo (e.g. the tenant's). */
  src: {
    type: String,
    required: true,
  },
  alt: {
    type: String,
    default: '',
  },
  /** Hides the regular logo while its URL is still being resolved. */
  loading: {
    type: Boolean,
    default: false,
  },
  /** Used when the regular logo cannot be loaded. */
  fallbackSrc: {
    type: String,
    default: '/images/nova/logo.png',
  },
  /** The logo shown on hover. */
  altSrc: {
    type: String,
    default: '/images/app/logo-all-white.svg',
  },
  /** Turns the hover animation on. When false the regular logo is just shown, with no effect. */
  animated: {
    type: Boolean,
    default: true,
  },
  /** From the hover until the other logo begins to leave (ms). */
  holdMs: {
    type: Number,
    default: 1600,
  },
})

// Hover only starts the animation when it is turned on
const onEnter = () => {
  if (props.animated) start()
}

// The animation always plays through: leaving with the pointer does not cut it, and entering again
// does not restart it (see useLogoSwap)
const { phase, start, finish } = useLogoSwap({ holdMs: props.holdMs })

// The wipe ends when the --swap-t transition does: only then the logo is back to rest
const onTransitionEnd = (event) => {
  if (event.propertyName === '--swap-t') finish()
}

const failed = ref(false)
watch(
  () => props.src,
  () => {
    failed.value = false
  },
)

const currentSrc = computed(() => (failed.value ? props.fallbackSrc : props.src))
const onError = () => {
  failed.value = true
}
</script>

<style scoped>
/*
 * Left-to-right wipe. One number, --swap-t, drives everything:
 *   0 → 1  the regular logo is erased from left to right while the other one is drawn the same way
 *   1 → 2  the other logo is erased from left to right while the regular one is drawn back
 * Back at rest (phase idle) --swap-t returns to 0 with no transition, so the loop always moves
 * in the same direction.
 */
@property --swap-t {
  syntax: '<number>';
  inherits: true;
  initial-value: 0;
}

.logo-swap {
  /* Width of the logo shown on hover (11rem x 28px keeps the 1319:210 proportion of the file) */
  --logo-swap-alt-width: 11rem;
  --swap-t: 0;
  /* 1 while --swap-t <= 1 (first half), 0 after it */
  --swap-first: clamp(0, (1 - var(--swap-t)) * 1000 + 1, 1);
}

.logo-swap.is-in,
.logo-swap.is-out {
  transition: --swap-t 0.65s cubic-bezier(0.65, 0, 0.35, 1);
}
.logo-swap.is-in {
  --swap-t: 1;
}
.logo-swap.is-out {
  --swap-t: 2;
}

.logo-swap__stage {
  width: max(100%, var(--logo-swap-alt-width));
  transform: translateX(-50%);
}

.logo-swap__alt-img {
  width: var(--logo-swap-alt-width);
}

/* Regular logo: erased from the left in the 1st half, drawn from the left in the 2nd */
.logo-swap__main {
  clip-path: inset(
    0 calc((2 - var(--swap-t)) * (1 - var(--swap-first)) * 100%) 0
      calc(var(--swap-t) * var(--swap-first) * 100%)
  );
}

/* Other logo: drawn from the left in the 1st half, erased from the left in the 2nd */
.logo-swap__alt {
  clip-path: inset(
    0 calc((1 - var(--swap-t)) * var(--swap-first) * 100%) 0
      calc((var(--swap-t) - 1) * (1 - var(--swap-first)) * 100%)
  );
}

/* Less motion: no wipe, just a quick cross-fade */
@media (prefers-reduced-motion: reduce) {
  .logo-swap__layer {
    clip-path: none;
    transition: opacity 0.2s ease;
  }
  .logo-swap__alt {
    opacity: 0;
  }
  .logo-swap.is-in .logo-swap__main {
    opacity: 0;
  }
  .logo-swap.is-in .logo-swap__alt {
    opacity: 1;
  }
  .logo-swap.is-in,
  .logo-swap.is-out {
    transition: none;
  }
}
</style>
