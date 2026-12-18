<template>
  <div class="relative" ref="triggerRef" @mouseenter="open" @mouseleave="handleMouseLeave">
    <component
      :is="linkTo ? 'RouterLink' : 'button'"
      :to="linkTo"
      @click="handleClick"
      class="flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-normal text-zinc-50 hover:text-[var(--color-primary)] transition-all whitespace-nowrap relative"
      :class="[{ 'text-tenant-primary': isOpen }, isPremium ? 'mega-menu-premium-trigger' : '']"
      :aria-expanded="isOpen"
      :aria-haspopup="true"
    >
      <span class="relative flex items-center gap-1.5">
        <font-awesome-icon v-if="isPremium" :icon="['fas', 'lock']" class="w-3 h-3 text-white" />
        <span :class="{ 'font-semibold': isPremium }">{{ label }}</span>
      </span>
    </component>

    <Teleport to="body">
      <Transition name="mega-menu-fade" :css="!skipLeaveTransition">
        <div
          v-show="isOpen"
          ref="megaMenuRef"
          @mouseenter="cancelClose"
          @mouseleave="handleMouseLeave"
          class="fixed inset-x-0 bg-zinc-800 border-zinc-900 border-b shadow-2xl z-40"
          :style="megaMenuStyle"
        >
          <div class="w-full px-6 py-4">
            <div class="max-w-[1340px] mx-auto">
              <div class="flex items-start justify-center gap-12">
                <slot :close="closeInstant" />
              </div>
            </div>
          </div>
        </div>
      </Transition>
    </Teleport>
  </div>
</template>

<script setup>
import { ref, watch, nextTick } from 'vue'
import { RouterLink } from 'vue-router'
import { useTenantColors } from '@/composables/useTenantColors'

const { primaryColor, primaryDarker } = useTenantColors()

const props = defineProps({
  label: {
    type: String,
    required: true,
  },
  linkTo: {
    type: String,
    default: null,
  },
  hoverDelay: {
    type: Number,
    default: 0,
  },
  closeDelay: {
    type: Number,
    default: 150,
  },
  isPremium: {
    type: Boolean,
    default: false,
  },
})

const isOpen = ref(false)
const triggerRef = ref(null)
const megaMenuRef = ref(null)
const megaMenuStyle = ref({})
// When true, the next close skips the fade-out transition entirely (see
// closeInstant below) — reset on open so a normal mouse-leave close still
// animates smoothly next time.
const skipLeaveTransition = ref(false)

let openTimeout = null
let closeTimeout = null

const open = () => {
  if (closeTimeout) {
    clearTimeout(closeTimeout)
    closeTimeout = null
  }

  if (!isOpen.value) {
    skipLeaveTransition.value = false
    if (props.hoverDelay === 0) {
      isOpen.value = true
    } else {
      openTimeout = setTimeout(() => {
        isOpen.value = true
      }, props.hoverDelay)
    }
  }
}

const close = () => {
  isOpen.value = false
  if (openTimeout) {
    clearTimeout(openTimeout)
    openTimeout = null
  }
}

// Used when a menu item is actually clicked (i.e. navigation is happening).
// A normal close fades out over ~150ms — fine on mouse-leave, but since the
// panel is `position: fixed`, if the user scrolls right after clicking a
// link, the fading panel doesn't scroll away with the page and is left
// visibly floating over the new page's content until the fade finishes.
// Closing instantly (no transition) avoids that stale floating panel.
const closeInstant = () => {
  skipLeaveTransition.value = true
  close()
}

const cancelClose = () => {
  if (closeTimeout) {
    clearTimeout(closeTimeout)
    closeTimeout = null
  }
}

const handleMouseLeave = () => {
  if (openTimeout) {
    clearTimeout(openTimeout)
    openTimeout = null
  }

  closeTimeout = setTimeout(() => {
    isOpen.value = false
  }, props.closeDelay)
}

const handleClick = (event) => {
  if (!props.linkTo) {
    event.preventDefault()
  } else {
    // Navigating away — close instantly rather than fading, same reasoning
    // as closeInstant() below.
    closeInstant()
  }
}

const calculatePosition = () => {
  const header = document.querySelector('header')
  if (header) {
    const headerRect = header.getBoundingClientRect()
    megaMenuStyle.value = {
      top: `${headerRect.bottom}px`,
    }
  }
}

// Scrolling with the mouse held still makes the browser recompute hit-testing
// under the cursor, firing real mouseenter/mouseleave as content slides past
// it — a well-known gotcha for hover-triggered `position: fixed` menus (it's
// why Bootstrap, Radix UI, Headless UI, etc. all close popovers on scroll
// instead of trusting hover during it). Without this, those synthetic hover
// events race the open/close timers and the fade transition, and the panel
// can get stuck mid-transition — reported as "stuck half-open" when
// scrolling back up into the trigger. Closing instantly on any scroll
// sidesteps the race entirely instead of chasing it.
const handleScrollClose = () => closeInstant()

watch(isOpen, async (newValue) => {
  if (newValue) {
    await nextTick()
    calculatePosition()
    window.addEventListener('scroll', handleScrollClose, { capture: true, passive: true })
    window.addEventListener('resize', calculatePosition)
  } else {
    window.removeEventListener('scroll', handleScrollClose, true)
    window.removeEventListener('resize', calculatePosition)
  }
})
</script>

<style scoped>
.mega-menu-fade-enter-active {
  transition: all 0.2s ease-out;
}

.mega-menu-fade-leave-active {
  transition: all 0.15s ease-in;
}

.mega-menu-fade-enter-from {
  opacity: 0;
  transform: translateY(-10px);
}

.mega-menu-fade-leave-to {
  opacity: 0;
}

.text-tenant-primary {
  color: v-bind('primaryColor');
}

.mega-menu-premium-trigger {
  position: relative;
  padding: 0.2rem 0.45rem !important;

  background-color: v-bind('primaryColor');

  border: 1px solid v-bind('primaryColor + "66"');
  box-shadow:
    0 2px 4px -1px rgba(0, 0, 0, 0.4),
    inset 0 1px 0 0 rgba(255, 255, 255, 0.1);
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
}

.mega-menu-premium-trigger span {
  color: white !important;
}

.mega-menu-premium-trigger:hover {
  border-color: v-bind('primaryDarker + "99"');

  box-shadow:
    0 0 20px 4px v-bind('primaryColor + "66"'),
    0 0 40px 8px v-bind('primaryColor + "33"'),
    0 2px 4px -1px rgba(0, 0, 0, 0.4),
    inset 0 1px 0 0 rgba(255, 255, 255, 0.15);

  filter: brightness(1.1);
}

.mega-menu-premium-trigger:active {
  box-shadow:
    0 0 15px 3px v-bind('primaryColor + "4D"'),
    0 0 30px 6px v-bind('primaryColor + "26"'),
    0 1px 2px -1px rgba(0, 0, 0, 0.4),
    inset 0 1px 0 0 rgba(255, 255, 255, 0.1);

  filter: brightness(0.95);
}
</style>
