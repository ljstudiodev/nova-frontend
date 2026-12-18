<template>
  <div
    class="flex items-center gap-2 px-4 py-2 rounded-lg"
    :class="[
      timeRemaining <= 300
        ? 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400'
        : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300',
    ]"
  >
    <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path
        stroke-linecap="round"
        stroke-linejoin="round"
        stroke-width="2"
        d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
      />
    </svg>
    <span class="font-mono text-lg font-bold">
      {{ formattedTime }}
    </span>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onBeforeUnmount, watch } from 'vue'

const props = defineProps({
  initialTime: {
    type: Number,
    required: true,
  },
})

const emit = defineEmits(['time-up'])

const timeRemaining = ref(props.initialTime)
let intervalId = null

const formattedTime = computed(() => {
  const hours = Math.floor(timeRemaining.value / 3600)
  const minutes = Math.floor((timeRemaining.value % 3600) / 60)
  const seconds = timeRemaining.value % 60

  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
})

const startTimer = () => {
  intervalId = setInterval(() => {
    if (timeRemaining.value > 0) {
      timeRemaining.value--
    } else {
      stopTimer()
      emit('time-up')
    }
  }, 1000)
}

const stopTimer = () => {
  if (intervalId) {
    clearInterval(intervalId)
    intervalId = null
  }
}

watch(
  () => props.initialTime,
  (newVal) => {
    timeRemaining.value = newVal
  },
)

onMounted(() => {
  startTimer()
})

onBeforeUnmount(() => {
  stopTimer()
})

defineExpose({
  stopTimer,
})
</script>
