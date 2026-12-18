<template>
  <Teleport to="body">
    <div class="fixed inset-0 pointer-events-none z-[9999]">
      <div class="absolute top-4 right-4 flex flex-col gap-3 pointer-events-auto">
        <TransitionGroup name="toast-slide">
          <Toast
            v-for="toast in toastsTopRight"
            :key="toast.id"
            :variant="toast.variant"
            :code="toast.code"
            :message="toast.message"
            :duration="toast.duration"
            position="top-right"
            @close="removeToast(toast.id)"
          />
        </TransitionGroup>
      </div>

      <div class="absolute top-4 left-1/2 -translate-x-1/2 flex flex-col gap-3 pointer-events-auto">
        <TransitionGroup name="toast-slide">
          <Toast
            v-for="toast in toastsTopCenter"
            :key="toast.id"
            :variant="toast.variant"
            :code="toast.code"
            :message="toast.message"
            :duration="toast.duration"
            position="top-center"
            @close="removeToast(toast.id)"
          />
        </TransitionGroup>
      </div>

      <div class="absolute top-4 left-4 flex flex-col gap-3 pointer-events-auto">
        <TransitionGroup name="toast-slide">
          <Toast
            v-for="toast in toastsTopLeft"
            :key="toast.id"
            :variant="toast.variant"
            :code="toast.code"
            :message="toast.message"
            :duration="toast.duration"
            position="top-left"
            @close="removeToast(toast.id)"
          />
        </TransitionGroup>
      </div>

      <div class="absolute bottom-4 right-4 flex flex-col-reverse gap-3 pointer-events-auto">
        <TransitionGroup name="toast-slide">
          <Toast
            v-for="toast in toastsBottomRight"
            :key="toast.id"
            :variant="toast.variant"
            :code="toast.code"
            :message="toast.message"
            :duration="toast.duration"
            position="bottom-right"
            @close="removeToast(toast.id)"
          />
        </TransitionGroup>
      </div>

      <div
        class="absolute bottom-4 left-1/2 -translate-x-1/2 flex flex-col-reverse gap-3 pointer-events-auto"
      >
        <TransitionGroup name="toast-slide">
          <Toast
            v-for="toast in toastsBottomCenter"
            :key="toast.id"
            :variant="toast.variant"
            :code="toast.code"
            :message="toast.message"
            :duration="toast.duration"
            position="bottom-center"
            @close="removeToast(toast.id)"
          />
        </TransitionGroup>
      </div>

      <div class="absolute bottom-4 left-4 flex flex-col-reverse gap-3 pointer-events-auto">
        <TransitionGroup name="toast-slide">
          <Toast
            v-for="toast in toastsBottomLeft"
            :key="toast.id"
            :variant="toast.variant"
            :code="toast.code"
            :message="toast.message"
            :duration="toast.duration"
            position="bottom-left"
            @close="removeToast(toast.id)"
          />
        </TransitionGroup>
      </div>
    </div>
  </Teleport>
</template>

<script setup>
import { computed } from 'vue'
import { useToast } from '@/composables/useToast'
import Toast from './Toast.vue'

const { toasts, remove } = useToast()

const toastsTopRight = computed(() => toasts.value.filter((t) => t.position === 'top-right'))
const toastsTopCenter = computed(() => toasts.value.filter((t) => t.position === 'top-center'))
const toastsTopLeft = computed(() => toasts.value.filter((t) => t.position === 'top-left'))
const toastsBottomRight = computed(() => toasts.value.filter((t) => t.position === 'bottom-right'))
const toastsBottomCenter = computed(() =>
  toasts.value.filter((t) => t.position === 'bottom-center'),
)
const toastsBottomLeft = computed(() => toasts.value.filter((t) => t.position === 'bottom-left'))

const removeToast = (id) => {
  remove(id)
}
</script>

<style scoped>
.toast-slide-enter-active,
.toast-slide-leave-active {
  transition: all 0.3s ease;
}

.toast-slide-enter-from {
  opacity: 0;
  transform: translateX(100%);
}

.toast-slide-leave-to {
  opacity: 0;
  transform: translateX(100%);
}

.toast-slide-move {
  transition: transform 0.3s ease;
}
</style>
