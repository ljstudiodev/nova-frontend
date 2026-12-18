<template>
  <div class="max-w-full mx-auto px-2 pb-2 min-h-screen">
    <PageHeader
      :title="t('certificates.title')"
      :subtitle="t('certificates.subtitle')"
      :show-breadcrumbs="true"
      :show-button="false"
    />

    <LoadingSpinner v-if="isLoading || loadingCertificates" />

    <AlertBox v-else-if="hasError" variant="error" :message="hasError" />

    <AlertBox v-else-if="certificatesError" variant="error" :message="certificatesError" />

    <EmptyState
      v-else-if="items.length === 0"
      :title="t('certificates.empty_title')"
      :description="t('certificates.empty_description')"
    />

    <div v-else class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5" data-testid="certificates-grid">
      <article
        v-for="item in items"
        :key="item.id"
        data-testid="certificate-card"
        class="bg-white dark:bg-zinc-700 rounded-lg border border-zinc-200 dark:border-zinc-600 shadow-sm overflow-hidden flex flex-col"
      >
        <div class="h-1.5" :style="{ backgroundColor: item.entityColor || primaryColor }" />
        <div class="p-5 flex flex-col flex-1">
          <div class="flex items-start gap-3 mb-4">
            <div
              class="w-11 h-11 rounded-lg flex items-center justify-center text-white flex-shrink-0"
              :style="{ backgroundColor: item.entityColor || primaryColor }"
            >
              <font-awesome-icon :icon="['fas', 'certificate']" />
            </div>
            <div class="min-w-0">
              <h2 class="font-semibold text-zinc-900 dark:text-zinc-100 leading-snug line-clamp-2">
                {{ item.name }}
              </h2>
              <p v-if="item.entityName" class="text-sm text-zinc-500 dark:text-zinc-400 truncate">
                {{ item.entityName }}
              </p>
            </div>
          </div>

          <div class="flex items-center gap-2 mb-4 min-h-[1.5rem]">
            <span
              v-if="item.legacy"
              data-testid="legacy-badge"
              class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400"
              :title="t('certificates.legacy_hint')"
            >
              {{ t('certificates.legacy') }}
            </span>
            <span v-if="item.dueDate" class="text-xs text-zinc-500 dark:text-zinc-400">
              {{ t('certificates.valid_until', { date: item.dueDate }) }}
            </span>
          </div>

          <button
            type="button"
            data-testid="generate-btn"
            :disabled="!item.canGenerate || isGenerating(item.id)"
            :title="item.canGenerate ? undefined : t('certificates.not_available')"
            class="generate-btn mt-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white rounded-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            @click="generate(item)"
          >
            <font-awesome-icon :icon="['fas', isGenerating(item.id) ? 'spinner' : 'download']" :spin="isGenerating(item.id)" />
            {{ isGenerating(item.id) ? t('certificates.generating') : t('certificates.generate') }}
          </button>
        </div>
      </article>
    </div>
  </div>
</template>

<script setup>
import { onMounted } from 'vue'
import { useI18n } from 'vue-i18n'
import { useTenantColors } from '@/composables/useTenantColors'
import { useUserCoursesStore } from '@/stores/userCourses.store'
import { useAuthStore } from '@/stores/auth.store'
import { useToast } from '@/composables/useToast'
import { useMyCourses } from '@/composables/useMyCourses'
import { useCompletedCourses } from '@/composables/useCompletedCourses'
import certificateService from '@/services/certificate.service'
import { saveBlob } from '@/lib/downloadBlob'
import { PageHeader } from '@/components/headers'
import { LoadingSpinner, AlertBox, EmptyState } from '@/components/feedback'

const { t } = useI18n()
const { primaryColor } = useTenantColors()
const toast = useToast()
const userCoursesStore = useUserCoursesStore()
const authStore = useAuthStore()

const { isLoading, hasError, loadCourses } = useMyCourses({ userCoursesStore, authStore, t })
const { items, loadingCertificates, certificatesError, loadCertificates, isGenerating, generate } = useCompletedCourses({
  userCoursesStore,
  authStore,
  certificateService,
  saveBlob,
  toast,
  t,
})

onMounted(async () => {
  await loadCourses()
  await loadCertificates()
})
</script>

<style scoped>
.generate-btn {
  background-color: v-bind('primaryColor');
}

.generate-btn:hover:not(:disabled) {
  filter: brightness(0.9);
}
</style>
