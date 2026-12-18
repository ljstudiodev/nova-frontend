<template>
  <div class="max-w-full mx-auto px-2 pb-2 min-h-screen">
    <PageHeader
      :title="t('wishlist.title')"
      :subtitle="t('wishlist.subtitle')"
      :show-breadcrumbs="true"
      :show-button="false"
    />

    <FilterBar
      :columns="1"
      :has-filters="!!search"
      :clear-button-text="t('wishlist.clear')"
      @clear="clearSearch"
    >
      <FormInput
        v-model="search"
        :label="t('wishlist.search_label')"
        :placeholder="t('wishlist.search_placeholder')"
      />
    </FilterBar>

    <LoadingSpinner v-if="isLoading" />

    <AlertBox v-else-if="errorMessage" variant="error" :message="errorMessage" />

    <template v-else>
      <div
        v-if="filteredItems.length > 0"
        class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-4"
      >
        <div
          v-for="item in filteredItems"
          :key="item.id"
          class="bg-white dark:bg-zinc-700 rounded-lg border border-zinc-200 dark:border-zinc-600 shadow-sm overflow-hidden flex flex-col hover:shadow-md transition-shadow"
        >
          <div
            class="aspect-video flex items-center justify-center relative"
            :style="{ backgroundColor: getCardColor(item) }"
          >
            <CourseCover :course="item.course">
              <div
                class="z-10 bg-white dark:bg-zinc-600 rounded-lg shadow-md flex items-center justify-center relative w-20 h-20 p-2"
              >
                <img
                  v-if="item.course?.training?.entity?.logo && !logoErrors.has(item.course.id)"
                  :src="item.course.training.entity.logo"
                  :alt="item.course.training.entity.name"
                  class="w-full h-full object-contain"
                  @error="onLogoError(item.course.id)"
                />
                <PhGraduationCap
                  v-else-if="logoErrors.has(item.course.id)"
                  class="w-10 h-10 text-zinc-400 dark:text-zinc-500"
                  weight="duotone"
                />
                <span v-else class="font-bold text-zinc-400 text-xl">
                  {{ getInitials(item.course?.name) }}
                </span>
              </div>
            </CourseCover>
            <div v-if="!item.course?.thumbnail_path" class="absolute inset-0 bg-black/10"></div>
          </div>

          <div class="p-4 flex flex-col flex-1">
            <h3 class="font-semibold text-zinc-900 dark:text-zinc-100 mb-1 line-clamp-2">
              {{ item.course?.name }}
            </h3>

            <div class="space-y-1 mb-3 text-xs text-zinc-500 dark:text-zinc-400">
              <div v-if="item.course?.training?.name" class="flex items-center gap-1.5">
                <font-awesome-icon :icon="['fas', 'layer-group']" class="w-3 h-3 flex-shrink-0" />
                <span class="truncate">{{ item.course.training.name }}</span>
              </div>
              <div v-if="item.course?.training?.entity?.name" class="flex items-center gap-1.5">
                <font-awesome-icon :icon="['fas', 'building']" class="w-3 h-3 flex-shrink-0" />
                <span class="truncate">{{ item.course.training.entity.name }}</span>
              </div>
              <div class="flex items-center gap-1.5">
                <font-awesome-icon :icon="['fas', 'bookmark']" class="w-3 h-3 flex-shrink-0" />
                <span>{{ t('wishlist.saved_on', { date: formatDate(item.created_at) }) }}</span>
              </div>
            </div>

            <div class="flex-grow"></div>

            <div class="pt-3 border-t border-zinc-200 dark:border-zinc-600 flex gap-2">
              <button
                class="card-action-button flex-1"
                @click="goToCourse(item)"
              >
                <font-awesome-icon :icon="['fas', 'arrow-right']" class="w-3.5 h-3.5" />
                {{ t('wishlist.view_course') }}
              </button>

              <button
                class="remove-button"
                :disabled="removingId === item.id"
                @click.stop="handleRemove(item)"
                :title="t('wishlist.remove_title')"
              >
                <font-awesome-icon
                  v-if="removingId === item.id"
                  :icon="['fas', 'spinner']"
                  class="w-4 h-4 animate-spin"
                />
                <font-awesome-icon v-else :icon="['fas', 'bookmark']" class="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>

      <EmptyState
        v-else
        :title="search ? t('wishlist.empty_search_title') : t('wishlist.empty_title')"
        :description="
          search
            ? t('wishlist.empty_search_description')
            : t('wishlist.empty_description')
        "
      >
        <template #action>
          <BaseButton variant="primary" @click="router.push({ name: 'courses-catalog' })">
            {{ t('wishlist.explore_courses') }}
          </BaseButton>
        </template>
      </EmptyState>
    </template>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { PhGraduationCap } from '@phosphor-icons/vue'
import { useTenantColors } from '@/composables/useTenantColors'
import { useWishlistStore } from '@/stores/wishlist.store'
import { getInitials, formatDate, getCardColor } from '@/lib/utils'
import { PageHeader } from '@/components/headers'
import CourseCover from '@/components/common/CourseCover.vue'
import { BaseButton } from '@/components/buttons'
import { FormInput, FilterBar } from '@/components/forms'
import { LoadingSpinner, AlertBox, EmptyState } from '@/components/feedback'

const { t } = useI18n()

const logoErrors = ref(new Set())
const onLogoError = (id) => { logoErrors.value = new Set(logoErrors.value.add(id)) }

const router = useRouter()
const wishlistStore = useWishlistStore()
const { primaryColor } = useTenantColors()

const isLoading = ref(true)
const errorMessage = ref(null)
const search = ref('')
const removingId = ref(null)

const filteredItems = computed(() => {
  if (!search.value) return wishlistStore.items

  const term = search.value.toLowerCase()
  return wishlistStore.items.filter(
    (item) =>
      item.course?.name?.toLowerCase().includes(term) ||
      item.course?.training?.name?.toLowerCase().includes(term) ||
      item.course?.training?.entity?.name?.toLowerCase().includes(term),
  )
})

function goToCourse(item) {
  const courseId = item.course?.id
  if (courseId) {
    router.push({ name: 'course-details', params: { id: courseId } })
  }
}

async function handleRemove(item) {
  removingId.value = item.id
  try {
    await wishlistStore.removeFromWishlist(item.id, item.course?.id)
  } catch {
    errorMessage.value = t('wishlist.error_remove')
  } finally {
    removingId.value = null
  }
}

function clearSearch() {
  search.value = ''
}

onMounted(async () => {
  try {
    await wishlistStore.fetchWishlist()
  } catch {
    errorMessage.value = t('wishlist.error_load')
  } finally {
    isLoading.value = false
  }
})
</script>

<style scoped>
.card-action-button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  padding: 0.5rem 1rem;
  font-size: 0.875rem;
  font-weight: 500;
  color: v-bind('primaryColor');
  background-color: v-bind('primaryColor + "10"');
  border-radius: 0.5rem;
  transition: all 0.2s;
}

.card-action-button:hover {
  background-color: v-bind('primaryColor + "20"');
}

.dark .card-action-button {
  color: v-bind('primaryColor');
  background-color: v-bind('primaryColor + "20"');
  filter: brightness(1.2);
}

.dark .card-action-button:hover {
  background-color: v-bind('primaryColor + "30"');
}

.remove-button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 0.5rem;
  color: #f87171;
  background-color: #fee2e2;
  border-radius: 0.5rem;
  transition: all 0.2s;
}

.remove-button:hover:not(:disabled) {
  background-color: #fecaca;
  color: #ef4444;
}

.remove-button:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.dark .remove-button {
  background-color: rgba(239, 68, 68, 0.15);
  color: #f87171;
}

.dark .remove-button:hover:not(:disabled) {
  background-color: rgba(239, 68, 68, 0.25);
}
</style>
