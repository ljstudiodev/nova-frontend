<template>
  <div class="my-course-card" @click="handleCardClick">

    <!-- ── Header ──────────────────────────────────────────────────────────── -->
    <div class="card-header">
      <div class="header-noise" />

      <!-- Badge slot (status) -->
      <div v-if="$slots.badge" class="badge-slot">
        <slot name="badge" />
      </div>

      <!-- Capa; sem ela, o logo da entidade em destaque. Com ela, nada fica por cima. -->
      <CourseCover :course="course">
        <div class="logo-ring">
          <div class="logo-box">
            <BlobImg
              v-if="course.entityLogo && !logoError"
              :stored="course.entityLogo"
              :origin-id="course.entityId"
              origin="entities"
              input-alias="logo"
              :alt="course.entityName || course.name"
              class="logo-img logo-content"
              @error="logoError = true"
            />
            <PhGraduationCap
              v-else-if="logoError"
              class="logo-content w-10 h-10 text-zinc-400 dark:text-zinc-500"
              weight="duotone"
            />
            <span v-else class="logo-initials logo-content">{{ getInitials(course.name) }}</span>

            <!-- Play icon overlay -->
            <PhPlay class="play-icon" weight="fill" />
          </div>
        </div>
      </CourseCover>
    </div>

    <!-- Progress strip — outside header so the thumb isn't clipped -->
    <div ref="trackRef" class="header-progress-track">
      <div class="header-progress-fill" :style="fillStyle">
        <div
          v-if="course.progress > 0"
          class="header-progress-thumb"
          :class="{ 'thumb--active': isDragging || dragOffset !== 0 }"
          :style="thumbStyle"
          @mousedown.stop="startDrag"
          @click.stop
        />
      </div>
    </div>

    <!-- ── Body ───────────────────────────────────────────────────────────── -->
    <div class="card-body">

      <!-- Training tag -->
      <p v-if="course.trainingName" class="training-tag">
        {{ course.trainingName }}
      </p>

      <!-- Course name -->
      <h3 class="course-name">{{ course.name }}</h3>

      <!-- Lessons info -->
      <div v-if="course.lessons_count > 0" class="lessons-info">
        {{ course.completedLessons }}&thinsp;/&thinsp;{{ course.lessons_count }} aulas
      </div>

      <!-- Action slot -->
      <div class="card-actions">
        <slot name="actions" />
      </div>
    </div>
  </div>
</template>

<script setup>
import BlobImg from '@/components/common/BlobImg.vue'
import CourseCover from '@/components/common/CourseCover.vue'
import { ref, computed, onUnmounted } from 'vue'
import { PhPlay, PhGraduationCap } from '@phosphor-icons/vue'
import { getInitials } from '@/lib/utils'

const logoError = ref(false)

const props = defineProps({
  course: {
    type: Object,
    required: true,
  },
})


// ── Drag + spring ricochet ────────────────────────────────────────────────────
const trackRef = ref(null)
const isDragging = ref(false)
const dragOffset = ref(0)   // px offset from the thumb's natural (rest) position
let _trackWidth = 0         // captured once on drag start
let _raf = null
let _didDrag = false        // blocks card click after any real drag movement

// Fill bar follows the thumb — width in px drives positioning for both fill and thumb
const _visualFillPct = computed(() => {
  if (dragOffset.value === 0 && !isDragging.value) return props.course.progress
  if (!_trackWidth) return props.course.progress
  const naturalPx = _trackWidth * (props.course.progress / 100)
  const newPx = Math.max(0, Math.min(_trackWidth, naturalPx + dragOffset.value))
  return (newPx / _trackWidth) * 100
})

// Disable CSS transition on fill while spring is running so JS animation wins
const fillStyle = computed(() => ({
  width: `${_visualFillPct.value}%`,
  transition: (isDragging.value || dragOffset.value !== 0) ? 'none' : undefined,
}))

// Thumb only scales during drag — position comes from fill width (right: 0)
const thumbStyle = computed(() => {
  if (dragOffset.value === 0 && !isDragging.value) return {}
  const scale = isDragging.value ? 1.25 : 1
  return {
    transform: `translate(50%, -50%) scale(${scale})`,
    transition: 'none',
    cursor: isDragging.value ? 'grabbing' : 'grab',
    ...(isDragging.value ? { background: '#71717a' } : {}),
  }
})

// Card click guard — swallows click after a drag
const emit = defineEmits(['view-details'])
const handleCardClick = () => {
  if (_didDrag) { _didDrag = false; return }
  emit('view-details')
}

const _springBack = (fromOffset) => {
  let pos = fromOffset
  let vel = 0
  const SPRING = 300
  const DAMPING = 22

  const tick = () => {
    const acc = (-SPRING * pos) - (DAMPING * vel)
    vel += acc / 60
    pos += vel / 60
    dragOffset.value = pos

    if (Math.abs(pos) < 0.15 && Math.abs(vel) < 0.15) {
      dragOffset.value = 0
      return
    }
    _raf = requestAnimationFrame(tick)
  }
  _raf = requestAnimationFrame(tick)
}

const startDrag = (e) => {
  e.preventDefault()
  if (_raf) { cancelAnimationFrame(_raf); _raf = null }

  isDragging.value = true
  _didDrag = false
  _trackWidth = trackRef.value ? trackRef.value.getBoundingClientRect().width : 0
  const startX = e.clientX

  const onMove = (ev) => {
    const raw = ev.clientX - startX
    if (Math.abs(raw) > 2) _didDrag = true   // threshold to distinguish click from drag
    if (_trackWidth) {
      const fillPx = _trackWidth * (props.course.progress / 100)
      const minOffset = -fillPx
      const maxOffset = _trackWidth - fillPx
      dragOffset.value = Math.max(minOffset, Math.min(maxOffset, raw))
    } else {
      dragOffset.value = raw
    }
  }

  const onUp = () => {
    isDragging.value = false
    const captured = dragOffset.value
    document.removeEventListener('mousemove', onMove)
    document.removeEventListener('mouseup', onUp)
    _springBack(captured)
  }

  document.addEventListener('mousemove', onMove)
  document.addEventListener('mouseup', onUp)
}

onUnmounted(() => {
  if (_raf) cancelAnimationFrame(_raf)
})
</script>

<style scoped>
/* ── Card shell ────────────────────────────────────────────────────────────── */
.my-course-card {
  position: relative;
  display: flex;
  flex-direction: column;
  border-radius: 1rem;
  overflow: hidden;
  cursor: pointer;
  background: white;
  border: 1px solid rgb(228 228 231);
  box-shadow: 0 1px 3px 0 rgb(0 0 0 / .06), 0 1px 2px -1px rgb(0 0 0 / .06);
  transition: transform 0.2s ease, box-shadow 0.2s ease, border-color 0.2s ease;
  height: 100%;
}

.my-course-card:hover {
  transform: translateY(-3px);
  box-shadow: 0 12px 24px -6px rgb(0 0 0 / .14), 0 4px 8px -4px rgb(0 0 0 / .1);
  border-color: rgb(113 113 122); /* zinc-500 */
}

.dark .my-course-card {
  background: rgb(39 39 42);
  border-color: rgb(63 63 70);
}

.dark .my-course-card:hover {
  border-color: rgb(113 113 122); /* zinc-500 */
}

/* ── Header ─────────────────────────────────────────────────────────────────── */
.card-header {
  position: relative;
  aspect-ratio: 16 / 9;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  flex-shrink: 0;
  z-index: 2;
  background: linear-gradient(135deg, #e4e4e7 0%, #d4d4d8 100%); /* zinc-200 → zinc-300 (light) */
}

.dark .card-header {
  background: linear-gradient(135deg, #3f3f46 0%, #27272a 100%); /* zinc-700 → zinc-900 (dark) */
}

.header-noise {
  position: absolute;
  inset: 0;
  background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.75' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.06'/%3E%3C/svg%3E");
  pointer-events: none;
}

.badge-slot {
  position: absolute;
  top: 0.75rem;
  right: 0.75rem;
  z-index: 10;
}

/* Logo ring + box */
.logo-ring {
  width: 5.5rem;
  height: 5.5rem;
  border-radius: 1rem;
  padding: 3px;
  background: rgba(255 255 255 / .35);
  backdrop-filter: blur(4px);
  box-shadow: 0 4px 16px rgb(0 0 0 / .18);
  transition: transform 0.2s ease;
}

.my-course-card:hover .logo-ring {
  transform: scale(1.06);
}

.logo-box {
  padding: 0.25rem;
  border-radius: 0.5rem;
}

.logo-ring--badge .play-icon {
  display: none;
}

/* O selo não some ao passar o mouse (o logo grande some para mostrar o play; o selo não tem play) */
.card-header:hover .logo-ring--badge .logo-content,
.my-course-card:has(.header-progress-thumb:hover) .logo-ring--badge .logo-content {
  opacity: 1;
  transform: none;
}

.logo-box {
  position: relative;
  width: 100%;
  height: 100%;
  border-radius: 0.75rem;
  background: white;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  padding: 0.5rem;
}

.dark .logo-box {
  background: rgb(63 63 70);
}

.logo-img {
  width: 100%;
  height: 100%;
  object-fit: contain;
}

.logo-initials {
  font-size: 1.5rem;
  font-weight: 700;
  color: rgb(113 113 122);
  letter-spacing: -0.02em;
}

.dark .logo-initials {
  color: rgb(161 161 170);
}

.logo-content {
  transition: opacity 0.2s ease, transform 0.2s ease;
}

.card-header:hover .logo-content,
.my-course-card:has(.header-progress-thumb:hover) .logo-content {
  opacity: 0;
  transform: scale(0.8);
}

.play-icon {
  position: absolute;
  width: 2.25rem;
  height: 2.25rem;
  color: rgb(82 82 91); /* zinc-600 (light) */
  opacity: 0;
  transform: scale(0.7) translateX(-2px) translateY(2px);
  transition: opacity 0.2s ease, transform 0.2s ease;
}

.dark .play-icon {
  color: rgb(161 161 170); /* zinc-400 (dark) */
}

.card-header:hover .play-icon,
.my-course-card:has(.header-progress-thumb:hover) .play-icon {
  opacity: 0.6;
  transform: scale(1) translateX(-2px) translateY(2px);
}

/* ── Progress strip ──────────────────────────────────────────────────────────── */
.header-progress-track {
  position: absolute;
  top: 9rem;
  left: 0;
  right: 0;
  height: 4px;
  background: rgba(0 0 0 / .18);
  overflow: visible;
  z-index: 20;
}

.header-progress-fill {
  position: relative;
  height: 100%;
  background: rgba(255 255 255 / .85);
  transition: width 0.6s cubic-bezier(0.4, 0, 0.2, 1);
  border-radius: 0 2px 2px 0;
}

.header-progress-thumb {
  position: absolute;
  right: 0;
  top: 50%;
  transform: translate(50%, -50%) scale(0);
  width: 12px;
  height: 12px;
  border-radius: 50%;
  background: white;
  box-shadow: 0 0 0 2px rgba(255 255 255 / .5), 0 2px 8px rgb(0 0 0 / .5);
  transition: transform 0.15s ease, background 0.2s ease;
  cursor: grab;
  z-index: 30;
}

.my-course-card:hover .header-progress-thumb,
.header-progress-thumb.thumb--active {
  transform: translate(50%, -50%) scale(1);
}

.header-progress-thumb:active,
.header-progress-thumb.thumb--active {
  cursor: grabbing;
}

/* ── Body ──────────────────────────────────────────────────────────────────── */
.card-body {
  position: relative;
  z-index: 1;
  flex: 1;
  display: flex;
  flex-direction: column;
  padding: 1rem 1.125rem 1.125rem;
  gap: 0.5rem;
}

.training-tag {
  font-size: 0.7rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: rgb(113 113 122);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.dark .training-tag {
  color: rgb(161 161 170);
}

.course-name {
  font-size: 0.9375rem;
  font-weight: 600;
  line-height: 1.4;
  color: rgb(24 24 27);
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  min-height: 2.625rem;
  flex-shrink: 0;
}

.dark .course-name {
  color: rgb(244 244 245);
}

.lessons-info {
  font-size: 0.72rem;
  color: rgb(113 113 122);
  font-weight: 500;
  margin-top: auto;
}

.dark .lessons-info {
  color: rgb(161 161 170);
}

/* Actions */
.card-actions {
  padding-top: 0.625rem;
  border-top: 1px solid rgb(228 228 231);
  margin-top: 0.25rem;
}

.dark .card-actions {
  border-top-color: rgb(63 63 70);
}
</style>
