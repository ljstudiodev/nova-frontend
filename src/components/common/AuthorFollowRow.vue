<template>
  <div
    class="flex items-center flex-wrap sm:flex-nowrap"
    :class="small ? 'gap-2.5' : 'gap-3 sm:gap-4'"
    data-testid="author-follow-row"
  >
    <div
      class="author-avatar rounded-full flex items-center justify-center text-white font-bold flex-shrink-0 overflow-hidden ring-2 ring-white dark:ring-zinc-600 shadow"
      :class="small ? 'w-8 h-8 text-xs' : 'w-12 h-12 text-lg'"
      aria-hidden="true"
    >
      <img v-if="photo" :src="photo" :alt="name" class="w-full h-full object-cover" />
      <template v-else>{{ getInitials(name) }}</template>
    </div>

    <div class="min-w-0 flex-1 basis-40">
      <p
        data-testid="author-name"
        class="font-semibold leading-tight text-zinc-900 dark:text-white truncate"
        :class="small ? 'text-sm' : 'text-base'"
      >
        <RouterLink v-if="to" :to="to" data-testid="author-link" class="hover:underline">{{ name }}</RouterLink>
        <template v-else>{{ name }}</template>
      </p>
      <p
        v-if="subtitle"
        class="mt-0.5 text-zinc-500 dark:text-zinc-400 truncate"
        :class="small ? 'text-xs' : 'text-sm'"
      >
        {{ subtitle }}
      </p>
    </div>

    <FollowButton
      v-if="canFollow"
      :following="following"
      :loading="loading"
      :locked="locked"
      @toggle="emit('toggle')"
    />
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import { getInitials } from '@/lib/utils'
import { useTenantColors } from '@/composables/useTenantColors'
import FollowButton from './FollowButton.vue'

const props = defineProps({
  name: { type: String, required: true },
  subtitle: { type: String, default: '' },
  /** When set, the name links to this route (the person's public profile). */
  to: { type: [String, Object], default: null },
  photo: { type: String, default: '' },
  following: { type: Boolean, default: false },
  loading: { type: Boolean, default: false },
  locked: { type: Boolean, default: false },
  /** Hide the follow button (e.g. when the author is the logged-in user). */
  canFollow: { type: Boolean, default: true },
  /** 'md' (default) for page sections, 'sm' to fit inside cards. */
  size: { type: String, default: 'md', validator: (v) => ['sm', 'md'].includes(v) },
})
const emit = defineEmits(['toggle'])

const small = computed(() => props.size === 'sm')
const { primaryColor } = useTenantColors()
</script>

<style scoped>
.author-avatar {
  background-color: v-bind('primaryColor');
}
</style>
