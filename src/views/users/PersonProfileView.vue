<template>
  <div class="max-w-5xl mx-auto px-4 pb-8 min-h-screen">
    <LoadingSpinner v-if="isLoading" class="py-20" />

    <EmptyState
      v-else-if="notFound"
      data-testid="person-not-found"
      :title="t('person_profile.not_found_title')"
      :description="t('person_profile.not_found_description')"
    />

    <AlertBox v-else-if="hasError" variant="error" :message="t('person_profile.error_load')" class="mt-8" />

    <template v-else-if="profile">
      <header
        class="bg-white dark:bg-zinc-700 rounded-lg shadow-md border border-zinc-200 dark:border-zinc-600 p-6 my-6"
        data-testid="person-header"
      >
        <AuthorFollowRow
          :name="profile.name"
          :subtitle="t('person_profile.subtitle')"
          :can-follow="showFollow"
          :following="isFollowing"
          :loading="isPending"
          :locked="isLocked"
          @toggle="toggleFollow"
        />

        <dl class="mt-4 flex flex-wrap gap-x-8 gap-y-3 text-sm" data-testid="person-details">
          <div v-if="details.professionalRegister" data-testid="person-register">
            <dt class="text-xs uppercase tracking-wider text-zinc-400">{{ t('person_profile.professional_register') }}</dt>
            <dd class="text-zinc-800 dark:text-zinc-100">{{ details.professionalRegister }}</dd>
          </div>
          <div v-if="details.email" data-testid="person-email">
            <dt class="text-xs uppercase tracking-wider text-zinc-400">{{ t('person_profile.email') }}</dt>
            <dd class="text-zinc-800 dark:text-zinc-100">{{ details.email }}</dd>
          </div>
          <div v-if="details.phone" data-testid="person-phone">
            <dt class="text-xs uppercase tracking-wider text-zinc-400">{{ t('person_profile.phone') }}</dt>
            <dd class="text-zinc-800 dark:text-zinc-100">{{ details.phone }}</dd>
          </div>
          <div data-testid="person-courses-total">
            <dt class="text-xs uppercase tracking-wider text-zinc-400">{{ t('person_profile.courses') }}</dt>
            <dd class="text-zinc-800 dark:text-zinc-100">{{ details.coursesTotal }}</dd>
          </div>
          <div data-testid="person-newsletters-total">
            <dt class="text-xs uppercase tracking-wider text-zinc-400">{{ t('person_profile.newsletters') }}</dt>
            <dd class="text-zinc-800 dark:text-zinc-100">{{ details.newslettersTotal }}</dd>
          </div>
        </dl>
      </header>

      <section class="mb-8" data-testid="person-courses">
        <h2 class="text-lg font-bold text-zinc-900 dark:text-white mb-4">{{ t('person_profile.courses') }}</h2>
        <div v-if="courses.length" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <PersonCourseCard v-for="course in courses" :key="course.id" :course="course" />
        </div>
        <p v-else class="text-sm text-zinc-500 dark:text-zinc-400" data-testid="person-courses-empty">
          {{ t('person_profile.courses_empty') }}
        </p>
      </section>

      <section data-testid="person-newsletters">
        <h2 class="text-lg font-bold text-zinc-900 dark:text-white mb-4">{{ t('person_profile.newsletters') }}</h2>
        <div v-if="newsletters.length" class="grid grid-cols-1 xl:grid-cols-2 gap-4">
          <NewsletterCard
            v-for="newsletter in newsletters"
            :key="newsletter.id"
            :newsletter="{ ...newsletter, user: { name: profile.name } }"
            readonly
          />
        </div>
        <p v-else class="text-sm text-zinc-500 dark:text-zinc-400" data-testid="person-newsletters-empty">
          {{ t('person_profile.newsletters_empty') }}
        </p>
      </section>
    </template>
  </div>
</template>

<script setup>
import { computed, onMounted, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { LoadingSpinner, AlertBox, EmptyState } from '@/components/feedback'
import { AuthorFollowRow } from '@/components/common'
import { NewsletterCard } from '@/components/cards'
import PersonCourseCard from '@/components/cards/PersonCourseCard.vue'
import { useAuthStore } from '@/stores/auth.store'
import { useFollowing } from '@/composables/useFollowing'
import { usePublicProfile } from '@/composables/usePublicProfile'

const { t } = useI18n()
const route = useRoute()
const authStore = useAuthStore()
const following = useFollowing({ authStore, t })

const userId = computed(() => route.params.id)

const {
  profile,
  courses,
  newsletters,
  details,
  isLoading,
  notFound,
  hasError,
  showFollow,
  isFollowing,
  isPending,
  isLocked,
  load,
  toggleFollow,
} = usePublicProfile({ userId, following, authStore })

onMounted(load)
watch(userId, load)
</script>
