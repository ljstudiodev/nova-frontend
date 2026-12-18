<template>
  <div
    class="border-4 border-double border-red-600 dark:border-red-500 rounded-lg bg-white dark:bg-zinc-800 p-8 text-center"
    data-testid="certificate-mock"
  >
    <p class="text-xs uppercase tracking-[0.3em] text-zinc-500 dark:text-zinc-400 mb-2">
      {{ t('exam.certificate_label') }}
    </p>
    <h3 class="text-3xl font-bold text-red-600 dark:text-red-500 mb-6">{{ t('exam.certificate_title') }}</h3>

    <p class="text-sm text-zinc-600 dark:text-zinc-300">{{ t('exam.certificate_certify') }}</p>
    <p class="text-2xl font-semibold text-zinc-900 dark:text-white my-2" data-testid="certificate-student">
      {{ studentName }}
    </p>
    <p class="text-sm text-zinc-600 dark:text-zinc-300">{{ t('exam.certificate_completed') }}</p>
    <p class="text-xl font-semibold text-zinc-900 dark:text-white my-2" data-testid="certificate-course">
      {{ courseName }}
    </p>

    <p class="text-sm text-zinc-600 dark:text-zinc-300 mt-4">
      {{ t('exam.certificate_score', { score }) }} · {{ formattedDate }}
    </p>

    <p class="text-xs italic text-zinc-400 dark:text-zinc-500 mt-6">{{ t('exam.certificate_mock_note') }}</p>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'

const props = defineProps({
  studentName: { type: String, default: '' },
  courseName: { type: String, default: '' },
  score: { type: [Number, String], default: 0 },
  date: { type: [Date, String], default: () => new Date() },
})

const { t, locale } = useI18n()

const formattedDate = computed(() => new Date(props.date).toLocaleDateString(locale.value))
</script>
