<template>
  <Transition name="upload-wait">
    <div
      v-if="visible"
      class="upload-wait"
      role="status"
      aria-live="polite"
      data-testid="upload-wait-overlay"
    >
      <div class="upload-wait__stage" aria-hidden="true" data-testid="upload-wait-stage">
        <component
          :is="particle.icon"
          v-for="(particle, index) in particles"
          :key="index"
          class="upload-wait__particle"
          :style="particle.style"
          data-testid="upload-wait-particle"
        />
      </div>

      <div class="upload-wait__badge" aria-hidden="true">
        <CloudUpload class="w-8 h-8" />
      </div>

      <p class="upload-wait__title">{{ title || t('upload_wait.title') }}</p>
      <p class="upload-wait__subtitle">{{ subtitle || t('upload_wait.subtitle') }}</p>
    </div>
  </Transition>
</template>

<script setup>
import { useI18n } from 'vue-i18n'
import {
  Building2,
  Camera,
  CloudUpload,
  FileImage,
  FileText,
  Image,
  Layers,
  Palette,
  Paperclip,
  Sparkles,
  Star,
} from 'lucide-vue-next'
import { useTenantColors } from '@/composables/useTenantColors'

defineProps({
  /** Whether the overlay is shown (cover the closest `relative` parent). */
  visible: {
    type: Boolean,
    default: false,
  },
  /** Overrides the default "uploading" title. */
  title: {
    type: String,
    default: '',
  },
  /** Overrides the default "please wait" subtitle. */
  subtitle: {
    type: String,
    default: '',
  },
})

const { t } = useI18n()
const { primaryColor } = useTenantColors()

// Fixed values (no Math.random) so the animation looks the same on every open and in tests.
// x: horizontal start (%), drift: sideways travel (px), size: icon size (px),
// delay/duration: seconds, rot: rotation at the end (deg).
const ICONS = [Image, FileText, Palette, Sparkles, Building2, Camera, Paperclip, FileImage, Layers, Star]
const SPECS = [
  { x: 8, drift: -14, size: 22, delay: 0, duration: 3.2, rot: -18 },
  { x: 18, drift: 10, size: 28, delay: 0.7, duration: 3.8, rot: 14 },
  { x: 27, drift: -8, size: 20, delay: 1.5, duration: 3.0, rot: -10 },
  { x: 36, drift: 16, size: 26, delay: 0.3, duration: 4.0, rot: 22 },
  { x: 45, drift: -12, size: 18, delay: 1.9, duration: 3.4, rot: -26 },
  { x: 54, drift: 8, size: 30, delay: 1.1, duration: 3.9, rot: 12 },
  { x: 63, drift: -16, size: 22, delay: 2.3, duration: 3.1, rot: -14 },
  { x: 72, drift: 12, size: 26, delay: 0.5, duration: 3.6, rot: 20 },
  { x: 81, drift: -10, size: 20, delay: 1.7, duration: 3.3, rot: -22 },
  { x: 90, drift: 14, size: 24, delay: 2.6, duration: 3.7, rot: 16 },
  { x: 13, drift: 12, size: 18, delay: 2.1, duration: 4.1, rot: 28 },
  { x: 49, drift: -6, size: 24, delay: 2.9, duration: 3.5, rot: -12 },
  { x: 68, drift: 6, size: 18, delay: 0.1, duration: 4.2, rot: 10 },
  { x: 32, drift: -18, size: 28, delay: 3.1, duration: 3.3, rot: -20 },
]

const particles = SPECS.map((spec, index) => ({
  icon: ICONS[index % ICONS.length],
  style: {
    '--x': `${spec.x}%`,
    '--drift': `${spec.drift}px`,
    '--size': `${spec.size}px`,
    '--delay': `${spec.delay}s`,
    '--duration': `${spec.duration}s`,
    '--rot': `${spec.rot}deg`,
  },
}))
</script>

<style scoped>
.upload-wait {
  position: absolute;
  inset: 0;
  z-index: 30;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 0.25rem;
  overflow: hidden;
  background-color: rgba(255, 255, 255, 0.86);
  backdrop-filter: blur(3px);
  color: v-bind('primaryColor');
}

.dark .upload-wait {
  background-color: rgba(24, 24, 27, 0.86);
}

.upload-wait__stage {
  position: absolute;
  inset: 0;
  pointer-events: none;
}

.upload-wait__particle {
  position: absolute;
  bottom: -2rem;
  left: var(--x);
  width: var(--size);
  height: var(--size);
  opacity: 0;
  color: v-bind('primaryColor');
  animation: upload-wait-rise var(--duration) ease-in var(--delay) infinite;
}

.upload-wait__badge {
  position: relative;
  z-index: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 4rem;
  height: 4rem;
  margin-bottom: 0.5rem;
  border-radius: 9999px;
  color: #fff;
  background-color: v-bind('primaryColor');
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.18);
  animation: upload-wait-pulse 1.6s ease-in-out infinite;
}

.upload-wait__title {
  position: relative;
  z-index: 1;
  font-size: 1rem;
  font-weight: 600;
  color: #27272a;
}

.dark .upload-wait__title {
  color: #f4f4f5;
}

.upload-wait__subtitle {
  position: relative;
  z-index: 1;
  font-size: 0.8125rem;
  color: #71717a;
}

.dark .upload-wait__subtitle {
  color: #a1a1aa;
}

@keyframes upload-wait-rise {
  0% {
    transform: translate(0, 0) rotate(0deg) scale(0.7);
    opacity: 0;
  }
  15% {
    opacity: 0.85;
  }
  70% {
    opacity: 0.6;
  }
  100% {
    transform: translate(var(--drift), -22rem) rotate(var(--rot)) scale(1.1);
    opacity: 0;
  }
}

@keyframes upload-wait-pulse {
  0%,
  100% {
    transform: scale(1);
  }
  50% {
    transform: scale(1.08);
  }
}

.upload-wait-enter-active,
.upload-wait-leave-active {
  transition: opacity 0.2s ease;
}

.upload-wait-enter-from,
.upload-wait-leave-to {
  opacity: 0;
}

@media (prefers-reduced-motion: reduce) {
  .upload-wait__particle {
    animation: none;
    opacity: 0;
  }

  .upload-wait__badge {
    animation: none;
  }
}
</style>
